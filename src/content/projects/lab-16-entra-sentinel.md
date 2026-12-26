---
id: LAB-16
title: Microsoft Entra ID and Sentinel
slug: lab-16-entra-sentinel
tier: advanced
order: 15
status: planned
tags: [Cloud, SOC, GRC]
tools:
  - { name: Microsoft Entra ID, icon: key, docs: "https://learn.microsoft.com/en-us/entra/identity/" }
  - { name: Conditional Access, icon: policy, docs: "https://learn.microsoft.com/en-us/entra/identity/conditional-access/overview" }
  - { name: Privileged Identity Management, icon: admin, docs: "https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-configure" }
  - { name: Microsoft Sentinel, icon: ids, docs: "https://learn.microsoft.com/en-us/azure/sentinel/" }
  - { name: KQL, icon: code, docs: "https://learn.microsoft.com/en-us/kusto/query/" }
objective: >-
  Harden a Microsoft Entra ID tenant with MFA, Conditional Access and just-in-time admin
  access, then send its sign-in and audit logs to Microsoft Sentinel and write KQL
  detections for identity attacks.
whyItMatters: "Many government and contractor employers run Microsoft 365 and Entra ID. Everything else on the roadmap is AWS, so this covers the Microsoft side and gives CAP-06 real identity controls."
hoursEstimate: 12
jobImpact: 3
hardware: Browser only.
cost: >-
  Needs an Azure account with a payment method. Entra ID Free only gives security
  defaults. Conditional Access needs P1, and PIM needs P2, so start the Entra ID P2 free
  trial (time-limited, about 30 days). Sentinel's free trial covers the first 10 GB/day
  for 31 days. Start both trials together and finish inside that window. Turn off trial
  auto-renewal and set an Azure budget alert on day one.
buildsOn: [LAB-10]
steps:
  - { text: "Create an Azure account, set an Azure budget alert, and note the tenant ID somewhere private", done: false }
  - { text: "Create test users and groups: two normal users, one admin, one break-glass admin account excluded from Conditional Access", done: false }
  - { text: "Record the baseline with security defaults on", done: false }
  - { text: "Start the Entra ID P2 trial and turn off auto-renewal", done: false }
  - { text: "Turn off security defaults and create Conditional Access policies: require MFA for all users; block legacy authentication; require MFA plus a compliant or trusted location for admins; block sign-ins from outside the U.S. Start each in report-only mode, then turn them on", done: false }
  - { text: "Set up PIM so the admin role is eligible, not permanent, with approval and a time limit", done: false }
  - { text: "Create a Log Analytics workspace, enable Microsoft Sentinel (starts the 31-day trial), and connect the Entra ID data connector for sign-in and audit logs", done: false }
  - { text: "Write KQL analytics rules for: repeated failed sign-ins for one user; successful sign-in after several failures; new user added to a privileged role; Conditional Access policy changed or deleted; MFA method removed from a user", done: false }
  - { text: "Trigger each one with the test accounts and record caught vs missed", done: false }
  - { text: "Export the Conditional Access policies and KQL rules as text for the repo", done: false }
  - { text: "Before the trials end, record screenshots, then delete the Sentinel workspace and downgrade or cancel to avoid charges", done: false }
deliverables:
  - Diagram of the tenant, policies and log flow
  - "Conditional Access policy table: name, assignments, conditions, controls, and why"
  - PIM settings summary
  - KQL rules as .kql files
  - Caught vs missed table
  - Screenshots of the sign-in logs, a blocked sign-in, a PIM activation, and Sentinel incidents
  - Short writeup linking the controls to CISA Zero Trust Maturity Model identity pillar (feeds CAP-06)
keepOut:
  - Tenant ID, subscription ID and domain names
  - Real user emails and passwords
  - Break-glass account details
  - Raw sign-in log exports (they contain IPs and locations)
mappings:
  attack: [T1078.004, T1110, T1098.003, T1556.006, T1562.001]
  nistCsf: [PR.AA, DE.CM, DE.AE]
resources:
  - { label: Microsoft Entra licensing, url: "https://learn.microsoft.com/en-us/entra/fundamentals/licensing" }
  - { label: Microsoft Sentinel billing and free trial, url: "https://learn.microsoft.com/azure/sentinel/billing" }
diagram: |
  flowchart LR
    users["Users sign in"] --> tenant["Entra ID tenant"]
    tenant --> ca["Conditional<br/>Access"]:::key
    tenant --> pim["PIM"]
    ca --> decision["Allow, block or<br/>require MFA"]
    pim --> decision
    tenant -- "sign-in and audit logs" --> workspace["Log Analytics<br/>workspace"]
    workspace --> kql["Sentinel KQL<br/>analytics rules"]
    kql --> incidents["Incidents"]
updatedAt: "2026-12-25"
---
