---
id: AI-02
title: AI risk assessment and threat model
slug: ai-risk-assessment
tier: ai
order: 16
status: planned
tags: [AI, GRC]
tools:
  - { name: NIST AI RMF, icon: framework, docs: "https://www.nist.gov/itl/ai-risk-management-framework" }
  - { name: MITRE ATLAS, icon: framework, docs: "https://atlas.mitre.org/" }
objective: >-
  Assess my planned AI alert triage agent (CAP-03) with the NIST AI RMF and threat-model
  it with MITRE ATLAS before I build it. The findings become the agent's design
  requirements.
whyItMatters: "GRC teams are being asked to govern AI now, and this shows I can apply the main US framework to a real system."
hoursEstimate: 12
jobImpact: 3
hardware: None.
cost: Free. All the frameworks are public.
buildsOn: [AI-01]
steps:
  - { text: "Write a one-page description of the triage agent: purpose, users, data and limits", done: false }
  - { text: "Draw its data flow and mark the trust boundaries", done: false }
  - { text: "GOVERN: name the owner, the rules for use and who can switch the agent off", done: false }
  - { text: "MAP: list who is affected and what could go wrong, including wrong or missing triage notes", done: false }
  - { text: "MEASURE: choose metrics and set the lowest acceptable score for each", done: false }
  - { text: "MANAGE: decide a response, an owner and a date for each risk", done: false }
  - { text: "Threat-model the agent with ATLAS, including prompt injection through alert text", done: false }
  - { text: "Use the AI-01 results as evidence for the model-level risks", done: false }
  - { text: "Turn the top risks into design requirements for CAP-03", done: false }
deliverables:
  - System description with a data flow diagram
  - AI RMF assessment covering all four functions
  - ATLAS threat model table with mitigations
  - AI risk register
  - Design requirements for the triage agent
keepOut:
  - Real alerts or logs used as examples
  - Working injection prompts beyond what the point needs
mappings:
  nistCsf: [GV.RM-01, GV.PO-01, ID.RA-03]
  aiRmf: [GOVERN, MAP, MEASURE, MANAGE]
resources:
  - { label: NIST AI Risk Management Framework, url: "https://www.nist.gov/itl/ai-risk-management-framework" }
  - { label: NIST AI RMF Playbook, url: "https://airc.nist.gov/airmf-resources/playbook/" }
  - { label: MITRE ATLAS, url: "https://atlas.mitre.org/" }
diagram: |
  flowchart TD
    system["Triage agent<br/>description"] --> rmf["NIST AI RMF<br/>assessment"]:::key
    system --> atlas["MITRE ATLAS<br/>threat model"]
    garak["AI-01 results"] --> rmf
    garak --> atlas
    rmf --> register["AI risk register"]
    atlas --> register
    register --> reqs["Design requirements<br/>for CAP-03"]
updatedAt: "2026-12-24"
---
