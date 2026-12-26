---
id: CAP-05
title: NIST CSF 2.0 assessment
slug: nist-csf-assessment
tier: capstone
order: 13
status: planned
tags: [GRC]
tools:
  - { name: NIST CSF 2.0, icon: framework, docs: "https://www.nist.gov/cyberframework" }
  - { name: NIST SP 800-53, icon: framework, docs: "https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final" }
  - { name: CMMC, icon: framework, docs: "https://dodcio.defense.gov/CMMC/" }
  - { name: Spreadsheet, icon: document }
objective: >-
  Run a complete NIST CSF 2.0 assessment of a fictional small contractor in Reston,
  Virginia, from first interview to executive summary. My own lab reports supply the
  technical evidence, so it reads like real consulting work.
whyItMatters: "This is my lead GRC project, and contractors in this area need CSF, 800-53 and CMMC skills."
hoursEstimate: 24
jobImpact: 3
hardware: None.
cost: Free. Every framework is public.
buildsOn: [LAB-02, LAB-09, LAB-15, CAP-01, CAP-02]
steps:
  - { text: "Invent the company: size, services, systems, contracts and the type of federal data it handles", done: false }
  - { text: "Write short mock interviews with its owner, IT lead and HR lead", done: false }
  - { text: "Define the scope and build an asset and data inventory", done: false }
  - { text: "Score the Current Profile for each CSF 2.0 category and cite the evidence for every score", done: false }
  - { text: "Set the Target Profile from the company's contracts and risk appetite", done: false }
  - { text: "Write the gap analysis and rank gaps by risk and effort", done: false }
  - { text: "Build the risk register with likelihood, impact, owner and response", done: false }
  - { text: "Write a POA&M with milestones, resources and dates", done: false }
  - { text: "Map the gaps to NIST 800-53 controls and CMMC practices", done: false }
  - { text: "Write a two-page executive summary with three clear decisions for the owner", done: false }
  - { text: "Check that every finding traces from evidence to gap to risk to POA&M item", done: false }
deliverables:
  - Current and Target Profiles
  - Gap analysis and risk register
  - POA&M
  - Mapping to NIST 800-53 and CMMC
  - Two-page executive summary
keepOut:
  - Real company names, or details from past employers
  - Lab evidence that shows IPs, account IDs or credentials
mappings:
  nistCsf: [GV.OC-01, GV.RM-01, GV.PO-01, ID.AM-01, ID.RA-05, PR.AA-05, DE.CM-01, RS.MA-01, RC.RP-01]
resources:
  - { label: NIST Cybersecurity Framework, url: "https://www.nist.gov/cyberframework" }
  - { label: CSF 2.0 organizational profiles, url: "https://www.nist.gov/profiles-0" }
  - { label: NIST SP 800-53 Rev. 5, url: "https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final" }
  - { label: CMMC program, url: "https://dodcio.defense.gov/CMMC/" }
diagram: |
  flowchart TD
    company["Fictional Reston<br/>contractor"] --> current["Current Profile"]
    evidence["Evidence from labs<br/>and capstones"] --> current
    current --> gap["Gap analysis"]:::key
    target["Target Profile"] --> gap
    gap --> risk["Risk register"]
    risk --> poam["POA&M"]
    gap --> map["800-53 and<br/>CMMC mapping"]
    poam --> exec["Executive summary"]
    map --> exec
updatedAt: "2026-12-25"
---
