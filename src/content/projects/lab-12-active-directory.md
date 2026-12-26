---
id: LAB-12
title: Active Directory attacks
slug: active-directory-attacks
tier: advanced
order: 23
status: planned
tags: [Offensive, SOC]
tools:
  - { name: GOAD, icon: directory, docs: "https://orange-cyberdefense.github.io/GOAD/" }
  - { name: Impacket, icon: attack, docs: "https://github.com/fortra/impacket" }
  - { name: Wazuh, icon: siem, docs: "https://documentation.wazuh.com/current/" }
objective: >-
  Attack a deliberately weak Active Directory domain with Kerberoasting and AS-REP
  roasting, and pair each attack with the Windows events that reveal it. It all happens
  in the isolated host-only lab I own.
whyItMatters: "Most companies run Active Directory, so analysts who recognize Kerberos attacks in logs stand out."
hoursEstimate: 24
jobImpact: 3
hardware: Full GOAD needs about 24 GB of RAM and 115 GB of disk. Use GOAD Light or Mini if memory is short.
cost: Free with Windows evaluation licenses, which expire.
buildsOn: [LAB-04, LAB-06]
steps:
  - { text: "Check free RAM and disk, then pick full GOAD, Light or Mini", done: false }
  - { text: "Deploy GOAD and confirm it's on a host-only network", done: false }
  - { text: "Install Sysmon and Wazuh agents on the domain controller and one server", done: false }
  - { text: "Turn on audit policies for Kerberos service ticket and authentication events", done: false }
  - { text: "Record a baseline of normal 4768 and 4769 events", done: false }
  - { text: "Kerberoast a service account and crack the ticket offline", done: false }
  - { text: "Find the attack in event 4769, looking at RC4 encryption (0x17) and unusual volume", done: false }
  - { text: "AS-REP roast an account that has pre-authentication turned off", done: false }
  - { text: "Find that attack in event 4768, looking for pre-authentication type 0", done: false }
  - { text: "Write a Wazuh rule for each attack and test it against the baseline", done: false }
  - { text: "Fix both weaknesses, for example with managed service accounts and AES, then attack again", done: false }
deliverables:
  - Attack and detection table with event IDs and key fields
  - Two Wazuh rules with Sigma versions
  - Fix guide with proof that each attack now fails
keepOut:
  - Kerberos tickets, hashes and cracked passwords
  - VM images and Windows license keys
  - BloodHound or directory exports
mappings:
  attack: [T1558.003, T1558.004, T1087.002]
  nistCsf: [DE.CM-09, DE.AE-02, PR.AA-05]
resources:
  - { label: GOAD documentation, url: "https://orange-cyberdefense.github.io/GOAD/" }
  - { label: "Microsoft: event 4769", url: "https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4769" }
  - { label: "Microsoft: event 4768", url: "https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4768" }
  - { label: "ATT&CK: Kerberoasting", url: "https://attack.mitre.org/techniques/T1558/003/" }
diagram: |
  flowchart LR
    kali["Kali<br/>Impacket"] -- Kerberoasting --> dc["GOAD domain<br/>controller"]
    kali -- "AS-REP roasting" --> dc
    dc --> e4769["Event 4769<br/>RC4 tickets"]
    dc --> e4768["Event 4768<br/>no pre-auth"]
    e4769 --> wazuh["Wazuh rules"]:::key
    e4768 --> wazuh
    wazuh --> fix["Fix and<br/>attack again"]
updatedAt: "2026-12-24"
---
