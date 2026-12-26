---
id: CAP-01
title: Detection lab
slug: detection-lab
tier: capstone
order: 8
status: planned
tags: [SOC, Network, Offensive]
tools:
  - { name: Wazuh, icon: siem, docs: "https://documentation.wazuh.com/current/" }
  - { name: Suricata, icon: ids, docs: "https://docs.suricata.io/en/latest/" }
  - { name: Wireshark, icon: packets, docs: "https://www.wireshark.org/docs/wsug_html_chunked/" }
  - { name: Atomic Red Team, icon: attack, docs: "https://www.atomicredteam.io/" }
  - { name: Sigma, icon: rules, docs: "https://sigmahq.io/docs/" }
objective: >-
  Combine the attacker lab, packet analysis, SIEM, IDS and purple team work into one
  repo that tells a complete detection story. Attacks run only in the isolated
  host-only lab I own. Cloud alerts from LAB-15 also land in the same Wazuh server.
whyItMatters: "This is my lead project for SOC roles: attack, detect, investigate and improve, all in one place."
hoursEstimate: 20
jobImpact: 3
hardware: The full LAB-01, 06, 07 and 11 setup. Plan for 24 GB of RAM or run it in parts.
cost: Free.
buildsOn: [LAB-01, LAB-03, LAB-06, LAB-07, LAB-11]
steps:
  - { text: "Plan the repo structure and write the README outline first", done: false }
  - { text: "Draw the full architecture, from attacker to alert", done: false }
  - { text: "Move the Wazuh, Suricata and Sigma rules into the repo with one consistent format", done: false }
  - { text: "Write one attack scenario with at least four linked ATT&CK techniques", done: false }
  - { text: "Run it from start to finish and collect packets, IDS alerts and SIEM alerts", done: false }
  - { text: "Investigate it as an analyst: build a timeline from the logs alone", done: false }
  - { text: "Write the incident report with scope, impact and recommendations", done: false }
  - { text: "Publish the ATT&CK coverage layer with honest gaps", done: false }
  - { text: "Add an automated check that validates the Sigma rules on every push", done: false }
  - { text: "Remove sensitive data, scan the repo for secrets and ask someone to follow the README", done: false }
deliverables:
  - README with architecture, results and how to rebuild the lab
  - Detection rules with test evidence
  - Incident report with a timeline
  - ATT&CK coverage layer
  - Automated rule validation
keepOut:
  - Agent keys, passwords and certificates
  - Raw pcaps, event logs and VM images
  - Home network details in screenshots
mappings:
  attack: [T1046, T1110, T1059.001, T1547.001, T1071.001]
  nistCsf: [DE.CM-01, DE.CM-09, DE.AE-02, DE.AE-03, RS.AN-03]
resources:
  - { label: MITRE ATT&CK, url: "https://attack.mitre.org/" }
  - { label: Sigma documentation, url: "https://sigmahq.io/docs/" }
  - { label: NIST SP 800-61 on incident response, url: "https://csrc.nist.gov/pubs/sp/800/61/r3/final" }
diagram: |
  flowchart LR
    kali["Kali and<br/>Atomic Red Team"] --> suricata["Suricata"]
    suricata --> targets["Lab targets"]
    kali --> win["Windows VM<br/>Sysmon"]
    suricata --> wazuh["Wazuh"]:::key
    win --> wazuh
    targets --> pcap["Wireshark<br/>evidence"]
    rules["Sigma and<br/>custom rules"] --> wazuh
    wazuh --> report["Incident report"]
    pcap --> report
    wazuh --> layer["ATT&CK coverage"]
updatedAt: "2026-12-24"
---
