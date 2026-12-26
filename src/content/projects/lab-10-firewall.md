---
id: LAB-10
title: Firewall rules
slug: firewall-rules
tier: intermediate
order: 13
status: planned
tags: [Network, GRC]
tools:
  - { name: OPNsense, icon: firewall, docs: "https://docs.opnsense.org/" }
  - { name: pfSense, icon: firewall, docs: "https://docs.netgate.com/pfsense/en/latest/" }
  - { name: VirtualBox, icon: vm, docs: "https://www.virtualbox.org/manual/" }
objective: >-
  Put a real firewall between lab segments, start from default deny, and open only what
  each system needs. Every rule gets a written reason, so the rule set could pass a review.
whyItMatters: "Firewall reviews are routine audit work, and a justified rule set is the evidence auditors ask for."
hoursEstimate: 8
jobImpact: 2
hardware: A firewall VM with 2 GB of RAM, 20 GB of disk and one adapter per segment.
cost: Free. Pick OPNsense or pfSense, not both.
buildsOn: [LAB-01, LAB-06]
steps:
  - { text: "Choose OPNsense or pfSense and write down why", done: false }
  - { text: "Plan the segments: management, attacker, targets and monitoring", done: false }
  - { text: "Install the firewall VM with one interface for each segment", done: false }
  - { text: "Change the default password and allow the admin page from management only", done: false }
  - { text: "List every flow the lab needs: source, destination, port and reason", done: false }
  - { text: "Set default deny with logging on every interface", done: false }
  - { text: "Add one allow rule per needed flow and put the reason in its description", done: false }
  - { text: "Test allowed and blocked flows from each segment and record the results", done: false }
  - { text: "Send firewall logs to Wazuh and confirm that blocks show up", done: false }
  - { text: "Review the rules as an auditor would and remove anything unused", done: false }
deliverables:
  - Segment diagram and flow matrix
  - Rule table with a reason for each rule
  - Test results for allowed and blocked traffic
  - Short rule review with what I removed
keepOut:
  - Full config backups, which contain password hashes and keys
  - Certificates and VPN keys
  - Anything about my real home firewall
mappings:
  nistCsf: [PR.IR-01, PR.PS-01, ID.AM-03, DE.CM-01]
resources:
  - { label: "OPNsense: firewall rules", url: "https://docs.opnsense.org/manual/firewall.html" }
  - { label: pfSense documentation, url: "https://docs.netgate.com/pfsense/en/latest/firewall/index.html" }
  - { label: NIST SP 800-41 on firewall policy, url: "https://csrc.nist.gov/pubs/sp/800/41/r1/final" }
diagram: |
  flowchart LR
    mgmt["Management"] --> fw["OPNsense or pfSense<br/>default deny"]:::key
    attack["Attacker segment"] --> fw
    fw -- "allowed flows" --> targets["Target segment"]
    fw --> monitor["Monitoring segment<br/>Wazuh"]
    fw -. "blocked and logged" .-x denied["Everything else"]
updatedAt: "2026-12-24"
---
