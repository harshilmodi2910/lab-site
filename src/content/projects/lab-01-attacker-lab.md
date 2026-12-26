---
id: LAB-01
title: Attacker lab
slug: attacker-lab
tier: beginner
order: 1
status: planned
tags: [Offensive, Network]
tools:
  - { name: VirtualBox, icon: vm, docs: "https://www.virtualbox.org/manual/" }
  - { name: Kali Linux, icon: attack, docs: "https://www.kali.org/docs/" }
  - { name: Metasploitable 2, icon: target, docs: "https://docs.rapid7.com/metasploit/metasploitable-2/" }
  - { name: OWASP Juice Shop, icon: target, docs: "https://owasp.org/www-project-juice-shop/" }
objective: >-
  Build the practice range every later lab runs on: one Kali attacker and two
  deliberately vulnerable targets on a VirtualBox host-only network. All attack
  work stays inside this isolated lab, which I own, with no route to my home LAN.
whyItMatters: "SOC and analyst interviews ask about home labs, and this one shows I can isolate risky systems properly."
hoursEstimate: 6
jobImpact: 2
hardware: About 8 GB of free RAM and 60 GB of disk for three small VMs.
cost: Free. Every image is a free download.
steps:
  - { text: "Install VirtualBox and create a host-only network with its own subnet, such as 192.168.56.0/24", done: false }
  - { text: "Import the official Kali VirtualBox image, update it over a temporary NAT adapter, then change the default password", done: false }
  - { text: "Create the Metasploitable 2 VM from its disk image with a host-only adapter and nothing else", done: false }
  - { text: "Set up a small Linux VM, install Juice Shop on it, then switch the VM to host-only", done: false }
  - { text: "Remove the NAT adapter from Kali so all three VMs are host-only", done: false }
  - { text: "Prove the isolation: from each VM, pinging the home router and a public IP must fail", done: false }
  - { text: "Confirm Kali can reach both targets, including Juice Shop in a browser on port 3000", done: false }
  - { text: "Take a clean snapshot of every VM and write down how to restore it", done: false }
  - { text: "Draw the network diagram and write the setup guide", done: false }
deliverables:
  - Setup guide with the network settings for each VM
  - Network diagram with the lab subnet
  - Isolation test results showing the failed pings to the outside
  - Notes on adding Metasploitable 3 later for Windows targets
keepOut:
  - VM images and snapshots
  - Home network addresses, router details and Wi-Fi names
  - Any password reused outside the lab
mappings:
  nistCsf: [ID.AM-01, ID.AM-03, PR.IR-01]
resources:
  - { label: "VirtualBox manual: virtual networking", url: "https://www.virtualbox.org/manual/ch06.html" }
  - { label: Kali on VirtualBox, url: "https://www.kali.org/docs/virtualization/" }
  - { label: Metasploitable 2 guide, url: "https://docs.rapid7.com/metasploit/metasploitable-2/" }
  - { label: Metasploitable 3 repository, url: "https://github.com/rapid7/metasploitable3" }
diagram: |
  flowchart LR
    host["Host machine<br/>VirtualBox"] --> switch["Host-only switch<br/>192.168.56.0/24"]:::key
    switch --> kali["Kali<br/>attacker"]
    switch --> ms2["Metasploitable 2<br/>target"]
    switch --> juice["Juice Shop<br/>target"]
    switch -. "no route" .-x lan["Home LAN"]
updatedAt: "2026-12-24"
---
