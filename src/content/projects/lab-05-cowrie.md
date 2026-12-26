---
id: LAB-05
title: Cowrie honeypot
slug: cowrie-honeypot
tier: beginner
order: 19
status: planned
tags: [SOC, Cloud, Network]
tools:
  - { name: Cowrie, icon: honeypot, docs: "https://docs.cowrie.org/" }
  - { name: Wazuh, icon: siem, docs: "https://documentation.wazuh.com/current/" }
  - { name: Cloud VM, icon: cloud }
objective: >-
  Run an SSH and Telnet honeypot on a cheap cloud VM and study what real attackers try.
  It never touches my home network, and its logs go to Wazuh for alerting.
whyItMatters: "SOC teams value real attack data, and this gives me my own to investigate and talk about."
hoursEstimate: 8
jobImpact: 2
hardware: A cloud VM with 1 vCPU and 1 GB of RAM, and a Wazuh server it can reach over a private tunnel.
cost: Usually a few dollars a month for a small VM. Set a billing alert and delete the VM afterwards.
buildsOn: [LAB-06]
steps:
  - { text: "Check the cloud provider's terms on honeypots and set a billing alert", done: false }
  - { text: "Create a VM in its own project or account with nothing else in it", done: false }
  - { text: "Move real SSH to a high port, limit it to key login from my IP, and test it before going on", done: false }
  - { text: "Install Cowrie under its own user without root rights", done: false }
  - { text: "Redirect ports 22 and 23 to Cowrie's listening ports", done: false }
  - { text: "Block outbound traffic except what log shipping and updates need", done: false }
  - { text: "Give the VM a private tunnel to Wazuh so the SIEM is never open to the internet", done: false }
  - { text: "Send cowrie.json to Wazuh through the agent and write rules for logins, commands and downloads", done: false }
  - { text: "Collect data for two weeks, then summarize top usernames, passwords, commands and sources", done: false }
  - { text: "Destroy the VM and write the report", done: false }
deliverables:
  - Hardening and deployment guide
  - Wazuh rules for Cowrie events
  - Two-week findings report with charts and ATT&CK techniques
keepOut:
  - The VM's real IP address and SSH port while it's running
  - SSH keys, cloud credentials and tunnel keys
  - Malware samples the honeypot collects, which I should list by hash only
mappings:
  attack: [T1110.001, T1078, T1059.004, T1105]
  nistCsf: [DE.CM-01, DE.AE-02, ID.RA-03]
resources:
  - { label: Cowrie documentation, url: "https://docs.cowrie.org/" }
  - { label: "Wazuh: log data collection", url: "https://documentation.wazuh.com/current/user-manual/capabilities/log-data-collection/index.html" }
diagram: |
  flowchart LR
    net["Internet<br/>attackers"] --> fw["Cloud firewall"]
    subgraph vm["Cloud VM"]
      cowrie["Cowrie<br/>SSH and Telnet"]:::key --> agent["Wazuh agent<br/>reads the log"]
    end
    fw --> cowrie
    agent -- "private tunnel" --> wazuh["Wazuh server"]
    wazuh --> report["Findings report"]
updatedAt: "2026-12-24"
---
