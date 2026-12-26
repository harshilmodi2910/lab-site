---
id: LAB-11
title: Purple team lab
slug: purple-team-lab
tier: advanced
order: 7
status: planned
tags: [SOC, Offensive]
tools:
  - { name: Atomic Red Team, icon: attack, docs: "https://www.atomicredteam.io/" }
  - { name: Sysmon, icon: endpoint, docs: "https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon" }
  - { name: Wazuh, icon: siem, docs: "https://documentation.wazuh.com/current/" }
  - { name: ATT&CK Navigator, icon: framework, docs: "https://mitre-attack.github.io/attack-navigator/" }
objective: >-
  Run known attack techniques on a Windows VM, check which ones Wazuh detects, and
  close the gaps I find. Everything runs in the isolated host-only lab I own, and the
  result is an ATT&CK Navigator layer of caught, partial and missed techniques.
whyItMatters: "Detection engineering roles look for this exact loop: test, measure, write a rule and test again."
hoursEstimate: 18
jobImpact: 3
hardware: The LAB-06 setup, about 16 GB of RAM in total with the Windows VM.
cost: Free.
buildsOn: [LAB-06, LAB-07]
steps:
  - { text: "Snapshot the Windows VM and confirm it has no route out of the lab", done: false }
  - { text: "Install Invoke-AtomicRedTeam and the atomics folder, then remove the temporary internet access", done: false }
  - { text: "Pick 12 techniques across at least five ATT&CK tactics", done: false }
  - { text: "Read each test before running it, including its cleanup command", done: false }
  - { text: "Run each test and note the exact time", done: false }
  - { text: "Look for the matching Sysmon event, then the matching Wazuh alert", done: false }
  - { text: "Score each technique: caught, partial (logged but no alert) or missed", done: false }
  - { text: "Write rules for at least three partial or missed techniques", done: false }
  - { text: "Run those tests again and update the scores", done: false }
  - { text: "Build before and after layers in ATT&CK Navigator", done: false }
  - { text: "Run the cleanup commands and restore the snapshot", done: false }
deliverables:
  - Test log with time, technique, evidence and score
  - Navigator layer files for before and after
  - New Wazuh rules with Sigma versions
  - Write-up of one missed technique and how I closed the gap
keepOut:
  - Wazuh credentials and agent keys
  - Memory dumps or credential files that the tests create
  - Raw event logs with real usernames
mappings:
  attack: [T1059.001, T1547.001, T1053.005, T1003.001, T1218.011, T1082]
  nistCsf: [DE.CM-09, DE.AE-02, DE.AE-03, ID.IM-02]
resources:
  - { label: Atomic Red Team, url: "https://www.atomicredteam.io/" }
  - { label: Invoke-AtomicRedTeam wiki, url: "https://github.com/redcanaryco/invoke-atomicredteam/wiki" }
  - { label: ATT&CK Navigator, url: "https://mitre-attack.github.io/attack-navigator/" }
diagram: |
  flowchart LR
    atomic["Atomic Red Team<br/>tests"] --> win["Windows VM"]
    win --> sysmon["Sysmon events"]
    sysmon --> wazuh["Wazuh<br/>detections"]:::key
    wazuh --> score["Caught, partial<br/>or missed"]
    score --> layer["Navigator layer"]
    score --> rule["New rules"]
    rule -- "test again" --> atomic
updatedAt: "2026-12-24"
---
