# The mathematics of OpenRowingMonitor

<!-- markdownlint-disable no-inline-html -->
In this document we explain the math behind the OpenRowingMonitor, to allow for independent review and software maintenance. It should be read in conjunction with [our description of OpenRowingMonitor's physics](./physics_openrowingmonitor.md), as these interact. When possible, we link to the source code to allow further investigation and keep the link with the actual implementation.

Please note that this text is used as a rationale for design decisions of the mathematical algorithms used in OpenRowingMonitor. So it is of interest for people maintaining the code (as it explains why we do things the way we do) and for academics to verify or improve our solution. For these academics, we conclude with a section of open design issues as they might provide avenues of future research and improvement. As the algorithms described here are essential to OpenRowingMonitor's performance, we are actively looking for improvements in accuracy and reduction of cpu-load. If you are interested in just using OpenRowingMonitor as-is, this might not be the text you are looking for.

This document consists of four sections:

* [A description of the leading design principles of the mathematic algorithms](#leading-design-principles-of-the-mathematic-algorithms)
* [An overview of the places where specific algorithms are used](#overview-of-algorithms-used)
* [The selection and/or design of the specific mathematical algorithms used](#the-selection-and-design-of-used-mathematical-algorithms)
* [Open design issues and regrettable design decisions](#open-issues-known-problems-and-regrettable-design-decisions)

## Leading design principles of the mathematic algorithms

In our design of the physics engine, we obey the following principles (see also [the architecture document](Architecture.md)):

* all calculations should be performed in real-time in a stream of datapoints, even on data intensive machines, to allow decent feedback to the user. The load on the CPU thus has to be limited as some rowing machines are data intensive, and a Raspberry Pi Zero 2W is used, and the app's CPU load interferes with the accurate measurement of time between pulses by the responsible kernel functions;

* stay as close to the original data as possible (thus depend on direct measurements as much as possible) instead of heavily depend on derived data. This means that there are two absolute values we try to stay close to as much as possible: the **time between an impulse** and the **Number of Impulses**, where we consider **Number of Impulses** most reliable, and **time between an impulse** reliable but containing noise (the origin and meaning of these metrics, as well the effects of this approach are explained later);

* use robust calculations wherever possible (i.e. not depend on a single measurement, extrapolations, derivation, etc.) to reduce effects of measurement errors. A typical issue is the role of *CurrentDt* (essentially &Delta;t), which is often used as a divisor with small numbers, increasing the effect of measurement errors in most metrics. When we do need to calculate a derived function, we choose to use a linear regression method to reduce the impact of noise and then use the function to calculate the derived function;

* As a key element of the analysis of the algorithm performance, we use two ways of testing performance: a **synthetic approach** which uses a known polynomial (sometimes with injected noise) to see how well a certain algorithm behaves, and an **organic approach**, where previously recorded data is replayed. A key indicator for the organic approach is the Goodness Of Fit of the drag calculation: [as theory prescribes](./physics_openrowingmonitor.md#determining-the-drag-factor-of-the-flywheel), the progression of *currentDt* throughout the recovery time should be a perfect straight line, thus any deviation from that line is most likely due to measurement noise.

## Overview of algorithms used

At its core, [`Flywheel.ts`](../app/engine/Flywheel.ts) will manage most of the mathematical complexity: it will turn noisy data into a stable and smooth set of coherent metrics. Looking at [`Flywheel.ts`](../app/engine/Flywheel.ts) specifically, in essence it does the following:

```mermaid
---
config:
  layout: elk
---
flowchart LR
    A@{ shape: text, label: "currentDt"} --> B[Cyclic Error Correction<br>cyclicErrorFilter] --> C@{ shape: text, label: "cleaned currentDt"} --> F@{ shape: text, label: "Base Metrics:<br>* Angular distance<br>* totalTimeSpinning" }
    C@{ shape: text, label: "cleaned currentDt"} --> D[Moving Regressor<br>_angularDistance] --> E@{ shape: text, label: "Advanced Metrics:<br>* Angular velocity<br>* angular Acceleration<br>* Torque<br>* Total work"}
    C@{ shape: text, label: "cleaned currentDt"} --> I[Linear Regression<br>_deltaTime] --> J@{ shape: text, label: "Stroke detection:<br>* Slope<br>* Goodness of Fit" }
    C@{ shape: text, label: "cleaned currentDt"} --> G[Linear Regression<br>recoveryDeltaTime] --> H@{ shape: text, label: "Dragfactor" }
    G[Linear Regression<br>recoveryDeltaTime] -->|Regression line|B[Cyclic Error Correction<br>cyclicErrorFilter]
```

It shows the (noisy) *currentDt* coming in, which is filtered to reduce systematic noise, and then the cleaned data is used directly or is further processed by the other algorithms. All regression algorithms use the Goodness of Fit reported by the `cyclic error correction` for each cleaned *currentDt* as the weight of that datapoint. As a design philosophy, the `Moving regressor` and `Linear regression` algorithms must be sufficiently robust to handle significant noise, even without the `cyclic error correction`. This especially is the case at startup, when the `cyclic error correction` has not been fed with feedback data yet.

### Filtering on systematic noise on *CurrentDt*

Several machines, including the Concept2 RowErg, [are known to have small errors in their magnet placement](./rower_settings.md#fixing-magnet-placement-errors). The following sample of three rotations of a Concept2 flywheel shows, due to production tolerances or deliberate design constructs, there are **systematic** errors in the data due to magnet placement or magnet polarity. This results in systematic issues in the datastream:

<img src="img/Concept2_RowErg_Construction_tolerances.jpg" alt="Image showing the sinoid measurement deviations of a Concept 2 RowErg over three full flywheel rotations" width="700">
<span class="caption">Deviation of the Concept 2 RowErg</span>

The cyclic error correction is designed to reduce the effects of these systematic errors. Although the subsequent calculations are designed to be robust against noise, the repeating nature has a tendency to still disturb measurements, requiring a different approach to noise suppression.

As the synchronisation with the actual flywheel position is essential (as somehow it should be known which specific misplaced magnet produces which error) and quite hard to solve, we've chosen the approach to continuously dynamically calculate the error correction value, rather than provide a static value beforehand that has to be synchronised.

A key assumption is that these structural errors will always be present on top of the random noise, and by comparing multiple observations across time, systematic errors can be identified. In essence, the residual between the raw input and the regression corrected projection is used as a basis for future corrections. This is a form of self-calibration, which is also used for rotary encoders, where the time per angle interval is compared with a reference: a fit of the speed of a spindle decelerating by its inertia [[12]](#12), or a run at constant speed [[13]](#13). We apply this continuously during rowing, using the regression line of each recovery as the reference. Here, as the error is specific for each magnet, we need to maintain such a correction per magnet.

Here, we use a weighted linear regressor to determine the relation between the raw *currentDt* value and the 'perfect values' (i.e. noise free) per individual magnet. By maintaining a function per magnet, we can calculate the error per magnet as a function of the raw value, allowing for an effective error correction of systematic placement errors in the magnet array. Here,

* the *slope* of this function depicts a deviation in the magnet placement (the resulting error in *currentDt* is proportional to *currentDt* itself, and thus depends on the angular velocity),
* the *intercept* of this function depicts speed independent faults, like magnet strength and polarity deviations.

[`Flywheel.ts`](../app/engine/Flywheel.ts) both feeds and uses the [`CyclicErrorFilter.ts`](../app/engine/utils/CyclicErrorFilter.ts). Given its dynamic approach, there is a need for a source of *perfect values*. In [`Flywheel.ts`](../app/engine/Flywheel.ts) there are two potential sources for estimating the perfect value of a given *CurrentDt*:

* The Quadratic regression used for the estimation of &omega; and &alpha;. This is a continuous stream of data as each *CurrentDt* will be processed via this algorithm, allowing the algorithm to adjust quickly to changes. The key issue is that this quadratic regression is an approximation at best: especially in the drive the true movement behaves like a much higher polynomial, so errors found can also originate from the deviation between the quadratic estimator and the true data. Using this as a basis for noise reduction would be theoretically unsound. An additional issue is that, due to its design, it requires solving the local quadratic equation to find the total time given a specific angular distance &theta;, which might result in two solutions. A minor issue is that this regression is done on relatively small *flankLength* sized intervals (typically two full rotations), making it a narrow basis for error correction, especially for systematic errors. These issues combined make this the far less desirable choice.

* The linear regression used for the drag calculation. This is a discontinuous stream, as data is only collected during the recovery, and can only be processed after the recovery is complete (as only then the regression completes to deliver a completed estimate of the drag slope). The big benefit is that this regression analysis is theoretically sound: [the physics model prescribes a straight line](./physics_openrowingmonitor.md#determining-the-drag-factor-of-the-flywheel) and linear regression is used to calculate it. It has a much wider base, as the regression is conducted over the entirety of the recovery (often dozens of full rotations), making the regression also less vulnerable to systematic errors. Additional benefit is that the regression already is arranged optimally to calculate *perfect values of currentDt* as the dragslope measures the decay of *currentDt* through time. Disadvantage is that shifts (i.e. misalignment of the physical flywheel and the corrections due to missed datapoints or switch bounces) and changes in magnet error are detected relatively late: it will take at least a recovery and part of the drive to detect and correct these issues.

Practical experiments support the above argument: where feeding the algorithm using the Quadratic regression for the cyclic error correction results in a Goodness Of Fit for the recovery slope of 0.9990, feeding from the linear regression results in a Goodness Of Fit often exceeding 0.9996 on a Concept2 RowErg.

A key element is the use of a weighed linear regression method (Weighted Least Squares), to prevent badly fitted drag slopes or badly fitting specific datapoints from throwing off the cyclic error correction too much. The weight of a datapoint is the product of its own weight in the drag calculation, the Goodness of Fit of the drag calculation and the local Goodness of Fit of that datapoint (see [the description of the Goodness of Fit](#goodness-of-fit)).

The cyclic error correction is trained as follows:

* only recoveries whose drag calculation is accepted (see [the physics](./physics_openrowingmonitor.md#determining-the-drag-factor-of-the-flywheel)) are used, as the regression line of a rejected recovery isn't a reliable source of perfect values;

* the first and last 10% of the datapoints of a recovery are skipped, as are the datapoints of the first flank after a reset of the cyclic error correction;

* during the subsequent drive, two recorded datapoints are processed per impulse, working from the outside of the recovery inwards, until the next recovery starts. This spreads the CPU-load and prevents radical changes that might disturb the force curve;

* the cyclic error correction is trained towards a mix of the raw and the perfect value, (1 - *systematicErrorAgressiveness*) \* raw + *systematicErrorAgressiveness* \* perfect, where the share of the raw value can't become negative. This allows a partial correction of the systematic errors;

* the regressor of each magnet contains *systematicErrorNumberOfDatapoints* divided by the number of magnets datapoints (at least 5). It starts with an identity function across the valid range between *minimumTimeBetweenImpulses* and *maximumTimeBetweenImpulses*, which is pushed out as the cyclic error correction is trained.

A key issue is preventing time contraction/dilution: maintaining a correction factor per magnet will not guarantee that all corrections over all magnets across a session will not cause a drift in time (as the corrected *currentDt* is also used for calculating the moving time since start in [`Flywheel.ts`](../app/engine/Flywheel.ts)). To keep time drift under control, the [`CyclicErrorFilter.ts`](../app/engine/utils/CyclicErrorFilter.ts) will guarantee that the average of all slopes will be 1 at all times, and the average of all intercepts will be 0. This is a bit crude, but it is shown to be effective: it keeps the time neutral up to second order in the size of the systematic errors (see [the open issues](#time-neutrality-of-the-cyclic-error-correction)).

### Linear regression algorithm for dragfactor calculation based on *CurrentDt* and time

In [`Flywheel.ts`](../app/engine/Flywheel.ts) the recovery slope is determined. Theoretically, *currentDt* should follow a straight line through time during the recovery, with a slope that is determined by the dragfactor (see [the physics](./physics_openrowingmonitor.md#determining-the-drag-factor-of-the-flywheel)):

$$ {&Delta;currentDt \over &Delta;t} = 1 - e^{- {k \* 2&pi; \over I \* Impulses Per Rotation}} $$

For the drag-factor calculation (and the closely related recovery slope detection), we observe five things:

* As this tends to be a serious set of datapoints (over 200 for a Concept2), higher polynomial algorithms are not considered applicable. As the dragfactor is essential for all linear metrics, it is crucial it is robust against noise;

* The number of datapoints in the recovery phase isn't known in advance, and is subject to significant change due to variations in recovery time (i.e. sprints), making the Incomplete Theil–Sen estimator incapable of calculating their slopes in the stream as the efficient implementations require a fixed window. OLS has a O(1) complexity for continuous datastreams, and has proven to be sufficiently robust for most practical use. Using the Linear Theil-Sen estimator results in a near O(N) calculation at the start of the *Drive* phase (where N is the length of the recovery in datapoints). The Quadratic Theil-Sen estimator results in a O(N<sup>2</sup>) calculation at the start of the *Drive* phase. Given the number of datapoints often encountered (a recoveryphase on a Concept 2 contains around 200 datapoints), this is a significant CPU-load that could disrupt the application;

* In non-time critical replays of previously recorded rowing sessions, the Incomplete Theil–Sen estimator performed worse than OLS: OLS with a minimum threshold on R<sup>2</sup> resulted in a much more stable dragfactor than the Incomplete Theil–Sen estimator did. The Theil–Sen estimator, in combination with a minimum threshold on R<sup>2</sup> has shown to be even a bit more robust than OLS. This suggests that the OLS algorithm combined with a requirement for a sufficiently high R<sup>2</sup> handles the outliers sufficiently to prevent drag poisoning and thus provide a stable dragfactor for all calculations. The Linear Theil-Sen estimator outperformed OLS by a small margin, but noticeably improved stroke detection where OLS could not regardless of parameterisation.

* Applying Quadratic OLS regression does not improve its results when compared to Linear OLS regression or Linear TS. For the drag (and thus recovery slope) calculation, the Linear Theil-Sen estimator has a slightly better performance than OLS, while keeping CPU-load acceptable for a data-intensive rowing machine (Concept 2, 12 datapoints flank, 200 datapoints in the recovery). A Quadratic Theil-Sen based drag calculation has shown to be too CPU-intensive.

* Use of trimming, for example to prevent heads or tails of the drive entering the drag-calculation has negative effects. Where a test sample (a Concept2 RowErg on drag 68, which is the most difficult for OpenRowingMonitor) the recovery slope with the current algorithm has an R<sup>2</sup> of 0.96, applying trimming reduced this to a R<sup>2</sup> of 0.93, suggesting that trimming makes the fit worse instead of better;

Therefore, we choose to apply the Linear Theil-Sen estimator for the calculation of the dragfactor and the closely related recovery slope.

As the cyclic error correction can provide an indication (i.e. the general Goodness of Fit of the relation between raw values and perfect values, essentially representing the variance), we also include that as weight. This prevents results from badly fitting error corrections of individual magnets to pollute the drag calculation too much, stabilising its slope calculation. At first glance, this might lead to feedback loops, as the cyclic error correction is fed by the drag calculation, and the cyclic error correction will influence drag calculation. The feeding algorithm of the cyclic error correction indeed uses a goodness of fit that is both global and local, where a specific badly fitted magnet might further lose its influence (especially via the local fit) as its local fit will deviate further and further from the regression line as it loses influence. As the Goodness of Fit reported by the cyclic error correction focusses on the variance in the relation between raw and perfect values, an enduring low Goodness of Fit for a specific error correction of a magnet indicates that new updates provide a different relation between raw and perfect values each recovery. As this relation in a large part is determined by the slope of the drag calculation (as that determines the perfect value) we consider this unlikely as other magnets tend to stabilise this effect. In practice, we haven't seen this happen yet.

### Linear regression algorithms applied for recovery detection based on *CurrentDt* and time

We use the Linear Theil-Sen estimator for the stroke detection, as it noticeably improved stroke detection where OLS could not, regardless of parameterisation (see above). It is applied to the last *flankLength* datapoints of *currentDt* against time. Its slope is compared with the *minimumRecoverySlope*, and its Goodness of Fit with the *minimumStrokeQuality* (see [the physics of the stroke detection](./physics_openrowingmonitor.md#detecting-the-stroke-phase)).

### Regression algorithm used for Angular velocity &omega; and Angular Acceleration &alpha; based on the relation between &theta; and time

As *currentDt* only provides us with a position and time to work with, options for determining the values of &omega; and &alpha; are quite limited. The standard numerical approach of &omega; = ${&Delta;&theta; \over &Delta;t}$ and the subsequent &alpha; = ${&Delta;&omega; \over &Delta;t}$ are too imprecise and vulnerable to noise in *CurrentDt*. Tests with the data of the cubic function f(x) = x<sup>3</sup> + 2x<sup>2</sup> + 4x (the dataset of tests Alg_Integration_02 and Alg_Integration_03 in [`Flywheel.test.ts`](../app/engine/Flywheel.test.ts)) show that in an artificial noise free series simulating a continuous accelerating flywheel, the deviation of the numerical approach varies but is significant:

| Test | &omega; | &alpha; |
| --- | --- | --- |
| Noise free | -1.8% to -5% | -0.5% to -4.8% |
| Systematic noise (+/- 0.0001 sec error) | -1.95% to -2.66% | -11.05% to +9.69% |

As this table shows, the traditional numerical approach is too unstable to be useful, especially for determining the angular acceleration &alpha; where the deviation from the theoretical value deviates wildly. In the presence of random noise, deviations become bigger and power and force curves contain several spikes. A regression based approach results in a huge improvement in metric robustness, both in theory and practice.

We thus determine the Angular Velocity &omega; and Angular Acceleration &alpha; based on the regression of the function of &theta; and time, and then use the function's derivatives to determine angular velocity &omega; and angular acceleration &alpha;. The function of &theta; through time is quite dynamic: when a simple static force would be applied, &theta; would behave as 1/2 \* &alpha; \* t<sup>2</sup> + &omega;<sub>0</sub> \* t (where &omega;<sub>0</sub> is the angular velocity at t = 0), a quadratic function with respect to time. As the force on the flywheel is quite dynamic throughout the stroke, this function would probably be a cubic, quartic or even quintic in reality. Also observe that we use both the first derived function (i.e. &omega;) and the second derived function (i.e. &alpha;), requiring at least a quadratic regression algorithm, as a linear regressor would make the second derived function trivial.

Looking at the signals found in practice, we also observe specific issues, which could result in structurally overfitting the dataset if the polynomial would be too high, nullifying its noise reduction effect. As the sample of three rotations of a Concept2 flywheel in [the description of the cyclic error correction](#filtering-on-systematic-noise-on-currentdt) shows, due to production tolerances or deliberate design constructs, there are **systematic** errors in the data due to magnet placement or magnet polarity, resulting in systematic issues in the datastream.

We've chosen to implement a moving regressor in [`MovingWindowRegressor.ts`](../app/engine/utils/MovingWindowRegressor.ts). As the name suggests, it is based on a [Moving regression algorithm](https://en.wikipedia.org/wiki/Local_regression). More specifically, it shares many traits with a [Savitzky-Golay filter](https://en.wikipedia.org/wiki/Savitzky%E2%80%93Golay_filter). The key difference is that instead of a single estimate at the center of the window, the estimates of all windows that contained a datapoint are combined into a final estimate for that datapoint when it leaves the window. In our practical experience, this has made the algorithms more robust against outliers. Another major difference is the use of the underlying regression algorithm: where traditionally OLS is used, we use Quadratic Theil-Sen regression.

So far, we were able to implement Quadratic Theil-Sen regression and get reliable and robust results. The use of Quadratic Theil-Sen regression represents a huge improvement over the traditional numerical approach (as taken by [[1]](#1) and [[4]](#4)). In essence, it is a moving (local) regression approach, where the regression method is Theil-Sen instead of least squares. Practical testing has confirmed that Quadratic Theil-Sen outperformed all Linear Regression methods in terms of robustness and responsiveness. Based on extensive testing with multiple simulated rowing machines, Quadratic Theil-Sen has proven to deliver the best results and thus is selected to determine &omega; and &alpha;.

The (implied) underlying assumption underpinning the use of Quadratic Theil-Sen regression approach is that the Angular Acceleration &alpha; is constant, or near constant by approximation in the flank under measurement. In essence, quadratic Theil-Sen regression would be fitting if the acceleration would be a constant, and the relation of &theta;, &alpha; and &omega; thus would be captured in &theta; = 1/2 \* &alpha; \* t<sup>2</sup> + &omega;<sub>0</sub> \* t. We do realize that in rowing the Angular Acceleration &alpha;, by nature of the rowing stroke, will vary based on the position in the Drive phase: the ideal force curve is a haystack, thus the force on the flywheel varies in time.

As the number of datapoints in a *Flanklength* in the relation to the total number of datapoints in a stroke is relatively small, we use quadratic Theil-Sen regression as an approximation on a smaller interval. In tests, quadratic regression has proven to outperform (i.e. less susceptible to noise in the signal) both the numerical approach with noise filtering and the linear regression methods. When using the right efficient algorithm, this has the strong benefit of being robust to noise, at the cost of a O(n<sup>2</sup>) calculation per new datapoint (where n is the flanklength). Looking at the resulting fit of the Quadratic Theil-Sen estimator, we see that it consistently is above 0.98, which is an extremely good fit given the noise in the Concept 2 RowErg data. Therefore, we consider this is a sufficiently decent approximation while maintaining a sufficiently efficient algorithm to be able to process all data in the datastream in time.

Fitting a quadratic curve with at least two full rotations of data (in this case, 12 datapoints) seems to reduce the noise to very acceptable levels, forcing the algorithm to follow the trend, not the individual datapoints. In our view, fitting a third-degree polynomial would result in a better fit with the systematic errors, thus resulting in a much less robust signal. As a cubic regression analysis method will lead to overfitting certain error modes, we are constricted to quadratic regression analysis methods. By using a sliding window algorithm, using multiple quadratic approximations for angular velocity &omega; and angular acceleration &alpha; for the same datapoint, we aim to get close to a cubic regressors behaviour, without the overfitting.

Traditionally, the *Flanklength*, or the *bandwidth* in a Moving Least Squares regression, is a balance between robustness against noise and its responsiveness to details (i.e. the bias-variance trade-off). It is important to realize that unlike many other implementations, the *Flanklength* is also highly determined by the presence of systematic repeating errors in the signal: bad placement of specific magnets on the flywheel. The typical advice is to use a *Flanklength* of twice the number of magnets, as each window then contains the error of every magnet equally often, which strongly reduces the effect of the repeated patterns present in the data. It doesn't remove it completely, as such a pattern still influences the linear and quadratic terms of each fit.

Although the determination of angular velocity &omega; and angular acceleration &alpha; based on Quadratic Theil-Sen regression over the time versus angular distance &theta; works decently, we realize it does not respect the true dynamic nature of angular acceleration &alpha;. From a pure mathematical perspective, a higher order polynomial would be more appropriate. A cubic regressor, or even better a fourth order polynomial have shown to be better mathematical approximation of the time versus distance function for a Concept2 RowErg. We can imagine there are better suited third polynomial (cubic) approaches available that can robustly calculate &alpha; and &omega; as a function of time, based on the relation between time and &theta;. However, getting these to work in a datastream with very tight limitations on CPU-time and memory across many configurations is quite challenging.

However, there are some current practical objections against using these more complex methods:

* Higher order polynomials are less stable in nature, and overfitting is a real issue. As the displacement of magnets can present itself as a sinusoid-like curve (as the Concept 2 RowErg shows), 3rd or higher polynomials are inclined to follow that curve. As this might introduce wild shocks in our metrics, this might be a potential issue for application;
* A key limitation is the available number of datapoints. For the determination of a polynomial of the n-th order, you need at least n+1 datapoints (which in OpenRowingMonitor translates to a `flankLength`). Some rowers, for example the Sportstech WRX700, only deliver 5 to 6 datapoints for the entire drive phase, thus putting explicit limits on the number of datapoints available for such an approximation.
* Calculating a higher order polynomial in a robust way, for example by Theil-Sen regression, is CPU intensive. A quadratic approach requires a O(n<sup>2</sup>) calculation when a new datapoint is added to the sliding window (i.e. the flank). Our estimate is that with current known robust polynomial regression methods, a cubic approach requires at least a O(n<sup>3</sup>) calculation, and a 4th polynomial a O(n<sup>4</sup>) calculation. With smaller flanks (which determines the n) this has proven to be doable, but for machines which produce a lot of datapoints, and thus have more noise and a typically bigger `flankLength` (like the C2 RowErg and Nordictrack RX-800, both with a 12 `flankLength`), this becomes an issue: we consider completing 10<sup>3</sup> or even 10<sup>4</sup> complex calculations within the 5 milliseconds that is available before the next datapoint arrives, impossible.

We also observe that in several areas the theoretical best approach did not deliver the best practical result (i.e. a "better" algorithm delivered a more noisy result for &alpha; and &omega;). Therefore, this avenue isn't investigated yet, but will remain a continuing area of improvement.

This doesn't definitively exclude the use of more complex polynomial regression methods: alternative methods for higher polynomials within a datastream could be as CPU intensive as Theil-Sen Quadratic regression now, and their use could be isolated to specific combination of Raspberry hardware and settings. Thus, this choice for the specific algorithm will remain an active area of investigation for future versions.

## The selection and design of used mathematical algorithms

### Cyclic error correction algorithm

See [`/app/engine/utils/CyclicErrorFilter.ts`](../app/engine/utils/CyclicErrorFilter.ts)

This is a self-calibrating correction per magnet, using Weighted Least Squares regression to determine the structural relation between the raw and 'perfect' value for *currentDt*, and map that onto new datapoints. Its training is described in [the overview of the cyclic error correction](#filtering-on-systematic-noise-on-currentdt).

### Goodness of Fit

The Goodness of Fit is used throughout OpenRowingMonitor to eliminate unreliable datapoints: the cyclic error correction is trained with it, the regressions use it as the weight of each datapoint, and the moving regressor uses it to combine its estimates. We use two indicators: a global one, which all regressors provide, and a local one, which the Theil–Sen regressors provide.

The global Goodness of Fit is the weighted R<sup>2</sup> of the regression, with a minimum of 0.01:

$$ R^2 = \max(1 - {SSE \over SST}, 0.01) $$

Where SSE = &Sigma; w<sub>i</sub> \* e<sub>i</sub><sup>2</sup> is the weighted sum of the squared errors e<sub>i</sub> = y<sub>i</sub> - f(x<sub>i</sub>), and SST = &Sigma; w<sub>i</sub> \* (y<sub>i</sub> - $\overline{y}$)<sup>2</sup> is the weighted total sum of squares around the weighted average $\overline{y}$. When SSE = 0, R<sup>2</sup> is 1, and when SST = 0, it is 0.01.

The local Goodness of Fit expresses the distance of a specific datapoint to the regression curve, in the same terms as R<sup>2</sup>:

$$ local_i = \max(e^{e_i^2 \* &kappa;}, 0.01) $$

With:

$$ &kappa; = {W \* \ln(R^2) \over SSE} $$

Where W = &Sigma; w<sub>i</sub> is the total weight (&kappa; = 0 when SSE = 0). This definition has the following properties:

* The weighted geometric mean of the local scores equals R<sup>2</sup> (as long as no score hits the minimum): a datapoint scores 1 at zero error and R<sup>2</sup> at the weighted mean squared error;
* It is monotonic and bounded without clamping, and the minimum of 0.01 applies to all bad fits, local and global;
* Scaling all weights changes nothing, and the weight of a datapoint doesn't enter its own error.

We chose a definition that is consistent with R<sup>2</sup> instead of one measured against the scale of the residuals. When R<sup>2</sup> is close to 1, all definitions that are consistent with R<sup>2</sup> are equal to 1 - ${W \* e_i^2 \over SSE}$ \* (1 - R<sup>2</sup>) to first order, so none of them is more responsive than another. A residual based reference would be more responsive, but would no longer be consistent with R<sup>2</sup>. Among the definitions that are consistent with R<sup>2</sup>, we chose the geometric mean, as an arithmetic decomposition can't be both bounded and exact.

### Linear regression algorithms

There are several different linear regression methods [[9]](#9). We have several requirements on the algorithm:

* it has to deliver results in near-real-time scenarios in a datastream;

* if possible, it has to be robust to outliers: an outlier shouldn't skew the results too much [[10]](#10).

Ordinary Least Squares is by far the most efficient and can easily be applied to datastreams. However, it isn't robust. From a robustness perspective, the most promising methods are [least absolute deviations](https://en.wikipedia.org/wiki/Least_absolute_deviations) and the [Theil–Sen estimator](https://en.wikipedia.org/wiki/Theil%E2%80%93Sen_estimator). Of these methods, only the Theil–Sen estimator has a near-real-time solution. In the description of the linear regression methods, we describe the most promising ones.

#### Ordinary and Weighted Least Squares (OLS and WLS)

See [`/app/engine/utils/WLSLinearSeries.ts`](../app/engine/utils/WLSLinearSeries.ts)

Ordinary Least Squares regression (see [[5]](#5) and [[6]](#6)) produces results that are generally acceptable and the O(N) performance is well-suited for near-real-time calculations. When implemented in a datastream, the addition of a new datapoint is O(1), and the calculation of a slope also is O(1). When using a minimum threshold on the R<sup>2</sup> to disregard any unreliably approximated data, it can also be used to produce reliable results. Our implementation is the [weighted variant](https://en.wikipedia.org/wiki/Weighted_least_squares), which is used by the cyclic error correction.

#### Theil–Sen estimator (Linear TS)

See [`/app/engine/utils/TSLinearSeries.ts`](../app/engine/utils/TSLinearSeries.ts)

Although the Theil–Sen estimator has a O(N log(N)) solution available, however we could not find a readily available solution. We did manage to develop a solution that has a O(N) impact during the addition of an additional datapoint in a datastream with a fixed length window, and O(log(N)) impact when determining the slope.

### Polynomial regression algorithm

#### Quadratic Theil–Sen estimator (Quadratic TS)

See [`/app/engine/utils/TSQuadraticSeries.ts`](../app/engine/utils/TSQuadraticSeries.ts)

The Theil–Sen estimator can be expanded to apply to Quadratic functions, where the implementation is O(N<sup>2</sup>). Based on the [second divided difference](https://en.wikipedia.org/wiki/Divided_differences) of three datapoints, we can calculate the quadratic coefficient of the formula quite effectively, resulting in a robust estimation more fitting the data. See [`/app/engine/utils/TSQuadraticSeries.ts`](../app/engine/utils/TSQuadraticSeries.ts) for more information about the background of the implementation.

Theil-Sen is normally limited to linear regression. By using the second divided difference, and a "median of triplets" approach we devised an algorithm that can be used on quadratics. In essence, it calculates the quadratic coefficient of the ideal quadratic for each combination of three datapoints in the dataset:

$$ a = {{y_3 - y_2 \over x_3 - x_2} - {y_2 - y_1 \over x_2 - x_1} \over x_3 - x_1} $$

and uses a median to determine the quadratic coefficient. The second divided difference is mathematically identical to the leading coefficient of the Lagrange interpolation through the three datapoints, but it is numerically more precise. This suggests an O(n<sup>3</sup>) algorithm, where n is the *flankLength*. However, by use of a sliding window and reuse of previous calculation data reduced it to O(n<sup>2</sup>) per added datapoint, which is sufficient for all known applications. Some relevant elements need to be mentioned:

* Traditionally, all coefficients are determined in a single calculation cycle: the a, b and c are all calculated in the same cycle of Lagrange interpolations. However, we implemented a two-stage approach, after determining the quadratic coefficient a, the linear coefficient b and intercept c are calculated via linear Theil-Sen regression on the residuals y - a x<sup>2</sup>. Empirical testing shows that this leads to more consistent and better results (i.e. more accurate estimate of angular velocity &omega; and higher degrees of fit based on the same data). The computational penalty is relatively low, but the improvements are measurable.
* Use of Tukey's trimean instead of the median also had negative effects. Where a test sample (a Concept2 RowErg on drag 68, which is the most difficult for OpenRowingMonitor) with the current algorithm has an R<sup>2</sup> of 0.96, applying Tukey's trimean reduced this to a R<sup>2</sup> of 0.91 with a lot of stroke detection errors, even after adjusting key parameters accordingly.

Further improvements to the implementation of the Theil-Sen is an active topic of investigation.

#### Moving Regression analysis

See [`/app/engine/utils/MovingWindowRegressor.ts`](../app/engine/utils/MovingWindowRegressor.ts)

The moving regressor applies the Quadratic Theil–Sen estimator to a sliding window of *flankLength* datapoints, and combines the estimates of all windows that contained a datapoint. This combination is described below.

### Choices for the specific algorithms

#### Implementation choices in the Theil-Sen regression

Both Theil–Sen estimators are weighted, as each datapoint carries the Goodness of Fit reported by the cyclic error correction as its weight:

* the slope between two datapoints gets the product of their weights, and the slope is the weighted median of all these slopes. Similarly, the quadratic coefficient of three datapoints gets the product of their three weights;
* the intercept is the weighted median of y<sub>i</sub> - a \* x<sub>i</sub>, with the weight of datapoint i.

The medians are maintained in a balanced binary search tree (see [`/app/engine/utils/BinarySearchTree.ts`](../app/engine/utils/BinarySearchTree.ts)) that also stores the total weight of each subtree, so the weighted median can be found in O(log(N)). Where the median falls between two values, it is interpolated linearly on the cumulative weight.

#### Integration: Use of Quadratic Theil-Sen regression and a weighed average filter for determining &omega; and &alpha;

We implemented this using buffer with *flanklength* datapoints that acts like a sliding window. On each new datapoint the window slides one datapoint, and thus recalculates the critical parameters: a single &alpha; for the entire flank and the individual &omega;'s for each individual datapoint in the buffer. As each datapoint slowly slides out of the window, multiple approximations are made for the same point, resulting in several &alpha;'s and &omega;'s that are valid approximations for that specific datapoint. Once the datapoint slides out of the sliding window, there are *flankLength* number of approximations for &omega; and &alpha;. A key question is how to combine these multiple approximations &alpha; and &omega; into a single true value for these parameters.

To combine all valid values for &alpha; or &omega; for a specific datapoint to determine the definitive approximation of &alpha; and &omega; for that specific datapoint three main options are available:

* a median of all values. This approach has proven very robust, and can prevent noise from disturbing powercurves, it is very conservative. For example, when compared to Concept 2's results, the forcecurves roughly have the same shape, but the peak values are considerable lower. It also has the downside of producing "blocky" force curves.
* Using a weighed averager using Goodness of Fit. The weight is based on the R<sup>2</sup>: better fitting curves will result in a higher weight in the calculation, thus preferring approximations that are a better general fit with the data. This results in slightly more stable results and smoother force curves. This approach resulted in smoother (less blocky) force curves while retaining the responsiveness of the force curve. Based on testing (see tests Alg_Integration_02 and Alg_Integration_03 for the cubic function f(x) = x<sup>3</sup> + 2x<sup>2</sup> + 4x in [`Flywheel.test.ts`](../app/engine/Flywheel.test.ts)), we get the following results:

| Test | &omega; | &alpha; |
| --- | --- | --- |
| Noise free | -0.20% to -0.48% | -0.83% to -1.86% |
| Systematic noise (+/- 0.0001 sec error) | -0.18% to -0.46% | -1.05% to -1.95% |

* Using a weighed averager using both a global Goodness of Fit and a local goodness of fit indicator. The global weight is based on the R<sup>2</sup>: better fitting curves will result in a higher weight in the calculation, thus preferring approximations that are a better general fit for curve with the total data in the buffer. By also adding the [local Goodness of Fit indicator](#goodness-of-fit) (i.e. a proximity of the point to the curve at that specific point) a good local fit is also weighed in. This results in slightly more stable results and smoother force curves. This approach resulted in smoother (less blocky) force curves while retaining the responsiveness of the force curve. Based on testing (see tests Alg_Integration_02 and Alg_Integration_03 for the cubic function f(x) = x<sup>3</sup> + 2x<sup>2</sup> + 4x in [`Flywheel.test.ts`](../app/engine/Flywheel.test.ts)), we get the following results:

| Test | &omega; | &alpha; |
| --- | --- | --- |
| Noise free | -0.20% to -0.47% | -0.83% to -1.86% |
| Systematic noise (+/- 0.0001 sec error) | -0.18% to -0.46% | -1.05% to -1.95% |

These ranges cover the last seven datapoints of these tests. The first estimates of these tests deviate more (up to -6.64% for &omega; and +38.46% for &alpha;); after these, the deviations reach -0.79% for &omega; and -3.03% for &alpha; (-3.08% with systematic noise) before settling in the ranges above.

Comparison across these tables shows that using the Goodness Of Fit is needed to get more reliable results. The effect of using the Local Goodness of Fit is not that convincing based on this data, but a more detailed analysis of the data shows small improvements with the respect to the version without the Local Goodness of Fit version. So we choose the weighed averager as basis for the combination of the multiple approximations into a single one.

Additionally, the weight of each estimate includes the position of the datapoint in the window, using a Gaussian kernel centred in the middle of the window, with a standard deviation of half the window width (see [`/app/engine/utils/Gaussian.ts`](../app/engine/utils/Gaussian.ts)). Thus, an estimate for a datapoint near the middle of a window gets more weight than an estimate for a datapoint near its edges, which still get 61% of that weight. Thus, the weight of an estimate is the product of the R<sup>2</sup> of the window, the local Goodness of Fit of the datapoint and its Gaussian weight.

Finding a better approximation algorithm that ignores outlying values while maintaining the true data responsiveness is a subject for further improvement.

## Open Issues, Known problems and Regrettable design decisions

### Time neutrality of the cyclic error correction

The cyclic error correction keeps the average of its slopes at 1 to prevent time drift. This keeps the time neutral to first order. However, with relative placement errors &epsilon;<sub>i</sub> of the magnets (which sum to zero over a rotation, a property known as circle closure [[12]](#12)), the correct slopes are ${1 \over 1 + &epsilon;_i}$, whose average is approximately 1 plus the average of &epsilon;<sub>i</sub><sup>2</sup>. Forcing that average to 1 thus shortens the time by approximately the average of &epsilon;<sub>i</sub><sup>2</sup>. In the systematic noise test of the Flywheel tester, this results in a time that is 0.014% short.

Normalising the harmonic mean of the slopes to 1 instead (i.e. the average of ${1 \over slope}$) would be exact for placement errors when *systematicErrorAgressiveness* is 1. As this is a second order effect, it currently has a low priority.

### Using iteration instead of running sums for Theil-Sen Goodness Of Fit

Currently, both the Theil-Sen regressors (i.e. `TSLinearSeries.ts` and `TSQuadraticSeries.ts`) iterate over the datapoints in the flank, and determine the sse and sst for the Goodness of Fit calculation. There is an alternative approach, using running sums. This approach has the huge benefit that running sums are less CPU intensive to maintain, and don't force a sudden large calculation. Key concern here is the dragfactor calculation at the end of a recovery that iterates over a large collection (often over 200 datapoints for a Concept2 RowErg), resulting in a significant workload at one specific moment. When using running sums that are maintained throughout the recovery, it should maintain a lower profile as much of the work is done in small pieces throughout the recovery phase.

For linear regression, it is defined as:

```math
\begin{aligned}
&sse = \left( \sum_{i=1}^n weight_i y_i^2 \right)\\
&  - \left( 2b \sum_{i=1}^n weight_i y_i \right)\\
&  - \left( 2a \sum_{i=1}^n weight_i x_i y_i \right)\\
&  + \left( b^2 \sum_{i=1}^n weight_i \right)\\
&  + \left( 2ab \sum_{i=1}^n weight_i x_i \right)\\
&  + \left( a^2 \sum_{i=1}^n weight_i x_i^2 \right)\\

&sst = \left( \sum_{i=1}^n weight_i y_i^2 \right)\\
&  - \left( 2 * \overline{y} * \sum_{i=1}^n weight_i y_i \right)\\
&  + \left( \overline{y}^2 * \sum_{i=1}^n weight_i \right)\\
\end{aligned}
```

Where $(x_i, y_i)$ is the i-th datapoint in the flank, and $weight_i$ its weight. $\overline{y}$ is the weighted average of the entire flank in the y axis. a and b are the coefficients in $y = a x + b$.

For quadratic functions, it is defined as:

```math
\begin{aligned}
&sse = \left( \sum_{i=1}^n weight_i y_i^2 \right)\\
&  - \left( 2c \sum_{i=1}^n weight_i y_i \right)\\
&  - \left( 2b \sum_{i=1}^n weight_i x_i y_i \right)\\
&  - \left( 2a \sum_{i=1}^n weight_i x_i^2 y_i \right)\\
&  + \left( 2bc \sum_{i=1}^n weight_i x_i \right)\\
&  + \left( 2ac \sum_{i=1}^n weight_i x_i^2 \right)\\
&  + \left( b^2 \sum_{i=1}^n weight_i x_i^2 \right)\\
&  + \left( 2ab \sum_{i=1}^n weight_i x_i^3 \right)\\
&  + \left( a^2 \sum_{i=1}^n weight_i x_i^4 \right)\\
&  + \left( c^2 \sum_{i=1}^n weight_i \right)\\

&sst = \left( \sum_{i=1}^n weight_i y_i^2 \right)\\
&  - \left( 2 * \overline{y} * \sum_{i=1}^n weight_i y_i \right)\\
&  + \left( \overline{y}^2 * \sum_{i=1}^n weight_i \right)\\
\end{aligned}
```

Where $(x_i, y_i)$ is the i-th datapoint in the flank, and $weight_i$ its weight. $\overline{y}$ is the weighted average of the entire flank in the y axis. a, b and c are the coefficients in $y = a x^2 + b x + c$

However, these implementations suffered from numerical instability. This exposed itself at relatively small sessions (a 2500 meter row on a Concept2 RowErg) where the Goodness Of Fit of the drag calculation started to drift, and the error between the iteration and running sum started to grow from 10<sup>-15</sup> to 10<sup>-2</sup>. This latter disturbs the functioning of OpenRowingMonitor. As in the running sum variation a Goodness Of Fit over 1 was frequently encountered, we considered it very likely that it is faulty. Making the underlying `Series.ts` object, that is responsible for maintaining these running sums, much more robust by forcing continuous recalculations of these running sums did not resolve this issue.

The cause is the size of x: as x is the time since the start of the session, the individual terms in these formulae grow as the session progresses, while the sse is a small difference between them. This catastrophic cancellation consumes the available precision, which explains why recalculating the running sums doesn't help, and why a negative sse (and thus a Goodness Of Fit over 1) can occur. Expressing x relative to a reference within the data keeps these terms small: for the drag calculation, the first datapoint of the recovery is a natural reference, as that regression is reset at the start of each recovery. For the sliding windows of the flank, this reference has to move with the window.

The current implementation thus relies on the iterative approach, despite the running sum being computationally much more efficient.

## References

<a id="1">[1]</a> Anu Dudhia, "The Physics of ErgoMeters" <http://eodg.atm.ox.ac.uk/user/dudhia/rowing/physics/ergometer.html>

<a id="4">[4]</a> Dave Vernooy, ErgWare source code <https://github.com/dvernooy/ErgWare/blob/master/v0.5/main/main.ino>

<a id="5">[5]</a> Wikipedia, "Simple Linear Regression" <https://en.wikipedia.org/wiki/Simple_linear_regression>

<a id="6">[6]</a> University of Colorado, "Simple Linear Regression" <https://www.colorado.edu/amath/sites/default/files/attached-files/ch12_0.pdf>

<a id="9">[9]</a> Wikipedia, "Linear regression" <https://en.wikipedia.org/wiki/Linear_regression>

<a id="10">[10]</a> Wikipedia, "Robust regression" <https://en.wikipedia.org/wiki/Robust_regression>

<a id="11">[11]</a> Incomplete Theil-Sen Regression <https://www.fon.hum.uva.nl/praat/manual/theil_regression.html>

<a id="12">[12]</a> Xiaoyi Wang, Longyuan Xiao, Kunlei Zheng, Chengxiang Zhao, Mingkang Liu, Tianyang Yao, Dongjie Zhu, Gaojie Liang and Zhaoyao Shi, "Self-Calibration Method for Circular Encoders Based on Inertia and a Single Read-Head", Sensors, 24(10), 3069, 2024 <https://doi.org/10.3390/s24103069>

<a id="13">[13]</a> Joannes N. M. de Jong and Barry Wolf, "Automatic encoder calibration", US patent 5,138,564, 1992 <https://patents.google.com/patent/US5138564>
