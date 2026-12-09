# The physics behind OpenRowingMonitor

<!-- markdownlint-disable no-inline-html -->
In this document we explain the physics behind the OpenRowingMonitor, to allow for independent review and software maintenance. This document is to be read in conjunction with the [mathematical foundations of OpenRowingMonitor](./Mathematical_Foundations.md), as that describes the implementation choices for the specific (regression) algorithms used for specific functions. This work wouldn't have been possible without some solid physics, described by some people with real knowledge of the subject matter. Please note that any errors in our implementation probably are on us, not them. When appropriate, we link to these sources. When possible, we also link to the source code to allow further investigation and keep the link with the actual implementation.

Please note that this text is used as a rationale for design decisions of the physics used in OpenRowingMonitor. So it is of interest for people maintaining the code (as it explains why we do things the way we do) and for academics to verify or improve our solution. For these academics, we conclude with a section of open design issues as they might provide avenues of future research. If you are interested in just using OpenRowingMonitor as-is, this might not be the text you are looking for.

## Basic concepts

Before we analyze the physics of a rowing engine, we first need to define the basic concepts. First we identify the key physical systems at play, then we define the key phases in the rowing stroke.

### Physical systems in a rower

A rowing machine effectively has two fundamental movements:

* a **linear** movement (the rowing person moving up and down the rail, or a boat moving forward) and
* a **rotational** movement where the energy that the rower inputs in the system is absorbed through a flywheel (either a solid one, or a liquid one) [[1]](#1).

Physically these movements are related, as they are connected by a chain or belt, allowing the rowing person to move the flywheel. This is shown in the following figure:

<img src="img/physics/indoorrower.png" alt="Image showing a rowing machine with its linear and rotational energy systems" width="700">
<span class="caption">A basic view of an indoor rower's energy systems</span>

The linear and rotational speeds are related: the stronger/faster you pull in the linear direction, the faster the flywheel will rotate. The rotation of the flywheel simulates the effect of a boat in the water: after the stroke, the boat will continue to glide, only dampened by the drag of the boat, and so does the flywheel.

There are several types of rowers:

* **Water resistance**, where rowing harder will increase the resistance

* **Air resistance**: where rowing harder will increase the resistance

* **Magnetic resistance**: where rowing harder will increase the resistance as well, as the resistance of a magnetic (eddy current) brake is proportional to the speed of the flywheel [[16]](#16)

There are also hybrid rowers, which combine air resistance and magnetic resistance. The differences in physical behavior can be significant, for example a magnetic rower's resistance is proportional to the flywheel's speed, while an air rower's resistance is proportional to the square of the flywheel's speed (formula 3.4 in [[1]](#1)). We suspect that a water rower behaves slightly differently from an air rower, as the rotated water mass changes shape when the rotational velocity changes. Currently for OpenRowingMonitor, we consider that the key principle is similar enough for all these rowers (some mass is made to spin and drag brings its speed down) to treat them all as an air rower as a first approximation. However, we are still investigating how to adapt for these specific machines.

### Phases in the rowing stroke

What separates rowing from many other sports is its discontinuous nature: for example, in cycling the force constantly shifts between left and right leg, but remains relatively constant throughout the rotation. In rowing, a stroke begins with a powerful *Drive* phase, which is followed by an unpowered *Recovery*. Visually, it can be depicted as follows:

```mermaid
stateDiagram-v2
  direction LR
  Drive --> Recovery
  Recovery --> Drive
```

<span class="caption">Basic phases of a rowing stroke</span>

On an indoor rower, the rowing cycle normally starts with a drive, followed by a recovery. We define them as follows:

* The **Drive phase**, where the rower pulls on the handle

* The **Recovery Phase**, where the rower returns to his starting position

Combined, we define a *Drive* followed by a *Recovery* a **Stroke**. In the calculation of several metrics, the requirement is that it should include *a* *Drive* and *a* *Recovery*, but order isn't a strict requirement for some metrics [[2]](#2). We define such combination of a *Drive* and *Recovery* without particular order a **Cycle**, which allows us to calculate these metrics twice per *stroke*.

## Leading design principles of the rowing engine

As described in [the architecture](Architecture.md), the rowing engine is the core of OpenRowingMonitor and consists of four major parts:

* `engine/Flywheel.ts`, which determines rotational metrics,

* `engine/Rower.ts`, which transforms rotational metrics in a rowing state and linear metrics,

* `engine/RowingStatistics.ts`, which persists metrics during the stroke and optimizes metrics for presentation,

* `engine/SessionManager.ts`, which manages session state and session metrics.

Although the physics is well-understood and even well-described publicly (see [[1]](#1),[[2]](#2),[[3]](#3) and [[4]](#4)), applying these formulae in a practical solution for multiple rowers delivering reliable results is quite challenging. Especially small errors, noise, tend to produce visible effects on the recorded metrics. Therefore, in our design of the physics engine, we obey the following principles (see also [the architecture document](Architecture.md)):

* stay as close to the original data as possible (thus depend on direct measurements as much as possible) instead of heavily depend on derived data. This means that there are two absolute values we try to stay close to as much as possible: the **time between an impulse** and the **Number of Impulses**, where we consider **Number of Impulses** most reliable, and **time between an impulse** reliable but containing noise (the origin and meaning of these metrics, as well the effects of this approach are explained later);

* use robust calculations wherever possible (i.e. not depend on a single measurement, extrapolations, derivation, etc.) to reduce effects of measurement errors. A typical issue is the role of *currentDt*, which is often used as a divisor with small numbers as &Delta;t, increasing the effect of measurement errors in most metrics. When we do need to calculate a derived function, we choose to use a robust linear regression method to reduce the impact of noise and then use the function to calculate the derived function;

* Be as close to the results of the Concept2 when possible and realistic, as they are considered the golden standard in indoor rowing metrics.

## Relevant rotational metrics

Typically, actual measurements are done in the rotational part of the rower, on the flywheel. We explicitly assume that OpenRowingMonitor measures the flywheel movement (directly or indirectly). Some rowing machines are known to measure the movement of the driving axle and thus the velocity and direction of the handle, and not the driven flywheel. This type of measurement blocks access to the physical behaviour of the flywheel (especially acceleration and coast down behaviour), thus making most of the physics engine irrelevant. OpenRowingMonitor can handle some of these rowing machines by fixing specific parameters, but as this measurement approach excludes any meaningful measurement, we will exclude it in the further description.

In a typical rowing machine, there is a magnetic reed sensor or optical sensor that will measure time between either magnets or reflective stripes on the flywheel or impeller, which gives an **Impulse** each time a magnet or stripe passes. For example, when the flywheel rotates on a NordicTrack RX800, the passing of a magnet on the flywheel triggers a reed-switch, that delivers a pulse to our Raspberry Pi.

Depending on the **number of impulse providers** (i.e. the number of magnets or stripes), the number of impulses per rotation increases, increasing the resolution of the measurement. As described in [the architecture](Architecture.md), OpenRowingMonitor's `GpioTimerService.js` measures the time between two subsequent impulses and reports as a *currentDt* value. The constant stream of *currentDt* values is the basis for all our angular calculations, which are typically performed in the `pushValue()` function of `engine/Flywheel.ts`.

OpenRowingMonitor needs to keep track of several metrics about the flywheel and its state, including:

* The **Angular Distance** of the flywheel in Radians (denoted with &theta;): in essence the distance the flywheel has travelled (i.e. the number of Radians the flywheel has rotated) since the start of the session;

* The **Time since start** of the flywheel in seconds (denoted with t): in essence the time the flywheel has been spinning since the start of the session;

* The **Angular Velocity** of the flywheel in Radians \* s<sup>-1</sup> (denoted with &omega;): in essence the angle in Radians the flywheel rotates per second (i.e. 2&pi; times the number of rotations per second);

* The **Angular Acceleration** of the flywheel in Radians \* s<sup>-2</sup> (denoted with &alpha;): the acceleration/deceleration of the flywheel;

* The **flywheel inertia** of the flywheel in kg \* m<sup>2</sup> (denoted with I): the resistance of the flywheel to acceleration/deceleration;

* The *estimated* **drag factor** of the flywheel in N \* m \* s<sup>2</sup> (denoted with k): the level of (air/water/magnet) drag encountered by the flywheel, as a result of a damper setting.

* The **Torque** on the flywheel in kg \* m<sup>2</sup> \* s<sup>-2</sup> (denoted with &tau;): the moment of force the rower applies to the flywheel.

* Detecting power on the flywheel: whether there is a force on the flywheel.

Being limited to the time between impulses, *currentDt*, as only measurement means we can't measure any of these metrics directly, and that we have to accept some deviations in these measurements as they are reported in discrete intervals.

Additionally, small mechanical deviations, vibrations in the chassis (due to tiny unbalance in the flywheel) and latency inside the software stack can lead to small deviations in the measurement of *currentDt*. Dealing with these deviations is a dominant issue, especially because we have to deal with a wide range of machines. Aside from implementing noise reduction, we also focus on using robust calculations: calculations that don't deliver radically different results when a small measurement error is introduced in the measurement of *currentDt*. We typically avoid things like direct derivations based on single values, as directly deriving over small values of *currentDt* with small errors typically produces huge deviations in the resulting estimate. As an alternative, we use (robust) regression over multiple values, and use the derivatives of the resulting function instead. We do this at the cost of reducing the accuracy of the data, as this approach tends to dampen real occurring peaks in the stroke data. However, this inaccuracy with respect to the perfect theoretical model is needed to prevent estimates to become too unstable for practical use or which can only be used with heavy smoothing later on in the process (typically smoothing across strokes by `engine/RowingStatistics.ts`).

### Determining the "Time since start" of the flywheel

This is determined by summing the **time between impulses**, after the cyclic error correction has removed the systematic errors from each value (see the [mathematical foundations of OpenRowingMonitor](./Mathematical_Foundations.md#filtering-on-systematic-noise-on-currentdt)). Random noise has little to no impact on this metric, as on average it cancels out. The cyclic error correction is designed not to make the time drift: once it has learned the systematic errors, its corrections cancel out over a rotation. In `engine/Flywheel.test.ts`, the time since start after 200 strokes (589.14 s) deviates -1.21 ms from the true time with random noise (Totals_02), and -0.56 ms with systematic noise (Totals_03). On data that doesn't carry the learned errors, the correction adds a small amount of time (see [the open issues of the mathematical foundations](./Mathematical_Foundations.md#time-neutrality-on-data-without-the-learned-cyclic-error)).

### Determining the "Angular Position" of the flywheel

As the impulse-givers are evenly spread over the flywheel, this can be robustly measured by counting the total number of impulses, **Number of Impulses**, and multiply it with the **angular displacement** between two **impulses** (i.e. ${2&pi; \over number of impulse providers on the flywheel}$).

In theory, there are two threats here:

* Potentially missed impulses due to sticking sensors or too short intervals for the Raspberry Pi to detect them. So far, this hasn't happened.
* Ghost impulses, typically caused by **bounce** effects of the sensor where the same magnet is seen twice by the sensor. The best resolution is a better mechanical construction of magnets and sensors or adjust the **debounce filter**.

### Determining the "Angular Velocity" and "Angular Acceleration" of the flywheel

The traditional approach [[1]](#1), [[8]](#8), [[13]](#13) suggests a numerical approach to Angular Velocity &omega;:

$$ &omega; = {&Delta;&theta; \over &Delta;t} $$

This formula is dependent on &Delta;t, which is susceptible to noise, making this numerical approach to the calculation of &omega; volatile. From a more robust perspective, we approach &omega; as the first derivative of the function between *time since start* and the angular position &theta;, where we use a robust regression algorithm to determine the function and thus the first derivative.

The traditional numerical approach [[1]](#1), [[8]](#8), [[13]](#13) to Angular Acceleration &alpha; would be:

$$ &alpha; = {&Delta;&omega; \over &Delta;t} $$

Again, the presence of &Delta;t would make this calculation of &alpha; volatile. From a more robust perspective, we approach &alpha; as the second derivative of the function between *time since start* and the angular position &theta;, where we use a robust regression algorithm to determine the function and thus the second derivative.

Summarizing, both Angular Velocity &omega; and Angular Acceleration &alpha; are determined through the same regression algorithm based on the derivatives of the function between *time since start* and the angular position &theta;, where the first derivative of the function represents the Angular Velocity &omega; and the second derivative represents the Angular Acceleration &alpha;.

### Determining the "drag factor" of the flywheel

In the recovery phase, the only force exerted on the flywheel is the (air-/water-/magnetic-)resistance. Thus we can calculate the *drag factor of the flywheel* based on deceleration through the recovery phase [[1]](#1). This calculation is performed in the `markRecoveryPhaseCompleted()` function of `engine/Flywheel.ts`. There are several approaches described in literature [[1]](#1), which OpenRowingMonitor extends to deliver a reliable and practically applicable approach.

A first numerical approach is presented in [[1]](#1) as the first form of formula 7.2:

$$ k = - I \* {&Delta;&omega; \over &Delta;t} \* {1 \over &omega;^2} $$

Where the resulting k should be averaged across the rotations of the flywheel. The downside of this approach is that it introduces &Delta;t in the divider of the drag calculation, making this calculation potentially volatile, especially in the presence of systematic errors in the flywheel construction (as is the case with Concept2 Model D and later). Our practical experience based on testing confirms this volatility. An alternative numerical approach is presented in [[1]](#1) as the second form of formula 7.2:

$$ k = I \* {&Delta;({1 \over &omega;}) \over &Delta;t} $$

Where this is calculated across the entire recovery phase. Again, the presence of &Delta;t in the divider potentially introduces a type of undesired volatility. Testing has shown that even when &Delta;t is chosen to span the entire recovery phase, reducing the effect of single values of *currentDt*, the calculated drag factor is more stable but still is too unstable to be used, as both &omega;'s used in this calculation still depend on single values of *currentDt*. Additionally, small errors in detection of the drive or recovery phase would change &omega; dramatically, throwing off the drag calculation significantly (see also [this elaboration](physics_openrowingmonitor.md#use-of-simplified-power-calculation)). Therefore, such an approach typically requires averaging across strokes to prevent drag poisoning (i.e. a single bad measurement of *currentDt* throwing off the drag factor significantly, and thus throwing off all dependent linear metrics significantly), which still lacks robustness of results as drag tends to fluctuate throughout a session.

We can transform formula 7.2 to the definition of the slope of a line, by doing the following:

$$ { k \over I } = {&Delta;({1 \over &omega;}) \over &Delta;t} $$

Thus k/I represents the slope of the graph depicted by *time since start* on the *x*-axis and ${1 \over &omega;}$ on the *y*-axis, during the recovery phase of the stroke. Using regression analysis that is robust to outliers, one can calculate this in a robust manner, reducing the dependence on both the calculation of &omega; and stroke detection. As &omega; already is calculated robustly, it is expected to contain few outliers.

However, the drag factor can also be determined from the *currentDt* values directly, without determining &omega; first. During the recovery, the drag (formula 3.4 [[1]](#1)) is the only torque acting on the flywheel (formula 7.1 [[1]](#1)), so the flywheel's motion follows:

$$ I \* {d&omega; \over dt} = - k \* &omega;^2 $$

This is the motion of a body under quadratic resistance, which has the following solution [[17]](#17), where &omega;<sub>0</sub> is the angular velocity at t = 0:

$$ {1 \over &omega;(t)} = {1 \over &omega;_0} + {k \over I} \* t $$

This is the straight line that formula 7.2 describes. Integrating &omega; over time gives the angular distance travelled since t = 0 [[17]](#17):

$$ &theta;(t) = {I \over k} \* \ln(1 + {k \over I} \* &omega;_0 \* t) $$

OpenRowingMonitor doesn't measure &omega; or &theta; at arbitrary moments, but the moments at which the flywheel has rotated another &Delta;&theta; = ${2&pi; \over Impulses Per Rotation}$. Solving the previous formula for t gives the moment at which the flywheel reaches angular distance &theta;:

$$ t(&theta;) = {I \over k \* &omega;_0} \* (e^{k \* &theta; \over I} - 1) $$

As *currentDt* is the difference between two subsequent moments, t(&theta;) - t(&theta; - &Delta;&theta;), it can be written as:

$$ currentDt = (1 - e^{- {k \* &Delta;&theta; \over I}}) \* {I \over k} \* {1 \over &omega;_{end}} $$

Where &omega;<sub>end</sub> is the angular velocity at the end of the interval. As ${1 \over &omega;}$ is a straight line in time, *currentDt* is a straight line in time as well, when each *currentDt* is placed at the *time since start* at the end of its interval (which is how OpenRowingMonitor records it). The slope of this line is:

$$ slope = {&Delta;currentDt \over &Delta;t} = 1 - e^{- {k \* &Delta;&theta; \over I}} $$

Thus the drag factor can be determined through:

$$ k = - {I \over &Delta;&theta;} \* \ln(1 - slope) = - I \* {Impulses Per Rotation \over 2&pi;} \* \ln(1 - slope) $$

As this formula shows, the drag factor is effectively determined by the slope of the line created by *time since start* on the *x*-axis and the corresponding *currentDt* on the *y*-axis, for each recovery phase. This approach also brings this calculation as close as possible to the measured *currentDt* data, while not using an individual *currentDt* as a divider, which are explicit design goals to reduce data volatility. Determining a resistance from the moments at which fixed positions are passed, instead of from velocities, is also used in coast-down tests of vehicles, where the times at fixed markings along a track are fitted with the distance-time solution of the equation of motion [[18]](#18), [[19]](#19).

Substituting &omega; = ${&Delta;&theta; \over currentDt}$ in formula 7.2 instead results in a linear relation:

$$ k = slope \* I \* {Impulses Per Rotation \over 2&pi;} $$

However, this substitution treats the average angular velocity across an interval as the angular velocity at the moment the interval is recorded, which is equivalent to a time delay [[20]](#20). As a result, the linear relation is only the first term of the series expansion of the logarithm above, and it underestimates the drag factor by a fraction of approximately ${k \* &Delta;&theta; \over 2 \* I}$. This error increases with the drag factor and with fewer impulses per rotation, and decreases with a higher flywheel inertia. As it changes with the damper setting, the calibration of a monitor can't fully compensate for it. Placing each *currentDt* at the middle of its interval would largely remove the error of the linear relation as well, but it would make the time of each datapoint depend on that individual, potentially noisy, *currentDt*. Therefore, we use the exact relation instead.

This relation is exact for a drag that is proportional to &omega;<sup>2</sup> (formula 3.4 [[1]](#1)). For machines where this isn't the case (see [the physical systems in a rower](#physical-systems-in-a-rower)), it is an approximation, as is the drag factor itself.

Both slopes can be determined through linear regression (see [[5]](#5) and [[6]](#6)) for the collection of datapoints for a specific recovery phase. Although both regression approaches are mathematically valid, they do yield different results: the first approach depends on angular velocity &omega; as its input, where the second approach depends on the *currentDt* values themselves. As &omega; is the result of a regression across a flank of *flankLength* datapoints, &omega; near the start and the end of the recovery is influenced by the adjacent drive phases, where a *currentDt* only describes its own interval. Comparing the results for both approaches:

* For approach 1, on a Concept2, the typical R<sup>2</sup> is around @@ (low drag) to @@ (high drag) for steady state rowing. Also, calculated drag has a standard deviation of @@ (low drag) to @@ (high drag) across a session.
* For approach 2, on a Concept2, the typical R<sup>2</sup> is around 0.96 (low drag) to 0.99 (high drag) for steady state rowing. Also, calculated drag has a standard deviation of @@ (low drag) to @@ (high drag) across an entire session.

Therefore, in line with our design principles, we choose the second approach.

For determining the slope, we use the linear Theil-Sen Estimator, which is sufficiently robust against noise, especially when filtering on low R<sup>2</sup>. The approach of using R<sup>2</sup> has the benefit of completely relying on metrics contained in the algorithm itself for quality control: the algorithm itself signals a bad fit due to too much noise in the calculation. When *autoAdjustDragFactor* is set to true, the drag factor of a recovery is accepted when:

* the regression contains enough datapoints (more than *minimumRecoveryTime* divided by *maximumTimeBetweenImpulses*);

* the slope lies between 0 and 1: outside this range, the flywheel isn't decelerating or the logarithm isn't defined;

* its R<sup>2</sup> is at least *minimumDragQuality*. This condition is only applied once a drag factor has been accepted: as long as no drag factor has been accepted (at the start of a session and after a pause), the configured drag factor is used and the R<sup>2</sup> isn't checked.

Additionally, as the drag does not change much from stroke to stroke, a running weighed average across several strokes (set by *dragFactorSmoothing*) is used, where the R<sup>2</sup> is used as its weight. This has the benefit of favouring better fitting curves over less optimal fitting curves (despite all being above the R<sup>2</sup> threshold set). Practical experiments show that this approach outperforms any other noise dampening filter. When *autoAdjustDragFactor* is set to false, the configured drag factor is used throughout.

Using the regression of *currentDt* over time has the added benefit that its regression line provides the noise free 'perfect' values of *currentDt* that the cyclic error correction needs to correct systematic errors in the magnet placement. This further increases the Goodness of Fit to 0.9997 on almost all drag factors (see the [mathematical foundations of OpenRowingMonitor](./Mathematical_Foundations.md#filtering-on-systematic-noise-on-currentdt)).

### Determining the "Torque" of the flywheel

The torque &tau; on the flywheel can be determined based on formula 8.1 [[1]](#1):

$$ &tau; = I \* ({&Delta;&omega; \over &Delta;t}) + D $$

As ${&Delta;&omega; \over &Delta;t}$ = &alpha; and D = k \* &omega;<sup>2</sup> (formula 3.4, [[1]](#1)), we can simplify this further by:

$$ &tau; = I \* &alpha; + k \* &omega;^2 $$

Here, &tau; is the torque the rower applies to the flywheel (through the handle, chain and sprocket). The net torque on the flywheel, I \* &alpha; = &tau; - k \* &omega;<sup>2</sup>, determines whether the flywheel accelerates or decelerates. In an unpowered recovery, &tau; is zero, and the drag is the only torque left (I \* &alpha; = - k \* &omega;<sup>2</sup>).

As &alpha; and &omega; have been derived in a robust manner, and there are no alternative more robust approaches to determining instant &tau; that allows for handle force curves, we consider this the best attainable result. How closely the resulting force follows known force curves is measured in [the accuracy of the handle force curve](#accuracy-of-the-handle-force-curve).

## Detecting the stroke phase

One of the key elements of rowing is detecting the stroke phases and thus calculate the associated metrics for that phase. Assuming that `engine/Flywheel.ts` has determined whether there is a force present on the flywheel, `engine/Rower.ts` can now transform this information into the phase of the rowing stroke. On an indoor rower, the rowing cycle normally starts with a drive, followed by a recovery. This results in the following phases:

* The **Drive phase**, where the rower pulls on the handle, some force on the flywheel is exerted and the flywheel is accelerating or at least not decelerating in accordance with the drag;

* The **Recovery Phase**, where the rower returns to his starting position and the flywheel decelerates as the drag on the flywheel is slowing it down;

As the rowing cycle follows this fixed schema, OpenRowingMonitor models it as a finite state machine (implemented in `handleRotationImpulse()` in `engine/Rower.ts`). Next to the *Drive* and *Recovery*, this state machine has two states for when the rower isn't rowing: *WaitingForDrive*, where it waits for rowing to (re)start at the start of a session or after a pause, and *Stopped*, after the session has been stopped.

```mermaid
stateDiagram-v2
  direction LR
  [*] --> WaitingForDrive
  WaitingForDrive --> Drive: Above minimum speed<br>and powered
  WaitingForDrive --> Recovery: Above minimum speed<br>and unpowered
  Drive --> Recovery: Unpowered after<br>minimumDriveTime
  Recovery --> Drive: Powered after<br>minimumRecoveryTime
  Recovery --> WaitingForDrive: Dwelling after<br>maximumStrokeTimeBeforePause
  Stopped --> WaitingForDrive: Movement<br>allowed
```

<span class="caption">Finite state machine of rowing cycle</span>

Here:

* the flywheel is *above minimum speed* when its angular velocity at the start of the flank (the series of the last *flankLength* impulses) is at least the angular displacement between two impulses divided by *maximumTimeBetweenImpulses*, and the *currentDt* at the start of the flank lies between *minimumTimeBetweenImpulses* and *maximumTimeBetweenImpulses*;

* *powered* and *unpowered* are determined by `isPowered()` and `isUnpowered()` of `engine/Flywheel.ts`, which are described below. When OpenRowingMonitor is waiting for a drive and the flywheel is above its minimum speed but unpowered, the cycle starts with a recovery;

* a drive has to last at least *minimumDriveTime* (except in the first stroke of a session) and a recovery at least *minimumRecoveryTime* before the next phase can start. Until then, the state machine stays in the current phase;

* the flywheel is *dwelling* when its angular velocity is below the minimum speed, while the *currentDt*'s still lengthen consistently with an unpowered flywheel (`isDwelling()` of `engine/Flywheel.ts`). When this happens more than *maximumStrokeTimeBeforePause* after the start of the last drive, rowing is considered paused;

* next to these transitions, a pause command moves the state machine to *WaitingForDrive* and a stop command moves it to *Stopped*, from any state. In *Stopped*, the state machine doesn't respond to the flywheel until movement is allowed again.

From the perspective of OpenRowingMonitor, there only is a stream of *currentDt*'s, which should form the basis of this detection:

The following picture shows the time between impulses through time:
<img src="img/physics/flywheelmeasurement.png" alt="Image showing the currentDt measurements of the flywheel through time" width="700">
<span class="caption">example currentDt Measurements of a flywheel</span>

OpenRowingMonitor combines two types of force detection, which work independently: *basic force detection* and *advanced stroke detection*. Both can detect a stroke accurately, and the combination has proven its use.

In `engine/Flywheel.ts`, two functions provide force detection, which use the following criteria before attempting a stroke phase transition:

* `isPowered()`: which indicates a force is present, suggesting a drive phase. This is true when the slope of a series of *flankLength* times between impulses is below the **minimumRecoverySlope** (i.e. accelerating, as is the case in the measurements in above figure before the dotted line) AND the torque &tau; is at least the minimum torque derived from **minimumForceBeforeStroke**;

* `isUnpowered()`: which indicates that there is no force present, suggesting a recovery phase. This is true when the slope of a series of *flankLength* times between impulses is at or above the **minimumRecoverySlope** (i.e. decelerating, as is the case in the measurements in above figure after the dotted line), where the goodness of fit of that slope is at least **minimumStrokeQuality**, AND the torque &tau; is below the minimum torque derived from **minimumForceBeforeStroke**. When *autoAdjustDragFactor* is set to true, the torque condition is skipped as long as no drag factor has been accepted: as the torque depends on the drag factor, a configured drag factor that is too high would otherwise block the detection of the first recovery, and thus the calculation of the actual drag factor.

The choice for the logical relations between the two types of force detection is based on testing: where a sudden presence of force on a flywheel (i.e. the start of a drive) is quite easily and consistently detected, its absence has proven to be more difficult. In practice, the beginning of a drive is easily recognised as strong leg muscles exert much force onto the flywheel in a very short period of time, leading to an easily recognisable (large) torque &tau; and a sudden decrease in *currentDt*'s. The end of the drive is more difficult to assess, as the drag force of the flywheel increases with its speed, and the weaker arm muscles have taken over, making the transition to the recovery much harder to detect. In theory, in the end of the drive phase the drag force might be bigger than the force from the arms, resulting in a negative net torque on the flywheel (and thus a decelerating flywheel), while the rower is still applying force.

In the remainder of this paragraph, we describe the underlying physics of both these force detection methods.

### Basic force detection through currentDt slope

One of the key indicators is the acceleration/deceleration of the flywheel. Looking at a simple visualisation of the rowing stroke, we try to achieve the following:

<img src="img/physics/rowingcycle.png" alt="Image showing the relation between Impulses, impulse lengths and rowing cycle phases" width="700">
<span class="caption">Impulses, impulse lengths and rowing cycle phases</span>

Here we plot the *currentDt* against its sequence number. So, a high *currentDt* means a long time between impulses (so a low *angular velocity*), and a low *currentDt* means that there is a short time between impulses (so a high *angular velocity*).

Here, it is clear that the flywheel first accelerates (i.e. the time between impulses become smaller), suggesting a powered flywheel. Next it decelerates (i.e. the time between impulses become bigger), which suggests an unpowered flywheel. This pattern is typical for the rowing motion.

The simple force detection uses this approach by looking at the slope of *currentDt* over time. Given that the *Angular Displacement* between impulses is fixed, we can deduce some things simply from looking at the subsequent *time between impulses*, *currentDt*. When the *currentDt* shortens, *Angular Velocity* is increasing, and thus the flywheel is accelerating (i.e. we are in the drive phase of the rowing cycle). When times between subsequent impulses become longer, the *Angular Velocity* is decreasing and thus the flywheel is decelerating (i.e. we are in the recovery phase of the rowing cycle). As a rough but very robust approximation, a descending (negative) slope indicates a powered flywheel, an ascending (positive) slope indicates an unpowered flywheel. This approach seems to be similar to the implementation used by industry leaders like Concept2. Concept2 are generally considered the golden standard when it comes to metrics, and they state (see [this Concept2 FAQ](https://www.concept2.com/service/software/ergdata/faqs)):

> Drive time is measured by the amount of time the flywheel is accelerating. Note: It is possible that the athlete may pull on the handle and not accelerate the flywheel due to no energy being put into it and therefore no effective effort. This portion of the handle pull is not measured.

A more nuanced, but more vulnerable, approach is to compare the slope of this function with the typical slope encountered during the recovery phase of the stroke (which routinely is determined during the drag calculation). When the flywheel is unpowered, the slope will be close to the recovery slope, and otherwise it is powered. This is a more accurate, but more vulnerable, approach, as small deviations could lead to missed strokes. It is noted that practical testing has shown that this works reliably for many machines.

In OpenRowingMonitor, the settings allow for using the more robust ascending/descending approach (by setting *minimumRecoverySlope* to 0), for a more accurate approach (by setting *minimumRecoverySlope* to a static value) or even a dynamic approach (by setting *autoAdjustRecoverySlope* to true). In the dynamic approach, the threshold is the R<sup>2</sup>-weighted running average of the slopes of the accepted drag calculations, reduced by the fraction *autoAdjustRecoverySlopeMargin*.

### Advanced force detection through torque &tau;

The more advanced, but more vulnerable approach depends on the calculated torque. When looking at *currentDt* and the angular acceleration over time, we get the following picture:

<img src="img/physics/currentdtandacceleration.png" alt="Image showing the average currentDt curves of a rowing machine" width="700">
<span class="caption">Average currentDt (red) and Acceleration (blue) of a single stroke on a rowing machine</span>

In this graph, we plot *currentDt* and the angular acceleration &alpha; against the time in the stroke. The angular acceleration reflects the net torque on the flywheel, I \* &alpha; = &tau; - k \* &omega;<sup>2</sup>. As soon as the acceleration becomes negative (i.e. the torque applied by the rower falls below the drag torque), the *currentDt* begins to lengthen again (i.e. the flywheel is decelerating). As indicated earlier, this is the trigger for the basic force detection algorithm (i.e. when *minimumRecoverySlope* is set to 0): when the *currentDt* starts to lengthen, the drive-phase is considered complete.

However, from the acceleration curve it is also clear that despite the deceleration, there is still a force present: after crossing 0, the acceleration still has to drop to the deceleration caused by the drag alone (I \* &alpha; = - k \* &omega;<sup>2</sup>). This is due to the pull still continuing through the arms: the net torque is negative as a part of the drive-phase (the arm-movement) delivers weaker forces than the drag of the flywheel. Despite being weaker than the drag, the rower is still working. In this specific example, at around 0.52 sec the rower's force became weaker than the drag (the acceleration crosses 0). However, only at 0.67 seconds (thus approx. 150 ms later) the acceleration reaches the deceleration caused by the drag alone: the drag is the only torque left, and the torque &tau; applied by the rower is zero. Getting closer to this moment is a goal.

We do this by setting a minimum force on the handle, *minimumForceBeforeStroke*, which is converted into a minimum torque on the flywheel through the sprocket radius (*sprocketRadius*). A drive can only start when &tau; is at least this minimum torque, and a recovery can only start when &tau; is below it. As &tau; is the torque applied by the rower (i.e. the net torque corrected for the drag), the recovery is detected when the force on the handle drops below *minimumForceBeforeStroke*, instead of when the flywheel starts to decelerate.

#### A note about detection accuracy

OpenRowingMonitor only will get impulses at discrete points in time. As OpenRowingMonitor doesn't measure torque on the flywheel directly, it can't determine where the flywheel exactly accelerates/decelerates as there is no continuous measurement. OpenRowingMonitor can only detect a change in the times across several impulses, but it can't detect the exact time of torque change. In essence, at best we only can conclude that the torque has changed somewhere near a specific impulse, but we can't be certain about where the acceleration exactly has taken place and we can only estimate how big the force must have been.

Both conditions of `isPowered()` are evaluated over the flank, so both can be met before the drive actually starts: the slope of *currentDt* over the flank drops below the *minimumRecoverySlope* as soon as the flank contains enough of the drive, and the regression spreads the rising torque over the impulses before the catch (see [the accuracy of the handle force curve](#accuracy-of-the-handle-force-curve)). In the same way, the end of the drive is detected late. The curve fidelity tests of `engine/Rower.test.ts` measure this on the third drive of seven known drive shapes, which in truth lasts 0.733 s:

| | Clean data | Random and systematic noise |
| --- | --- | --- |
| Start of the drive | 3 to 5 impulses (24 to 46 ms) early | 6 to 7 impulses (57 to 68 ms) early |
| End of the drive | 7 to 27 ms late | 1 ms early to 27 ms late |
| Drive duration | +4.7 to +9.8 % | +8.0 to +12.8 % |
| Drive length | +4.4 to +9.4 % | +6.7 to +12.0 % |
| Recovery duration | -1.4 to -3.1 % | -2.9 to -4.1 % |
| Cycle velocity | within 0.03 % | within 0.06 % |
| Cycle power | within 0.08 % | within 0.16 % |

The metrics of the drive and the recovery thus depend on this detection, while the metrics of the whole cycle hardly do.

## Relevant linear metrics

Knowing that *Time since start*, Angular Velocity &omega;, Angular Acceleration &alpha;, flywheel Torque &tau; and dragfactor k have been determined in a robust manner by `engine/Flywheel.ts`, `engine/Rower.ts` can now transform these key rotational metrics in linear metrics. This is done in the `handleRotationImpulse()` function of `engine/Rower.ts`, where based on the flywheel state, the relevant metrics are calculated. The following metrics need to be determined:

* The estimated **flywheel power** produced by the rower (in Watts, denoted with P): the power the rower produced during the stroke;

* The estimated **Linear Velocity** of the boat (in Meters/Second, denoted with u): the speed at which the boat is expected to travel;

* The estimated **Linear Distance** of the boat (in Meters, denoted with s): the distance the boat is expected to travel;

* The estimated **Drive length** (in meters): the estimated distance travelled by the handle during the drive phase;

* The estimated **speed of the handle** (in m/s): the speed of the handle/chain/belt of the rower;

* The estimated **force on the handle** (in Newtons): the force exerted on the handle/chain/belt of the rower;

* The estimated **power on the handle** (in Watts): the power on the handle/chain/belt of the rower;

### Flywheel power

As the only source for adding energy to the rotational part of the rower is the linear part of the rower, the power calculation is the key calculation to translate between rotational and linear metrics.

We can calculate the energy added to the flywheel through [[1]](#1), formula 8.2:

$$ &Delta;E = I \* ({&Delta;&omega; \over &Delta;t}) \* &Delta;&theta; + k \* &omega;^2 \* &Delta;&theta; $$

The power then becomes [[1]](#1), formula 8.3:

$$ P = {&Delta;E \over &Delta;t} $$

Combining these formulae, makes

$$ P = I \* ({&Delta;&omega; \over &Delta;t}) \* &omega; + k \* &omega;^3 $$

This is an algorithm that is easy to implement by calculating a running sum of this function (see [[3]](#3), and more specifically [[4]](#4)). However, the presence of the many small &omega;'s makes the outcome of this calculation potentially quite volatile, even despite the robust underlying calculation for &omega;. Calculating this across the stroke might be an option, but the presence of &Delta;&omega; would make the power calculation highly dependent on both accurate stroke detection and the accurate determination of instantaneous &omega;.

An alternative approach is given in [[2]](#2) and [[3]](#3), which apply formula 9.1 of [[1]](#1) to the average angular velocity across the stroke:

$$ \overline{P} = k \* \overline{\omega}^3 $$

Where $\overline{P}$ is the average power and $\overline{\omega}$ is the average angular velocity during the stroke. Here, the average speed $\overline{\omega}$ can be determined in a robust manner (i.e. ${&Delta;&theta; \over &Delta;t}$ for the entire cycle, which makes &Delta;t sufficiently large to isolate it from measurement noise).

Please note that this is the cube of the average angular velocity, not the average of the cube. As the drag dissipates k \* &omega;<sup>3</sup> at every moment, the average power the rower delivers (in steady rowing equal to the power dissipated by the drag) is k times the time-average of &omega;<sup>3</sup> across the stroke ([[1]](#1), section 10), which is larger than k \* $\overline{\omega}$<sup>3</sup> whenever &omega; varies within the stroke.

Dave Vernooy indicates that this formula is accurate with a 5% margin [[3]](#3). Testing this on live data confirms this behavior. Academic research on the accuracy of the Concept 2 RowErg PM5's power measurements [[15]](#15) shows that:

* It seems that Concept 2 is also using this simplified formula, or something quite similar, in the PM5;

* For stable steady state rowing, the results of this approach are quite reliable;

* For unstable rowing, the power calculation is not reliable. The article seems to suggest that this is caused by omitting the element of ${I \* ({&Delta;&omega; \over &Delta;t}) \* &omega;}$, essentially assuming that &Delta;&omega; is near zero across strokes. This is problematic at moments of deliberate acceleration across strokes (like starts and sprints), where &Delta;&omega; can be very significant, and at unstable rowing, where there also can be a significant &Delta;&omega; present across strokes.

Still, we currently choose to use $\overline{P}$ = k \* $\overline{&omega;}$<sup>3</sup> for all power calculations, for several reasons:

* Despite its flaws, Concept 2's PM5 is widely regarded as the golden standard in rowing. For us, we would rather stay close to this golden standard than make a change without the guarantee of delivering more accurate and robust results than Concept 2's PM5;

* The simpler algorithm removes any dependence on instantaneous angular velocities &omega; at the flanks of the stroke from the power calculation and subsequent linear calculations. This makes the power calculation (and thus any subsequent calculations that are based on it) more robust against "unexpected" behavior of the rowing machine. There are several underlying causes for the need to remove this dependence:
  * First of all, measurement errors in *currentDt* could introduce variations in &Delta;&omega; across the cycle and thus in all dependent linear metrics;
  * Secondly, water rowers are known to experience cavitation effects at the end of the Drive Phase when used with sub-optimal technique, leading to extremely volatile results;
  * Last, the determination of &Delta;&omega; across a stroke heavily depends on a very repeatable stroke detection that minimizes &Delta;&omega; to 0 during a stable series of stroke in steady state rowing. Such a repeatable stroke detection across the many types of rowing machines in itself is difficult to achieve;

* It keeps power, linear velocity (pace) and distance consistent with each other. As the linear velocity and distance follow from formulas 9.2 and 9.3 of [[1]](#1) (see below), the average linear velocity is $\overline{u}$ = (k/c)<sup>1/3</sup> \* $\overline{\omega}$, so $\overline{P}$ = k \* $\overline{\omega}$<sup>3</sup> = c \* $\overline{u}$<sup>3</sup>. This is the relation between power and pace that Concept2 publishes [[21]](#21). The time-average of k \* &omega;<sup>3</sup> has no fixed relation with the average linear velocity, as it depends on how much &omega; varies within the stroke, and thus on the stroke rate [[1]](#1). As Concept2's reported power and pace follow this relation (see [the linear velocity](#linear-velocity)), a single calibration of the *flywheelInertia* can align both power and distance with a Concept2 PM5;

* As the *flywheelInertia* I is mostly guessed based on its effects on the Power outcome anyway (as most users aren't willing to take their rower apart for calibration purposes), a systematic error wouldn't matter much in most practical applications as it is corrected during the calibration of a monitor: the *flywheelInertia* will simply be modified to get to the correct power in the display.

* It keeps all instantaneous angular velocities out of the linear metrics, which only use the average angular velocity $\overline{\omega}$ and the angular distance &theta; (neither depends on a single measurement). By setting *autoAdjustDragFactor* to "false", the user can also remove their dependence on the drag calculation, as the configured drag factor is then used. This makes OpenRowingMonitor a viable option for rowers with noisy data or otherwise unstable/unreliable individual measurements;

* Given the stability of the measurements, it might be a realistic option for users to remove the filter in the presentation layer completely by setting *numOfPhasesForAveragingScreenData* to 2, making the monitor much more responsive to user actions.

Given these advantages, and as the practical implications for users are limited, we have chosen to use the robust implementation. It should be noted that this definition is also robust against missed strokes: a missed drive or recovery phase will lump two strokes together, but as the Average Angular Velocity $\overline{&omega;}$ will average out across these strokes, it will not be affected in practice.

### Linear Velocity

In [[1]](#1) and [[2]](#2), it is described that the speed (split) on a Concept 2 is derived from the average angular velocity of the flywheel ([[1]](#1), section 10), through the relation between power, angular velocity and linear velocity of formula 9.1 [[1]](#1):

$$ \overline{P} = k \* \overline{\omega}^3 = c \* \overline{u}^3 $$

Where c is a constant (2.8 according to [[1]](#1), set through *magicConstant*), $\overline{\omega}$ the average angular velocity and $\overline{u}$ is the average linear velocity, making this formula the essential pivot between rotational and linear velocity and distance. Again, the average angular velocity $\overline{\omega}$ can be determined per cycle in a robust manner (i.e. ${&Delta;&theta; \over &Delta;t}$ for the entire cycle, which makes &Delta;t sufficiently large to isolate it from measurement noise).

In [[1]](#1) and [[2]](#2), it is suggested that flywheel power on a Concept 2 might be determined through (formula 9.4, [[1]](#1)):

$$ \overline{P} = 4.31 \* \overline{u}^{2.75} $$

Based on a simple experiment, downloading the exported data of several rowing sessions from Concept 2's logbook, and comparing the reported velocity and flywheel power for each stroke, it can be determined that $\overline{P}$ = 2.8 \* $\overline{u}$<sup>3</sup> offers a much better fit with the data than $\overline{P}$ = 4.31 \* $\overline{u}$<sup>2.75</sup> provides. Therefore, we choose to use formula 9.1, which leads to formula 9.2 [[1]](#1) for the calculation of linear velocity u:

$$ \overline{u} = ({k \over c})^{1/3} \* \overline{\omega} $$

As both k and $\overline{\omega}$ can change from cycle to cycle, this calculation should be performed for each cycle. It should be noted that this formula is also robust against missed strokes: a missed drive or recovery phase will lump two strokes together, but the Average Angular Velocity $\overline{\omega}$ will average out across these strokes. Although missing strokes is undesired behaviour in itself, this approach will isolate linear velocity calculations from errors in the stroke detection in practice.

### Linear distance

[[1]](#1)'s formula 9.3 provides a formula for linear distance:

$$ s = ({k \over c})^{1/3} \* &theta; $$

Here, as k can slightly change from cycle to cycle, this calculation should be performed at least once per cycle. As &theta; isn't dependent on stroke state and changes constantly, it could be recalculated continuously throughout the stroke, providing the user with direct feedback of his stroke. It should be noted that this formula is also robust against missed strokes: a missed drive or recovery phase will lump two strokes together, but as the angular displacement &theta; is stroke independent, it will not be affected by it at all. Although missing strokes is undesired behaviour, this approach isolates linear distance calculations from errors in the stroke detection in practice.

### Drive length

The distance travelled by the handle can be calculated from the angular distance &theta; travelled by the sprocket during the Drive Phase. As the sprocket is attached to the flywheel, the angular distance travelled by the sprocket during the drive is identical to the angular distance &theta; travelled by the flywheel during the drive phase. Thus

$$ s_{Handle} = \text{number of rotations of the flywheel} \* \text{circumference of the sprocket} $$

As the number of rotations of the flywheel = ${\theta \over 2\pi}$ and the circumference of the sprocket = r \* 2&pi;, where r is the radius of the sprocket that is connected to the flywheel, we can translate this formula into:

$$ s_{Handle} = {\theta \over 2\pi} \* r \* 2\pi $$

Which can be simplified into:

$$ s_{Handle} = &theta; \* r $$

Where r is the radius of the sprocket in meters and &theta; the angular distance travelled by the flywheel during the drive.

### Handle Velocity

As the distance travelled by the handle is ${s_{Handle} = &theta; \* r}$, we can deduce:

$$ u_{Handle} = &omega; \* r $$

Here, &omega; can be the instantaneous or average angular velocity of the flywheel in Radians \* s<sup>-1</sup>, and r is the radius of the sprocket (in meters).

### Handle Force

From theory [[12]](#12) and practical application [[7]](#7), we know the handle force is equal to:

$$ F_{Handle} = {&tau; \over r} $$

Where r is the radius of the sprocket in meters.

#### Accuracy of the handle force curve

The curve fidelity tests of `engine/Rower.test.ts` compare the handle force curve with the exact force of seven drive shapes of `engine/utils/BasicCurves.ts` (pyramid, parabola, dromedary left, dromedary right, camel, alps, and the artificial stroke: a half parabola followed by a straight line; the eighth drive of that file, `cleanSimulatorDrive`, has the same shape as the parabola), on the `Theoretical_Model` profile (flywheel inertia 0.1001 kg \* m<sup>2</sup>, drag factor 120, 6 impulses per rotation, a *flankLength* of 12 and a sprocket radius of 1.415 cm). They record the third drive of a stroke chain, which in truth has 80 to 82 impulses in 0.733 s. CurveFidelity_01 to CurveFidelity_07 use clean data. RandomAndSystematic_CurveFidelity_01 to RandomAndSystematic_CurveFidelity_07 add random noise (uniformly distributed, &plusmn;0.25 % of *currentDt*) and systematic noise (magnet errors of &plusmn;1.25 % and &plusmn;2.5 %), while the cyclic error correction is still learning. The curves are placed in time by the start of the drive that `engine/Rower.ts` reports, which also is the placement that fits the truth best.

<img src="img/physics/handleforce_truth_vs_output.svg" alt="Six panels, one per drive shape, comparing the true handle force with the output of Rower.ts on clean data and with random and systematic noise" width="700">
<span class="caption">Handle force of the third drive for seven shapes of BasicCurves.ts: the truth, and the output of Rower.ts on clean data and with random and systematic noise</span>

| Shape | RMS error (% of the true peak), clean / noisy | Error of the peak force, clean / noisy | Dip in the force, true / clean / noisy |
| --- | --- | --- | --- |
| Pyramid | 1.6 / 1.8 | -7.3 / -7.9 % | |
| Parabola | 1.3 / 1.4 | -0.8 / -1.8 % | |
| Dromedary left | 2.6 / 2.6 | -1.5 / -1.2 % | 404 / 458 / 458 N |
| Dromedary right | 2.9 / 3.2 | -1.3 / -0.5 % | 390 / 457 / 460 N |
| Camel | 5.6 / 5.6 | -2.9 / -3.5 % | 30 / 183 / 175 N |
| Alps | 2.5 / 3.1 | -2.2 / -3.1 % | notches of 15 and 14 N / none / none |
| Artificial stroke | 1.4 / 1.6 | -2.6 / -3.4 % | |

The RMS error is taken over the impulses of the true drive. This shows:

* The force curve is a smoothed version of the true force: peaks are lower, dips are shallower, and the small notches of the alps disappear. This is the smoothing of the angular acceleration &alpha; by the regression over a flank (see [the mathematical foundations](./Mathematical_Foundations.md#measured-accuracy-against-known-curves)), as the angular velocity &omega; follows the truth within 0.03 to 0.06 % RMS;
* The curve contains 4 to 8 (clean) and 5 to 10 (noisy) impulses more than the true drive, as the drive is detected early and ends late (see [the note about detection accuracy](#a-note-about-detection-accuracy)). Outside the true drive, where the true force is 0, the curve reaches 35 to 99 N (4 to 15 % of the true peak);
* The work of the drive deviates -0.06 to +0.31 % (clean) and -0.43 to +0.25 % (noisy) from the truth: the smoothing moves force in time, but hardly changes the energy. The average force of the curve is 4.6 to 8.9 % (clean) and 5.7 to 11.5 % (noisy) lower than the truth, which almost entirely is the effect of the extra impulses: it is the average over 84 to 90 impulses of a drive with 80 or 82;
* The handle velocity follows the truth within 0.03 to 0.06 % RMS, and the handle power has the errors of the force (RMS 1.2 to 5.2 % of the true peak).

This evidence is strong for the size of the smoothing, as the truth is exact. It covers a single machine profile and *flankLength*, and synthetic shapes with sharp kinks and narrow dips, so it doesn't show the error on recorded data.

### Handle Power

From theory [[13]](#13), we know that the handle Power is

$$ P_{Handle} = &tau; \* &omega; $$

## Open Issues, Known problems and Regrettable design decisions

### Use of simplified power calculation

The power calculation is the bridge connecting the linear and rotational energy systems of an ergometer. However, from a robustness perspective, we optimised this formula. The complete formula for power throughout a stroke can be deduced from formulae 8.2 and 8.3 [[1]](#1), which lead to:

$$ P = I \* ({&Delta;&omega; \over &Delta;t}) \* &omega; + k \* &omega;^3 $$

A simplified formula is provided by [[1]](#1) (formula 9.1, applied to the average angular velocity), [[2]](#2) and [[3]](#3):

$$ \overline{P} = k \* \overline{\omega}^3 $$

OpenRowingMonitor uses the latter simplified version. As shown by academic research [[15]](#15), this is sufficiently reliable and accurate provided that &omega; doesn't vary much across subsequent strokes. When there is a significant acceleration or deceleration of the flywheel across subsequent strokes (at the start, during acceleration in sprints or due to stroke-by-stroke variation), the reported/calculated power starts to deviate from the externally applied power. Additionally, even in perfectly steady rowing, the simplified formula reports less than the average power dissipated by the drag, as the latter is proportional to the average of &omega;<sup>3</sup> across the stroke, which is larger than $\overline{\omega}$<sup>3</sup> as &omega; varies within the stroke ([[1]](#1), section 10). This deviation depends on how much &omega; varies within the stroke, which for example increases at a lower stroke rate [[1]](#1). The work, and the calories derived from it, are calculated from the torque &tau; (the sum of &tau; \* &Delta;&theta; during the drive), so they represent the energy actually delivered to the flywheel. Consequently, in steady rowing the work per unit of time is larger than the reported power, by the same deviation.

Currently, this is an accepted issue, as the simplified formula has the huge benefit of being much more robust against errors in both the *currentDt*/&omega; measurement and the stroke detection algorithm. As Concept 2 seems to have taken a shortcut in a thoroughly matured product [[15]](#15), we are not inclined to change this quickly. Especially as the robustness of both the &omega; calculation and stroke phase detection varies across types of rowing machines, it is an improvement that should be handled with extreme caution.

### Smoothing of the force curve and the length of the drive

The regression of &omega; and &alpha; over a flank smooths the force curve, and makes the drive start early and end late (see [the accuracy of the handle force curve](#accuracy-of-the-handle-force-curve) and [the note about detection accuracy](#a-note-about-detection-accuracy)). On the known drive shapes of the tests, this lengthens the drive by 4.7 to 12.8 %, shortens the recovery by 1.4 to 4.1 %, and lowers the average handle force by about the same share as the drive is lengthened, while the work of the drive and the metrics of the whole cycle are hardly affected. The dips of the force curve are reported up to 23 % of the true peak force too high.

Noise makes this worse. On clean data the drive starts 3 to 5 impulses early and lasts 4.7 to 9.8 % too long; with random and systematic noise this is 6 to 7 impulses and 8.0 to 12.8 %. The part on clean data is caused by the smoothing itself. This matches practical experience: a less noisy machine gives more accurate curves and a better stroke detection, and allows sharper thresholds. A higher *minimumForceBeforeStroke*, for example, reduces the early start on a less noisy machine, but on a noisy machine it would also cut off the real start of the drive.

A shorter *flankLength* would reduce the smoothing, but the *flankLength* is a balance between robustness against noise and responsiveness, and is bound by the systematic errors of the magnets (see [the mathematical foundations](./Mathematical_Foundations.md#measured-accuracy-against-known-curves)). A narrower Gaussian kernel for combining the estimates of the moving regressor has been tested as well, but it made the results less stable. The figures of that test weren't kept, so this evidence is qualitative.

## References

<a id="1">[1]</a> Anu Dudhia, "The Physics of ErgoMeters" <http://eodg.atm.ox.ac.uk/user/dudhia/rowing/physics/ergometer.html>

<a id="2">[2]</a> Marinus van Holst, "Behind the Ergometer Display"

<a id="3">[3]</a> Dave Vernooy, "Open Source Ergometer ErgWare" <https://dvernooy.github.io/projects/ergware/>

<a id="4">[4]</a> Dave Vernooy, ErgWare source code <https://github.com/dvernooy/ErgWare/blob/master/v0.5/main/main.ino>

<a id="5">[5]</a> Wikipedia, "Simple Linear Regression" <https://en.wikipedia.org/wiki/Simple_linear_regression>

<a id="6">[6]</a> University of Colorado, "Simple Linear Regression" <https://www.colorado.edu/amath/sites/default/files/attached-files/ch12_0.pdf>

<a id="7">[7]</a> Nomath, "Fan blade Physics and a Peek inside C2's Black Box" <https://www.c2forum.com/viewtopic.php?f=7&t=194719>

<a id="8">[8]</a> Glenn Elert, The Physics Hypertextbook, "Rotational Kinematics" <https://physics.info/rotational-kinematics/>

<a id="9">[9]</a> Wikipedia, "Linear regression" <https://en.wikipedia.org/wiki/Linear_regression>

<a id="10">[10]</a> Wikipedia, "Robust regression" <https://en.wikipedia.org/wiki/Robust_regression>

<a id="11">[11]</a> Incomplete Theil-Sen Regression <https://www.fon.hum.uva.nl/praat/manual/theil_regression.html>

<a id="12">[12]</a> Glenn Elert, The Physics Hypertextbook, "Rotational Dynamics" <https://physics.info/rotational-dynamics/>

<a id="13">[13]</a> Glenn Elert, The Physics Hypertextbook, "Rotational Energy" <https://physics.info/rotational-energy/>

<a id="14">[14]</a> Dave Vernooy, ErgWare source code V0.6 <https://github.com/dvernooy/ErgWare/blob/master/v0.6/Standard_version/source/main.c>

<a id="15">[15]</a> Gunnar Treff, Lennart Mentz, Benjamin Mayer and Kay Winkert, "Initial Evaluation of the Concept-2 Rowing Ergometer's Accuracy Using a Motorized Test Rig" <https://www.researchgate.net/publication/358107352_Initial_Evaluation_of_the_Concept-2_Rowing_Ergometer%27s_Accuracy_Using_a_Motorized_Test_Rig>

<a id="16">[16]</a> Wikipedia, "Eddy current brake" <https://en.wikipedia.org/wiki/Eddy_current_brake>

<a id="17">[17]</a> Goshen College, "Quadratic resistance" <https://people.goshen.edu/~paulmr/physix/302/gco/2.4.php>

<a id="18">[18]</a> V. A. Petrushov, "Coast Down Method in Time-Distance Variables", SAE Technical Paper 970408, 1997 <https://doi.org/10.4271/970408>

<a id="19">[19]</a> Nahmkeon Hur, Ieeki Ahn and Vladimir A. Patrushov, "Method for measuring vehicle motion resistances using short distance coast-down test based on the distance-time data", US patent 5,686,651, 1997 <https://patents.google.com/patent/US5686651A/en>

<a id="20">[20]</a> Ronald H. Brown, Susan C. Schneider and Michael G. Mulligan, "Analysis of algorithms for velocity estimation from discrete position versus time data", IEEE Transactions on Industrial Electronics, 39(1), pp. 11-19, 1992 <https://doi.org/10.1109/41.121906>

<a id="21">[21]</a> Concept2, "Pace-to-Watts Calculator" <https://www.concept2.com/training/watts-calculator>
