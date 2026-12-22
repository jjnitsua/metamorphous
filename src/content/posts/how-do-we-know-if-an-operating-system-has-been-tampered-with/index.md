---
title: "How Do We Know If an Operating System Has Been Tampered With?"
description: "If I replace the Linux kernel on your laptop and save a new hash beside it, how can GRUB tell whether Debian signed the kernel it’s about to start?"
date: 2026-11-21
author: Austin
category: technical
tags: [Operating Systems, Linux, GRUB, Hashing, Digital Signatures]
series: foundations-of-operating-system-security
seriesOrder: 3
showIndex: true
draft: false
quiz:
  - question: "Before lending me your laptop, you save the hash of your Linux kernel in a file on the same drive. I can modify both files. When you get your laptop back, GRUB calculates the hash of the kernel and finds that it matches the saved hash. What can you conclude?"
    options:
      - "The kernel is the same one you had before lending me the laptop."
      - "The kernel matches the saved hash, but I could have replaced both."
      - "The kernel is an authentic copy released by Debian."
    answer: 1
    explanation: "I could have modified the kernel, calculated its new hash and replaced the hash you saved. The comparison would still succeed. You need a way to establish that the expected hash is the one you originally saved."
  - question: "I sign my kernel with my own private key. Which key should GRUB use to check whether Debian signed it?"
    options:
      - "The public key I sent along with the kernel."
      - "Debian’s private key."
      - "The public key GRUB already trusts for Debian kernels."
    answer: 2
    explanation: "My public key lets GRUB check my signature. Checking against Debian’s trusted public key is what makes my signature fail."
  - question: "Debian fixed a security problem last week. Why might the kernel from last month still pass the signature check?"
    options:
      - "Debian signed that release too."
      - "The fix left the kernel’s hash unchanged."
      - "GRUB checks only the filename."
    answer: 0
    explanation: "The old signature still verifies against the old kernel. To reject that release, GRUB needs a rule about which versions are still acceptable."
---

Suppose I borrow your laptop for an hour. While I have it, I replace the Linux kernel on your drive with a copy I’ve modified. My version hides a program I’ve installed from the list of running programs. I keep the original filename and put the file back in the same directory.

When you turn on the laptop, how would you know?

You could start Linux and run a program that checks the files on the drive. There’s an awkward detail about checking the kernel this way. When your program asks to read the kernel file, it’s the running kernel that handles the request. My kernel could give your program a perfectly good copy of the original.

I’d like to do the check a little earlier.

On your laptop, a program called GRUB can load the Linux kernel into memory and start it. There’s a point at which GRUB has the entire file in memory and has yet to run a single instruction from it. What would GRUB need to know to recognize my copy?

## 1. How do we know if a file has changed?

Before you lend me the laptop, you calculate a *hash* of the kernel you trust using SHA-256 and save the result.

However large the kernel file is, the result takes up 32 bytes. Calculate the hash again on exactly the same contents and you’ll get the same 32 bytes. Change even one byte in the file and you can expect a very different result.

Now let me make my changes. The next time you turn on the laptop, GRUB could calculate the hash of the kernel it just loaded and compare it with the one you saved. If they differ, the contents have changed. GRUB could refuse to start the kernel.

That leaves me with a rather difficult job. I’d have to produce a kernel that does what I want and still has the particular hash you saved. With SHA-256, we can treat that as infeasible.

But what if I can change the value GRUB compares it with?

## 2. Who supplied the expected hash?

Where did you save those 32 bytes? Suppose you put them in a file next to the kernel and I can write to both files.

I’ll finish modifying the kernel, calculate its hash and save the result in place of yours. GRUB will calculate exactly the same hash I did.

What did the comparison establish? The kernel on the drive agrees with the value I supplied. You were hoping to find out whether it agreed with the value *you* supplied.

Checking whether the contents of a file are intact is a question of *integrity*. Establishing that the expected hash really came from a source you trust is a question of *authenticity*. Anyone can calculate a SHA-256 hash. There’s nothing in those 32 bytes that identifies who calculated it.

## 3. What encryption protects

If I can change files on your drive, wouldn’t encrypting the drive solve the problem?

If you’re worried about what I might read while I have your laptop, encrypting your private files is a very good idea. Provided I can’t get the decryption key, I can take a copy of the encrypted files away with me and still be unable to read them. That property is called *confidentiality*. Confidentiality alone tells us nothing about who approved a file.

The kernel is an interesting file in this respect. I can download a copy from Debian without ever borrowing your laptop. You’re quite happy for me to have it. You’d just like to be able to tell my version from the one Debian released.

## 4. Digital signatures and trusted public keys

Suppose you use Debian, a Linux distribution, and Debian releases a kernel update tomorrow. You’ve never seen the new file, so you can’t have saved a hash of it in advance. Could we give GRUB something today that would let it check tomorrow’s kernel?

We can give it a *public key*.

Let’s walk through a simplified example. On a Debian installation with Secure Boot enabled, several pieces of software participate in verifying the kernel. For now, we’ll leave those details aside and let GRUB perform the check itself.

Debian has a pair of mathematically related keys. It keeps the *private key* secret and makes the public key available to anyone. We’ll assume for the moment that GRUB already has the right public key for Debian.

### What does Debian send us?

Debian calculates the hash of the new kernel and uses its private key to sign that hash. The result is a *digital signature*. Debian distributes the kernel and the signature together.

GRUB reads the kernel into memory and calculates the hash for itself. It now has three things to work with.

* The hash it just calculated
* The signature that came with the kernel
* The public key it already trusts for Debian kernels

GRUB uses the public key to check whether the signature is valid for that hash. If the check succeeds, GRUB has good reason to believe that whoever holds the corresponding private key signed the hash of the kernel it’s about to start.

### What if I replace the signature too?

If I replace the kernel and leave Debian’s signature alone, GRUB will calculate a different hash. Debian’s signature won’t verify against it.

So I’ll calculate the new hash myself, just as I did before. Now I have to produce a signature for it. I can download Debian’s public key, which lets me check signatures just as easily as GRUB can. Producing the signature I need would require Debian’s private key.

There’s nothing stopping me from making my own pair of keys. I can sign my modified kernel with my private key. In fact, if you give me a minute, I can demonstrate that the signature verifies perfectly well with my public key.

Which public key will GRUB use?

If it uses Debian’s, my signature fails. If GRUB accepts whatever public key comes with the kernel, I can supply my own. The same signature now passes.

![GRUB rejects my signature on the modified kernel when it trusts Debian’s public key. When I swap in my own public key, GRUB accepts the same signed kernel. I have just vouched for myself!](./Post3_Diagram1.png)

The public key can be known to everyone. What matters is who gets to decide which public key GRUB trusts.

## 5. The limits of a valid signature

Suppose tomorrow’s update fixes a security problem in the kernel you’re running today. Debian signed both versions with the same key.

I could put today’s kernel back on your laptop a month from now, along with its original signature. Would it pass the check we just described?

It would. The old kernel is an authentic copy of a release with a known security problem. If you want to prevent a return to that version, you’ll need a rule about which releases are still acceptable.

There’s also a limit to how much of the operating system we’ve checked. I could leave the signed kernel alone and replace a program you run every day. Every byte GRUB checked would still be there.

## 6. Who checks GRUB?

Give me one more choice of file to replace and I’d pick GRUB itself. My version could skip the signature check and start whatever kernel I put on the drive.

We wanted to check the kernel before it had a chance to interfere with the check. We now have exactly the same reason to check GRUB before it runs.

If I can replace every file on the drive, what can the laptop trust before it reads the first one?
