---
title: "Network Security Basics: What Actually Happens During a Handshake"
description: "Breaking down the TCP handshake and TLS negotiation in plain English."
date: 2025-03-19
category: "technical"
tags: []
author: "austin"
series: "network-security"
seriesOrder: 1
draft: false
quiz:
  - question: "In the TCP three-way handshake, what does the server send first?"
    options: ["SYN", "SYN-ACK", "ACK"]
    answer: 1
    explanation: "The client opens with SYN. The server replies with SYN-ACK (acknowledging it and sending its own SYN), and the client finishes with ACK."
  - question: "Which attack abuses the handshake by never sending the final ACK?"
    options: ["SYN flood", "Phishing", "SQL injection"]
    answer: 0
    explanation: "A SYN flood leaves the server holding many half-open connections until its resources run out."
---

This is a sample technical post about network security.

## The TCP Three-Way Handshake

When your browser connects to a website, the first thing that happens is a TCP handshake.
```
Client → Server: SYN
Server → Client: SYN-ACK
Client → Server: ACK
```

## Why It Matters

Understanding this process is fundamental to understanding how attacks like SYN floods work.
```bash
# Example: checking open connections
netstat -an | grep ESTABLISHED
```