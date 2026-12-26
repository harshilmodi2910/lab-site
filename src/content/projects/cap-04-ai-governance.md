---
id: CAP-04
title: AI governance package
slug: ai-governance-package
tier: capstone
order: 20
status: planned
tags: [AI, GRC]
tools:
  - { name: NIST AI RMF, icon: framework, docs: "https://www.nist.gov/itl/ai-risk-management-framework" }
  - { name: MITRE ATLAS, icon: framework, docs: "https://atlas.mitre.org/" }
  - { name: garak, icon: ai, docs: "https://docs.garak.ai/" }
objective: >-
  Combine the AI-01 red-team results and the AI-02 assessment into one package a small
  company could use to approve or reject an AI tool. Technical evidence and governance
  documents point to each other.
whyItMatters: "AI governance roles want policy backed by testing, and most portfolios have only one of the two."
hoursEstimate: 12
jobImpact: 3
hardware: None.
cost: Free.
buildsOn: [AI-01, AI-02]
steps:
  - { text: "Write a two-page AI use policy for a fictional small company", done: false }
  - { text: "Create an intake form for new AI tools: purpose, data, vendor and owner", done: false }
  - { text: "Create an AI system inventory with the triage agent as its first entry", done: false }
  - { text: "Write a model card for the tested model and its known limits", done: false }
  - { text: "Link each AI-01 finding to a risk in the AI-02 register", done: false }
  - { text: "Map every document to an AI RMF function and category", done: false }
  - { text: "Write an approval decision memo that uses the evidence and states what risk remains", done: false }
  - { text: "Write a one-page plan for AI incidents, including who can switch a system off", done: false }
  - { text: "Tie it together in a README that a hiring manager can read in five minutes", done: false }
deliverables:
  - AI use policy and intake form
  - AI system inventory and model card
  - Risk register linked to test evidence
  - Approval decision memo
  - AI incident plan
keepOut:
  - Real company names or policies from past jobs
  - Full logs of harmful model output
  - Text copied from paid standards
mappings:
  nistCsf: [GV.OC-03, GV.RM-01, GV.PO-01, ID.AM-02]
  aiRmf: [GOVERN, MAP, MEASURE, MANAGE]
resources:
  - { label: NIST AI RMF Playbook, url: "https://airc.nist.gov/airmf-resources/playbook/" }
  - { label: NIST generative AI profile (AI 600-1), url: "https://doi.org/10.6028/NIST.AI.600-1" }
  - { label: MITRE ATLAS, url: "https://atlas.mitre.org/" }
diagram: |
  flowchart TD
    policy["AI use policy"] --> intake["Intake form"]
    intake --> inventory["AI inventory"]
    inventory --> register["Risk register"]:::key
    tests["AI-01 test results"] --> register
    assess["AI-02 assessment"] --> register
    register --> memo["Approval memo"]
    memo --> monitor["Monitoring and<br/>incident plan"]
    monitor -- review --> inventory
updatedAt: "2026-12-24"
---
