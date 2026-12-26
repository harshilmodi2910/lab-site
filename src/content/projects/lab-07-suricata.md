---
id: LAB-07
title: Suricata IDS
slug: suricata-ids
tier: intermediate
order: 6
status: planned
tags: [SOC, Network]
tools:
  - { name: Suricata, icon: ids, docs: "https://docs.suricata.io/en/latest/" }
  - { name: Wazuh, icon: siem, docs: "https://documentation.wazuh.com/current/" }
  - { name: Kali Linux, icon: attack, docs: "https://www.kali.org/docs/" }
objective: >-
  Put a network sensor between Kali and the targets, send its alerts to Wazuh, and
  measure which attacks it catches and which it misses. All attacks stay inside the
  isolated host-only lab I own.
whyItMatters: "Detection teams want analysts who know what their tools miss as well as what they catch."
hoursEstimate: 10
jobImpact: 3
hardware: One more Linux VM with 2 vCPUs, 4 GB of RAM and two network adapters.
cost: Free, using the ET Open rule set.
buildsOn: [LAB-01, LAB-06]
steps:
  - { text: "Split the lab into two host-only networks, one for Kali and one for the targets", done: false }
  - { text: "Build the sensor VM with an adapter on each network and route between them", done: false }
  - { text: "Install Suricata, set HOME_NET to the target network and choose the capture interface", done: false }
  - { text: "Load the ET Open rules with suricata-update and test the config with suricata -T", done: false }
  - { text: "Confirm that alerts and flows appear in eve.json", done: false }
  - { text: "Install a Wazuh agent on the sensor and have it read eve.json", done: false }
  - { text: "Write a list of 10 attacks and predict which ones will be caught", done: false }
  - { text: "Run each attack and record it as caught, partial or missed", done: false }
  - { text: "Write a custom rule for one missed attack and prove that it fires", done: false }
  - { text: "Explain each remaining miss, such as encryption or no matching signature", done: false }
deliverables:
  - Sensor build guide with the network layout
  - Caught versus missed table for the 10 attacks
  - At least one custom Suricata rule with test evidence
  - Wazuh dashboard screenshot showing Suricata alerts
keepOut:
  - Full pcaps and raw eve.json files
  - Agent keys and sensor credentials
mappings:
  attack: [T1046, T1110, T1190, T1071.001]
  nistCsf: [DE.CM-01, DE.AE-02, DE.AE-03]
resources:
  - { label: Suricata user guide, url: "https://docs.suricata.io/en/latest/" }
  - { label: "Suricata: EVE JSON output", url: "https://docs.suricata.io/en/latest/output/eve/eve-json-output.html" }
  - { label: "Wazuh: Suricata integration", url: "https://documentation.wazuh.com/current/proof-of-concept-guide/integrate-network-ids-suricata.html" }
diagram: |
  flowchart LR
    kali["Kali<br/>attack network"] --> sensor["Suricata sensor<br/>routes and inspects"]:::key
    sensor --> targets["Lab targets<br/>target network"]
    rules["ET Open and<br/>custom rules"] --> sensor
    sensor --> eve["eve.json"]
    eve --> wazuh["Wazuh"]
    wazuh --> table["Caught vs<br/>missed table"]
updatedAt: "2026-12-24"
---
