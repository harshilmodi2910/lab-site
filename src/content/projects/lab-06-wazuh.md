---
id: LAB-06
title: Wazuh SIEM
slug: wazuh-siem
tier: intermediate
order: 5
status: in-progress
tags: [SOC]
tools:
  - { name: Wazuh, icon: siem, docs: "https://documentation.wazuh.com/current/" }
  - { name: Sysmon, icon: endpoint, docs: "https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon" }
  - { name: Sigma, icon: rules, docs: "https://sigmahq.io/docs/" }
objective: >-
  Stand up a working SIEM: a Wazuh server, agents on the lab VMs, and Sysmon on Windows.
  Then write my own detection rules, with a Sigma version of each so they aren't tied
  to one product.
whyItMatters: "SOC teams hire for this: SIEM tuning and detection rules."
hoursEstimate: 16
jobImpact: 3
hardware: A Wazuh server VM with 4 vCPUs, 8 GB of RAM and 50 GB of disk, plus a Windows VM with about 4 GB of RAM.
cost: Free. Windows evaluation images expire, so take a snapshot first.
buildsOn: [LAB-01]
steps:
  - { text: "Build an Ubuntu VM and install Wazuh with the all-in-one quickstart", done: false }
  - { text: "Change the default passwords and take a snapshot", done: false }
  - { text: "Install agents on a Linux VM and a Windows VM, and confirm both show as active", done: false }
  - { text: "Install Sysmon on Windows with a reviewed config file", done: false }
  - { text: "Add the Sysmon event channel to the agent's ossec.conf and confirm events arrive", done: false }
  - { text: "Turn on file integrity monitoring for one test folder and trigger an alert", done: false }
  - { text: "Write a custom rule for repeated failed logins followed by a success", done: false }
  - { text: "Write two rules on Sysmon data: encoded PowerShell and a new Run key", done: false }
  - { text: "Trigger each rule on purpose and save the alert as evidence", done: false }
  - { text: "Write a Sigma version of each rule and validate it with sigma-cli", done: false }
  - { text: "Tune out the three noisiest alerts and explain each decision", done: false }
deliverables:
  - Install notes and an architecture diagram
  - Custom rules in local_rules.xml, each with a comment on its purpose
  - Matching Sigma rules
  - Evidence for each rule, showing the trigger and the alert
  - Tuning log with a reason for every change
keepOut:
  - Wazuh passwords, API credentials and agent keys (client.keys)
  - The certificate bundle the installer creates
  - Exported alerts that show real hostnames or usernames
mappings:
  attack: [T1110, T1059.001, T1547.001]
  nistCsf: [DE.CM-01, DE.CM-09, DE.AE-02, DE.AE-03]
resources:
  - { label: Wazuh quickstart, url: "https://documentation.wazuh.com/current/quickstart.html" }
  - { label: "Wazuh: custom rules", url: "https://documentation.wazuh.com/current/user-manual/ruleset/rules/custom.html" }
  - { label: Sysmon, url: "https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon" }
  - { label: Sigma documentation, url: "https://sigmahq.io/docs/" }
diagram: |
  flowchart LR
    win["Windows VM"] --> sysmon["Sysmon"]
    sysmon --> wagent["Wazuh agent"]
    linux["Linux VM"] --> lagent["Wazuh agent"]
    wagent --> server["Wazuh server"]:::key
    lagent --> server
    rules["Custom rules"] --> server
    sigma["Sigma versions"] -.- rules
    server --> dash["Dashboard<br/>and alerts"]
updatedAt: "2026-12-24"
---
