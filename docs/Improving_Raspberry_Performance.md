# Improving the performance of the Raspberry Pi

Out of the box, Raspbian is configured to provide a decent experience while conserving energy. However, responding instantly to incoming measurements tends to be so deviating, that we need to do some extra work to get a system working well.

## Signs your performance is insufficient

A typical sign is that there is much noise in the data readings from the flywheel, lots of small deviations. This is typically the case when the signals are handled too late.

## Things you can do at the OS

Open Rowing Monitor does not exist in isolation, so the first step is to make sure the Operating System (OS) is cut out for the job.

### Selecting the right kernel

Normally, a Linux kernel is configured to do non-real-time work, and focusses on doing one task well for a prolonged period of time, reducing overhead. This is great for normal applications that process a lot of data. However, Open Rowing Monitor does not process much data, but does has to respond quickly to incoming signals (especially the impulses from the flywheel). The time it takes to respond to an incoming interrupt is called **latency**. For reducing noise in the readings, it is important that the latency does not vary too much.

When installing Open Rowing Monitor, please use a low latency or real time kernel. Currently, the Raspbian 64Bit Lite kernel is a Preempt kernel, which aims at low latency. So using this is a great choice for the Operating System.

### Kernel settings

Aside from selecting the right OS and kernel, there are some settings that can be set at startup that reduce the latency of the kernel.

One of these options is to turn off CPU exploit protection. This is a huge security risk as it removes security mitigations in the kernel, but it reduces latency. Given your specific network layout, this could be worth the effort. Add the following option to `/boot/cmdline.txt` (Buster or Bullseye) or `/boot/firmware/cmdline.txt` (Bookworm), if you consider it responsible in your situation (this introduces a security risk):

```zsh
mitigations=off
```

Another option is to dedicate a CPU to Open Rowing Monitor and run the CPU's in isolation. This avenue isn't explored fully, and the effects on Open Rowing Monitor are unknown, but [this text explains how it should work](https://forums.raspberrypi.com/viewtopic.php?t=228727), [this text](https://forums.raspberrypi.com/viewtopic.php?t=325091), [this text](https://superuser.com/questions/1082194/assign-an-individual-core-to-a-process), [this text](https://raspberrypi.stackexchange.com/questions/61956/can-i-have-1-processor-core-just-for-my-program) and [this text](https://www.cyberciti.biz/tips/setting-processor-affinity-certain-task-or-process.html).

### CPU Scaling

Typically, Raspbian is configured to reduce energy consumption, using the *ondemand* CPU governor. For low latency applications, this isn't sufficient. To get the most out of the CPU, we need to use the *performance* governor.

Next, we need to install cpufrequtils to allow control over the CPU governor:

```zsh
sudo apt-get install cpufrequtils
```

Now, you can set the default governor by editing `/etc/default/cpufrequtils` so that it reads:

```zsh
GOVERNOR="performance"
```

After a reboot, you can check the governor by executing:

```zsh
sudo cpufreq-info
```

If all went well, your CPU is now in "Performance" mode. Please note that a Raspberry Pi will run hot and consume a lot more energy.

### Throttling and cooling

Even with the *performance* governor, a Raspberry Pi will slow down its CPU when its power supply is too weak or when it gets too hot. This is called **throttling**, and it leaves less CPU capacity to process the incoming impulses. The limits are:

- **Under-voltage**: when the supply voltage drops below roughly 4.63 V, the CPU is throttled. A cable with wires that are too thin can cause this as well.
- **Heat**: between 80 °C and 85 °C the CPU is progressively throttled. The Raspberry Pi 3 Model A+ and B+ also have a soft limit at 60 °C, where the CPU drops from 1.4 GHz to 1.2 GHz.

You can check for both, preferably while rowing, by executing:

```zsh
vcgencmd get_throttled
vcgencmd measure_temp
```

The first command reports what is happening right now, as well as what has happened since the last boot. The second reports the current temperature. Typical values for `get_throttled` are:

| Value | Meaning |
| --- | --- |
| `0x0` | No problems detected since the last boot |
| `0x50005` | Under-voltage and throttling are happening right now |
| `0x50000` | Under-voltage and throttling have happened since the last boot, but not right now |

Other values are possible as well, for example `0x80008` when the soft temperature limit is active ([see the Raspberry Pi documentation for all flags](https://www.raspberrypi.com/documentation/computers/os.html#get_throttled)). Please note that the Raspberry Pi Zero 2 W can't detect under-voltage, so there `0x0` doesn't rule out a weak power supply.

If under-voltage is reported, use a power supply that keeps its voltage under load ([see the recommended power supplies](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#power-supply)) and a short cable with thick wires. If heat is the issue, add a heatsink or a small fan. After a reboot, you can check again.

As an example, a Raspberry Pi 3 Model B running Open Rowing Monitor reported `0x50005`, and its kernel log showed repeated under-voltage during rowing. After switching to a different power supply and a thicker cable, and leaving out a USB adapter, it reported `0x0` after a short test row. As these were changed together, we can't tell which one was the cause.

### Services you can disable safely

There are some services running that can be disabled safely.

#### triggerhappy

To disable triggerhappy, do the following:

```zsh
sudo systemctl disable triggerhappy.service
```

#### Avahi

To disable Avahi deamon, do the following:

```zsh
sudo systemctl disable avahi-daemon.service
```

#### nfs-client

To disable the nfs-client, do the following:

```zsh
sudo systemctl disable nfs-client.target
```

#### others

There are some other services that can be stopped, but where the effects on Open Rowing Monitor are untested, [which can be found here](https://wiki.linuxaudio.org/wiki/raspberrypi).

## Things you can do in OpenRowingMonitor

Setting AppPrio and gpioPrio.

One thing you can do to improve CPU performance is to reduce *flanklength*, which will reduce CPU-load. So running with unneccessary long *flanklength* isn't advised.
