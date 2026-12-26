---
id: CAP-03
title: AI alert triage agent
slug: ai-alert-triage-agent
tier: capstone
order: 19
status: planned
tags: [AI, SOC]
tools:
  - { name: Python, icon: code, docs: "https://docs.python.org/3/" }
  - { name: Ollama, icon: ai, docs: "https://docs.ollama.com/" }
  - { name: Wazuh, icon: siem, docs: "https://documentation.wazuh.com/current/" }
objective: >-
  Build a Python agent that reads CAP-01 alerts and drafts triage notes for a human to
  approve. The honest part matters most: measure how often it's right, and keep it from
  doing anything on its own.
whyItMatters: "SOCs are trying out AI triage now, and measured accuracy with guardrails sets this apart from a demo."
hoursEstimate: 24
jobImpact: 3
hardware: 16 GB of RAM for a small local model. A GPU helps.
cost: Free with a local model, which also keeps alert data on my machine.
buildsOn: [CAP-01, AI-01, AI-02]
steps:
  - { text: "Export 60 CAP-01 alerts, remove identifying details and label each one by hand", done: false }
  - { text: "Set aside 20 of them as a final test set and don't look at them while building", done: false }
  - { text: "Define the output format: severity, summary, evidence, next step and confidence", done: false }
  - { text: "Write the agent so it reads alerts with read-only access and validates every response", done: false }
  - { text: "Require each claim to quote a field from the alert, and reject notes that don't", done: false }
  - { text: "Treat alert text as untrusted and test it with injected instructions", done: false }
  - { text: "Add a human approval step, with no path for the agent to close or change alerts", done: false }
  - { text: "Build a simple rule-based baseline to compare against", done: false }
  - { text: "Score both on the final test set: accuracy, missed serious alerts and made-up details", done: false }
  - { text: "Check the AI-02 design requirements one by one", done: false }
  - { text: "Write up the results, including where the agent loses to the baseline", done: false }
deliverables:
  - Agent source code with tests
  - Sanitized, labeled alert set
  - Evaluation report with the baseline comparison and failure examples
  - Guardrail list with proof that each one works
keepOut:
  - Raw alerts with hostnames, usernames or IPs
  - API keys and Wazuh credentials
  - Prompt logs that contain unsanitized data
mappings:
  nistCsf: [DE.AE-02, DE.AE-03, RS.MA-02]
  aiRmf: [MEASURE, MANAGE]
resources:
  - { label: "Wazuh: server API", url: "https://documentation.wazuh.com/current/user-manual/api/index.html" }
  - { label: Ollama documentation, url: "https://docs.ollama.com/" }
  - { label: OWASP Top 10 for LLM applications, url: "https://genai.owasp.org/llm-top-10/" }
diagram: |
  flowchart LR
    alerts["CAP-01 alerts"] --> clean["Sanitize"]
    clean --> agent["Triage agent<br/>Python"]:::key
    agent <--> model["Local model"]
    agent --> guard["Guardrails<br/>format and evidence"]
    guard --> human["Human approval"]
    human --> note["Triage note"]
    labels["Labeled test set"] --> eval["Accuracy<br/>evaluation"]
    guard --> eval
updatedAt: "2026-12-24"
---
