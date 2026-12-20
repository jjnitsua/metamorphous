---
title: "What Makes an Operating System Secure?"
description: "A look at how operating systems work, how they protect our data, and why we need to be able to trust the kernel."
date: 2026-11-15
author: Austin
category: technical
tags: [Operating Systems, Security, Linux, Kernel]
series: foundations-of-operating-system-security
seriesOrder: 1
showIndex: true
draft: false
quiz:
  - question: "Suppose the network monitoring program and the records application both run under the account that owns the private records. Only the file owner has permission to read them. What happens when the network monitor tries to read the records?"
    options:
      - "The kernel denies access because the network monitor didn't create the file."
      - "The kernel asks the records application for permission."
      - "The kernel allows access because the network monitor runs under the file owner's account."
    answer: 2
    explanation: "The kernel checks the permissions associated with the account running the program. It doesn't know that we intended the network monitor to have a different job."
  - question: "After a software update, all the private records on a device are intact and remain confidential. However, the application can no longer open them. Which security goal have we failed to meet?"
    options: ["Availability", "Confidentiality", "Integrity"]
    answer: 0
    explanation: "Availability means that authorized users and applications can access the data when they need it. The records being safely stored is only part of what we need."
  - question: "You use two different system monitoring tools to look for a suspicious process. Neither tool shows it. Why might you still have reason to be concerned?"
    options:
      - "A process must have a visible window for either tool to detect it."
      - "Both tools might be getting their information from the same compromised kernel."
      - "Linux only allows one monitoring tool to access process information at a time."
    answer: 1
    explanation: "Both tools could be working exactly as intended. If the kernel leaves a process out of the information it provides, both tools could produce the same incomplete list."
---

Suppose you suspect a program is copying private files from your computer. You open Task Manager on Windows or System Monitor on Linux to see what’s running. You don’t see the program, so you try a second tool. The two lists agree.

How much confidence should you have in that second opinion?

It depends on where the tools got their lists. Both may rely on the operating system for the same information. To see how both could miss a running program, we first need to understand which part of the operating system keeps track of it.

## 1. What exactly is an operating system?

We can think of a computer as having three layers.

**Applications** are the programs you use, such as a web browser, a text editor or a video player.

**The operating system (OS)** runs applications and manages the resources they share.

**Hardware** includes the processor (CPU), memory (RAM), storage drive and network adapter.

When you download a file, your browser receives data over the network and saves it to the drive. You can replace the network adapter and keep using the same browser. As long as the operating system supports the new adapter, it handles the details of communicating with the hardware.

## 2. What is a kernel?

The kernel is the central part of the operating system. It manages resources and enforces access rules.

A *process* is a running instance of a program. If you start two copies of the same text editor, each can work on a different file. You’ve installed one program, but the kernel now has two processes to manage.

- **CPU** — When does each process get to run, and for how long?
- **Memory** — Which areas of memory can each process access?
- **Devices** — How does each process send data to the drive?
- **File permissions** — Can each process read or modify the file you selected?

### Is Linux a kernel or an operating system?

Strictly speaking, [Linux is the kernel](https://www.debian.org/releases/stable/amd64/ch01s02.en.html). So what else do you get when you install Linux?

Take the network connection your browser used to download that file. The kernel communicates with the network adapter through a *device driver*, software that knows how to operate that particular hardware. Many Linux drivers run as part of the kernel.

Now think about how you joined the network. You probably picked a Wi-Fi network from a list and entered a password. A settings program displayed the list, and a background service handled the connection. Both run outside the kernel.

**The operating system includes all of these parts.** It combines the kernel and its drivers with system utilities, background services and libraries (collections of code that programs can share). Together they give you a system you can log in to, configure and use to run applications.

### What is a Linux distribution?

The people behind [Debian](https://www.debian.org/intro/about), Ubuntu and Fedora each take the Linux kernel, choose the software to go with it, configure and test the pieces together, and provide a way to install and update them. Each project’s packaged system is called a *Linux distribution*, or *distro* for short.

That’s why “I use Linux” and “I use Debian” can both describe the same computer. The first tells you which kernel it runs. The second tells you which distribution you installed.

![The Linux kernel and network adapter driver sit inside Debian alongside system tools, libraries and network services. Applications run above the operating system, with hardware below.](Post1_Diagram1.png)

## 3. How does the kernel protect your data?

Consider a small computer that runs an application to store private records. It also runs a program that checks whether the network connection is working.

The network monitoring program needs to send and receive data. It has no reason to read anyone’s private records.

On Linux, we can run the two programs under separate accounts. We can make the records application’s account the owner of the file and give only the owner permission to read and write it.

What happens if the network monitor tries to open the file anyway?

1. The program asks the kernel to open the file. This type of request is called a [system call](https://man7.org/linux/man-pages/man2/syscalls.2.html).
2. The kernel checks the program’s account and the [permissions on the file](https://man7.org/linux/man-pages/man7/path_resolution.7.html).
3. The account has no permission to read the file and no special privileges to override that restriction. The kernel denies the request.

If both programs ran under the file owner’s account, the same check would let both of them open the file. That’s why the choice of account matters.

### Why can’t the program just read the drive directly?

Ordinary applications run in *user space*. Most of the system utilities and services that come with Debian also run in user space.

The kernel runs with a [higher level of privilege](https://docs.kernel.org/process/threat-model.html). The processor allows it to perform operations that ordinary programs can’t. For example, the kernel can configure which parts of memory a program can access and restrict direct access to hardware.

This separation is useful even if there’s a security problem in the network monitor. Someone who takes control of that program still has to work within the permissions it has.

## 4. What are we trying to protect?

“Permission denied” is the answer we wanted for the network monitor. Suppose the device installs an update overnight, restarts and gives the records application that same answer.

The records could still be private and intact. We’d have failed to meet one of the [three basic goals of information security](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.199.pdf).

| Goal | What does it mean for our device? |
| --- | --- |
| Confidentiality | Only authorized people and programs can read the records. |
| Integrity | The records are protected against unauthorized changes or deletion. |
| Availability | The application can access the records when it needs them. |

The last row suggests a useful test. Save a record before installing the update. After the device restarts, have the application open that same record. A test that stops as soon as the application starts would miss the availability problem.

### Are file permissions enough?

So far, we’ve assumed that anyone trying to read the records has to ask the device’s kernel for access. What if someone removes the drive and connects it to a computer they control?

The permissions are still stored on the drive. But the person who controls the other computer can use software that ignores them. If the records are stored in plain text, they can read them.

![The original Linux kernel denies the network monitor access to the records. An attacker reads the unencrypted records on the stolen drive using another computer.](Post1_Diagram2.png)

This is an example of a *threat model*. We identify what we want to protect, who might interfere with it and what access they have. Changing one assumption about their access can change the protection we need.

To keep the records private if the drive is stolen, we can [encrypt them](https://docs.kernel.org/filesystems/fscrypt.html#offline-attacks). Someone who takes the drive can still copy the encrypted data, but they’ll need the key to read it. That leaves us with a practical question. How does a device that restarts unattended get the key without making it available to whoever takes the drive?

## 5. What if the kernel itself is compromised?

We can now return to the two lists of running programs. On Linux, the kernel provides information about running processes through a special directory called [`/proc`](https://docs.kernel.org/filesystems/proc.html). Suppose both tools use that directory.

Here’s what they might show for three processes on our device if someone modified the kernel to hide one of them.

| Process running on the device | First tool | Second tool |
| --- | --- | --- |
| Records application | Listed | Listed |
| Network monitor | Listed | Listed |
| Unauthorized program copying records | Missing | Missing |

Both tools could display every entry they received. Their agreement tells us very little about whether the kernel left anything out.

A [rootkit](https://attack.mitre.org/techniques/T1014/) is software designed to conceal malicious activity on a system. A kernel-level rootkit can do this by hiding processes from the programs that monitor them.

## 6. Who checks the kernel?

The kernel we’re asking for the list is also the one we’re relying on to keep unauthorized programs out of the records.

If someone replaces the kernel on the drive, we’d like to detect the change before the replacement runs. What software is already running at that point, and how does it decide which kernel to load?

That’s where we’ll start in the next post, *What Happens When You Turn On a Computer?*
