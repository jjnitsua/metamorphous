---
title: "What Happens When You Turn On a Computer?"
description: "Follow a laptop from the press of the power button to the login screen, and see how the firmware, GRUB and the Linux kernel work together to start Debian."
date: 2026-11-17
author: Austin
category: technical
tags: [Operating Systems, Linux, UEFI, GRUB, Kernel]
series: foundations-of-operating-system-security
seriesOrder: 2
showIndex: true
draft: false
quiz:
  - question: "You put Windows Boot Manager first in the firmware’s boot order. The laptop starts Windows without showing the GRUB menu. What does that tell you about Debian?"
    options:
      - "The firmware erased Debian."
      - "Debian may still be there. The firmware started Windows Boot Manager directly."
      - "GRUB moved to the Windows partition."
    answer: 1
    explanation: "The firmware can start either boot program on the EFI System Partition. Changing the order leaves the files on the drive alone."
  - question: "Linux needs a driver to read the SSD. How can it load that driver if the driver itself is stored on the SSD?"
    options:
      - "GRUB already loaded an archive containing the driver into RAM."
      - "Linux reads the driver from the SSD before it starts the storage controller."
      - "The display manager loads the driver when you sign in."
    answer: 0
    explanation: "GRUB can use the firmware to read the archive. Once the kernel unpacks it, the driver is available in memory."
  - question: "You see the usual Debian entry in GRUB. Can you tell from the menu alone whether someone changed the kernel file?"
    options:
      - "Yes. GRUB changes the menu label whenever a file changes."
      - "Yes. Changing a file always changes its name."
      - "No. The menu entry can point to the same filename even if its contents have changed."
    answer: 2
    explanation: "The menu tells you which entry you selected. Checking the contents of the kernel file takes a separate step."
---

A couple of years ago, just as I was starting my undergraduate degree, a friend helped me set up my Windows laptop to *dual boot*. Each time I turned it on, I could choose between Windows and a Linux distribution called Debian.

Until then, I’d press the power button, see the manufacturer’s logo and, a little while later, I’d be in Windows. Now there was a menu in between. It looked something like this.

```text
           GNU GRUB

  > Debian GNU/Linux
    Advanced options for Debian GNU/Linux
    Windows Boot Manager
```

I’d never seen GRUB before. I was fascinated that I could use the arrow keys to choose between two operating systems. It’s the timing of that choice that interests me now. Neither operating system had started, yet here was a program waiting for me to press Enter.

**Who started GRUB?**

## 1. What runs when you press the power button?

Let’s follow a laptop like mine through the process of starting up, or *booting*. First, suppose we take the drive out of the laptop while it’s off and then press the power button. We’ve taken out Windows, Debian and the very program that let us choose between them. We can still get into the laptop’s setup screen and change the order in which it looks for devices to boot from.

Where’s the software that displays that screen?

The laptop has startup software stored in a flash memory chip on the motherboard. This software is called *firmware*. When you turn on the laptop, the processor starts executing startup instructions. The firmware gets the hardware ready for use, including the memory (RAM) and the controller that communicates with the drive.

Our laptop uses UEFI (Unified Extensible Firmware Interface), a standard that describes, among other things, how the firmware finds and starts the next program.

Put the drive back in and the firmware can read from it using a *device driver*, software that knows how to operate a particular piece of hardware. Where on the drive should it look for GRUB?

## 2. How are files stored on the drive?

Suppose our laptop has a single solid state drive (SSD). We can divide the space on that drive into sections called *partitions*. I’ll number the three partitions we’re interested in and leave out the others, such as the Windows recovery partition.

![Partition 1 holds both boot programs on FAT32. Partition 2 holds Debian on ext4 and partition 3 holds Windows on NTFS.](./Post2_Diagram1.png)

You might expect GRUB to be on the Debian partition and Windows Boot Manager to be on the Windows partition. On this laptop, both programs live on the same small partition, called the *EFI System Partition*. We’ll see why that’s convenient in a minute.

### What is a filesystem?

Think of the SSD as a building, the partitions as rooms and the filesystem as the arrangement of shelves and cabinets inside each room.

Two rooms could be exactly the same size and still be organized very differently. One might have books arranged alphabetically on shelves, while another might have numbered cabinets with an index telling you which drawer contains what.

A *filesystem* determines how files and directories are organized, stored and retrieved. FAT32, ext4 and NTFS are examples of filesystems.

On our laptop, the EFI System Partition uses FAT32, the Debian partition uses ext4 and the Windows partition uses NTFS.

**The partition tells us which part of the drive to look in. The filesystem tells us how to find a file there.**

## 3. How does the firmware find GRUB?

Now we can see why it’s convenient to have both boot programs on partition 1. The firmware understands FAT32. That’s enough for it to read either program, even if it knows nothing about ext4 or NTFS.

The firmware has its own *boot manager*, which decides which program to start. It follows a saved order of boot options, usually without displaying a menu.

On our laptop, it has two options.

* Start GRUB from partition 1.
* Start Windows Boot Manager from partition 1.

If Windows Boot Manager comes first, the laptop can start Windows directly, even though Debian is installed.

If GRUB comes first, we see the menu I mentioned earlier. We can now choose between Debian and Windows.

**The firmware chooses which boot program to start. GRUB lets us choose which operating system to start.**

### What happens when I press Enter?

If I select **Windows Boot Manager**, GRUB starts the same program the firmware could have started directly. That program takes care of the next stage of starting Windows.

If I select **Debian GNU/Linux**, GRUB takes on a second job. It acts as a *bootloader*, the program that loads the Linux kernel into memory and starts it. The *kernel* is the part of the operating system that manages memory, communicates with the hardware and decides which resources each program can use.

![UEFI starts GRUB on partition 1. GRUB loads the Linux kernel from partition 2 or starts Windows Boot Manager on partition 1 to boot Windows from partition 3.](./Post2_Diagram2.png)

We’ll go with Debian. I’ll admit to a slight bias here. Debian was the first Linux distribution I used, and my laptop felt so much faster running it than it did running Windows. I probably should’ve thanked my friend for the new laptop.

## 4. Which Linux kernel does GRUB load?

Suppose we installed a kernel update yesterday and kept the previous version. Both kernel files are on partition 2. We picked Debian, so which file does GRUB read?

Each entry in the GRUB menu comes with instructions. On our laptop, the first entry tells GRUB to load the newer kernel. The second entry, *Advanced options for Debian GNU/Linux*, opens another menu where we can choose the older one.

Let’s leave the first entry selected and press Enter.

### How can GRUB read a file before Linux is running?

When you open a document in a text editor on Debian, the editor asks the Linux kernel to open the file. But the kernel itself is a file on the drive. How does GRUB read it?

GRUB can read the ext4 filesystem on partition 2. It looks in the `boot` directory, finds the entry for the kernel we selected and works out which parts of the drive contain the file. It can then ask the firmware to read those parts of the drive.

For the Debian entry we selected, GRUB loads two files from the `boot` directory into memory.

* One contains the **Linux kernel**.
* The other is an archive containing **programs and drivers** for use during startup.

GRUB then passes control to the kernel. At this point, both files are in memory, but we’ve only started running the kernel.

## 5. Why did GRUB load a second file?

GRUB just read two files from our SSD. You’d think reading a third one would be easy enough.

But who’s going to read it?

GRUB could ask the firmware to read from the SSD. Now that Linux has taken over, it needs its own driver for the storage controller.

<details>
<summary>Why can’t Linux keep using the firmware’s driver?</summary>

When I first read about this, I wondered why Windows and Linux each needed a driver for my SSD. Couldn’t they both use the one the firmware already had? Wouldn’t that cut down on duplicate work and make things more efficient?

In fact, we’ve just seen GRUB do exactly that. It figured out which parts of the SSD contained the kernel and asked the firmware to read them. So what changes a few moments later?

**When does the firmware stop reading the drive for us?**

During startup, UEFI makes a set of services available to the software running on the laptop. These are called *Boot Services*. While they’re available, GRUB can use the firmware’s storage driver to read from the SSD.

At a certain point during startup, the software loading the operating system calls a function named `ExitBootServices()`. Once that call succeeds, the operating system takes control of the hardware. It can even reuse the memory that held the code for those boot services.

Some firmware services remain available. They’re called *Runtime Services*. The interface GRUB used to read the SSD isn’t one of them.

So how much of the work do the two drivers have in common? Here’s how they compare on a laptop like ours.

<table>
<thead>
<tr><th>Capability</th><th>Firmware driver</th><th>Linux driver</th></tr>
</thead>
<tbody>
<tr><td>Read and write data on the SSD</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Help load files during startup</td><td>Yes, while GRUB is running</td><td>Yes, once Linux loads the driver</td></tr>
<tr><td>Handle many requests at once</td><td>Support varies by implementation</td><td>Designed to work with Linux’s request queues</td></tr>
<tr><td>Work with Linux to suspend and resume the device</td><td>No</td><td>Yes, through Linux’s power management system</td></tr>
<tr><td>Work with Linux’s storage scheduler and memory manager</td><td>No</td><td>Yes, through the kernel’s storage system</td></tr>
<tr><td>Receive updates independently of the laptop’s firmware</td><td>Depends on how the driver is distributed</td><td>Generally yes, through a kernel update</td></tr>
</tbody>
</table>

**Would sharing a driver be more efficient?**

It might save some work for the people writing the drivers. Whether it would save you any time opening a photo is a different question.

Suppose you open a photo while your browser is saving a download and Debian is installing an update. All three programs need the same SSD. Does the photo have to wait until the download finishes?

No. Linux can send a request to read the photo between requests to save portions of the download. It can also keep several requests in progress at once. If two requests are for neighboring parts of the drive, it can sometimes combine them into a single request. Its storage driver works with the rest of the kernel to send that work to the controller and report when it’s done.

We could design a firmware interface that stayed available and supported all of this. We’d still have to decide how to divide the work between the firmware and the operating system. Counting how many drivers we’ve written tells us very little about how long you’ll wait for the photo.

There’s a practical advantage to keeping the Linux driver separate, too. If a bug in that driver makes the laptop lose track of the SSD after waking from sleep, a kernel update could fix it without requiring a firmware update from the laptop manufacturer.

</details>

If the storage driver is built into the Linux kernel, we’re all set. On our laptop, though, the driver comes as a separate file. Linux can load it into the running kernel when it needs it. A piece of code that Linux can load this way is called a *kernel module*.

Suppose the only copy of the driver is on the SSD. To read the file, Linux needs the very driver it’s trying to read.

That’s where the second file comes in. It contains a copy of the driver, and GRUB has already read the entire archive into memory.

### What is an initramfs?

The kernel unpacks the archive into a temporary filesystem in memory called the *initial RAM filesystem*, or *initramfs*. We’ve seen filesystems on an SSD. Here we have files and directories organized in RAM.

Alongside the driver, the archive contains a program called `/init`. This is the first program the kernel starts on our Debian system.

Why do we need a program as well as the driver? So far, the driver is just a file sitting in memory. On our laptop, `/init` starts a utility that asks the kernel to load that file as a module. The kernel can then use the driver to communicate with the storage controller.

**GRUB read the driver from the SSD. Linux loaded it from memory.** Now Linux can read the rest of Debian from partition 2.

## 6. How does Linux access the rest of the operating system?

If you’ve used Windows, you’re probably familiar with drive letters such as `C:` and `D:`. Two partitions on the same physical drive can appear under different drive letters.

Linux brings files and directories together under a single directory tree. Here’s a simplified example.

```text
/
├── boot
├── etc
├── home
├── usr
└── var
```

The directory at the top of this tree is called the *root directory*, written `/`. The filesystem that provides this directory is called the *root filesystem*.

### What is mounting?

Suppose we plug in a USB drive containing a file called `notes.txt`.

On Windows, the drive might appear as `E:`, and we’d open the file at `E:\notes.txt`.

On Linux, we could make the contents of the USB drive accessible through a directory called `/media/usb`. We’d then open the same file at `/media/usb/notes.txt`.

```text
/
├── boot
├── etc
├── home
├── media
│   └── usb
│       └── notes.txt
├── usr
└── var
```

Making a filesystem accessible through a directory is called *mounting* it.

The file is still on the USB drive. We’ve simply given it a place in our directory tree.

### What does this have to do with booting?

Remember the temporary filesystem the kernel unpacked in memory? Linux used it as its first root filesystem. When the kernel started `/init`, that’s where it found the program.

Now that the storage driver is running, the startup software can mount the filesystem on partition 2 and switch to using it as the root filesystem.

The kernel is still running. What’s changed is where it looks for files. A moment ago, `/` took us to the temporary filesystem in RAM. Now it takes us to the filesystem on partition 2.

## 7. What does systemd do?

With the filesystem on partition 2 in place, the startup software runs `systemd` from it. On our Debian installation, `systemd` arranges for other filesystems to be mounted and starts the services we need to use the laptop.

We’ve already seen one of the filesystems it mounts. It’s the one the firmware used to find GRUB.

### Where did the boot programs go?

Remember how we made the files on a USB drive available at `/media/usb`? Debian does the same thing with the filesystem on partition 1. The directory it uses is `/boot/efi`.

```text
/
├── boot
│   └── efi
│       └── EFI
│           ├── debian
│           └── Microsoft
├── etc
├── home
└── usr
```

Follow the path one directory at a time. In `/boot`, we’re on partition 2, where GRUB found the Linux kernel. Open `efi` and we’re on partition 1. The `debian` and `Microsoft` directories inside `EFI` contain the two boot programs we saw earlier.

You can browse both directories from Debian even if you’ve never mounted the Windows partition.

Did the firmware have to go through `/boot/efi` to find GRUB when we turned on the laptop? No. The firmware read partition 1 directly. Mounting it here gives us a way to get to those same files now that Linux is running.

### Who displays the login screen?

A *service* is a program that runs in the background. One of the services `systemd` starts on our laptop manages the network connection. Another, called the *display manager*, presents the graphical login screen.

You could leave the laptop at that screen for an hour. The kernel would still be managing memory and giving programs time on the processor, and the network service could be keeping you connected. All of this can happen before you log in.

## 8. How do we know which kernel actually ran?

We’ve made it from the power button to the login screen. Suppose we restart the laptop, open *Advanced options* in GRUB and choose the older kernel. We could see exactly the same login screen, sign in to the same account and open the same files.

This time we chose a different kernel deliberately. What if someone replaced the newer kernel file on the drive without our knowledge? Would we see anything different in the GRUB menu?

The first entry could still say **Debian GNU/Linux**. GRUB could follow exactly the same instructions and open a file with the same name in the same directory. Unless a check catches the change, we could end up running someone else’s modified kernel.

Why does it matter when we catch the change? Suppose the modified kernel hides a program that’s copying our private files. We could open System Monitor to see what’s running, but where would it get its list of programs? From the kernel we’re worried about.

GRUB has an opportunity we’ve lost by the time we log in. It can check the contents of the kernel file *before any of the code in that file runs*.

What could we give GRUB to compare the file against? We could keep a copy of the original kernel alongside it. But if someone can replace the kernel, what’s to stop them from replacing our copy too?

We’ll pick up that question in the next post, *Hashing, Encryption and Digital Signatures Explained*.
