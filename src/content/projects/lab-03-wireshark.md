---
id: LAB-03
title: Wireshark traffic analysis
slug: wireshark-traffic-analysis
tier: beginner
order: 3
status: planned
tags: [SOC, Network, Forensics]
tools:
  - { name: Wireshark, icon: packets, docs: "https://www.wireshark.org/docs/wsug_html_chunked/" }
  - { name: tcpdump, icon: terminal, docs: "https://www.tcpdump.org/manpages/tcpdump.1.html" }
  - { name: Nmap, icon: scanner, docs: "https://nmap.org/book/man.html" }
objective: >-
  Capture my own scans and attacks, then find them again from the packets alone.
  I'll record every display filter that worked. All traffic is generated inside
  the isolated host-only lab I own.
whyItMatters: "SOC analysts get asked to look at a capture and say what happened, and this is direct practice."
hoursEstimate: 7
jobImpact: 2
hardware: The LAB-01 VMs, plus about 5 GB of disk for captures.
cost: Free.
buildsOn: [LAB-01]
steps:
  - { text: "Capture 10 minutes of normal lab traffic as a baseline", done: false }
  - { text: "Capture a SYN scan, a full connect scan and a version scan as three separate files", done: false }
  - { text: "Capture an FTP or Telnet login to Metasploitable 2 and read the credentials from the stream", done: false }
  - { text: "Capture a short password-guessing run against one lab account", done: false }
  - { text: "Capture an exploit that opens a reverse shell and follow its TCP stream", done: false }
  - { text: "Use Conversations and Endpoints statistics to spot the odd flows without filters", done: false }
  - { text: "Write a display filter for each activity, such as tcp.flags.syn == 1 && tcp.flags.ack == 0", done: false }
  - { text: "Test each filter on the baseline and note any false positives", done: false }
  - { text: "Write up each capture: what happened, the evidence and what I'd do next", done: false }
deliverables:
  - Filter cheat sheet with what each filter catches and misses
  - One short analysis per capture with annotated screenshots
  - Table comparing the scan types as they look in packets
keepOut:
  - Any pcap that contains home IP or MAC addresses
  - Captures taken on my real network interface
  - Screenshots that show real browsing or account names
mappings:
  attack: [T1046, T1040, T1110.001, T1059.004]
  nistCsf: [DE.CM-01, DE.AE-02]
resources:
  - { label: Wireshark user's guide, url: "https://www.wireshark.org/docs/wsug_html_chunked/" }
  - { label: Display filter reference, url: "https://www.wireshark.org/docs/dfref/" }
  - { label: Display filter syntax, url: "https://www.wireshark.org/docs/man-pages/wireshark-filter.html" }
diagram: |
  flowchart LR
    kali["Kali<br/>scans and attacks"] --> net["Host-only network"]
    net --> targets["Lab targets"]
    net --> capture["Packet capture"]
    capture --> ws["Wireshark<br/>analysis"]:::key
    ws --> filters["Display filters"]
    ws --> flows["Suspicious flows"]
    filters --> writeup["Write-up"]
    flows --> writeup
updatedAt: "2026-12-24"
---
