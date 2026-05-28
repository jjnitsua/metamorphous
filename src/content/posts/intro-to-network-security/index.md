---
title: "Network Security Basics: What Actually Happens During a Handshake"
description: "Breaking down the TCP handshake and TLS negotiation in plain English."
date: 2025-03-19
category: "technical"
tags: []
author: "austin"
series: ""
seriesOrder: null
draft: false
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