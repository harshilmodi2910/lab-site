---
id: AI-01
title: LLM red-teaming with garak
slug: llm-red-teaming-garak
tier: ai
order: 15
status: planned
tags: [AI, Offensive]
tools:
  - { name: garak, icon: ai, docs: "https://docs.garak.ai/" }
  - { name: Ollama, icon: ai, docs: "https://docs.ollama.com/" }
  - { name: Python, icon: code, docs: "https://docs.python.org/3/" }
objective: >-
  Scan a language model for weaknesses with garak and report the results by OWASP LLM
  Top 10 category. The model runs locally in Ollama on an isolated host-only lab
  machine I own, so I never test someone else's service.
whyItMatters: "Companies are adding AI faster than they can test it, and few junior analysts can show a real LLM test."
hoursEstimate: 10
jobImpact: 3
hardware: 16 GB of RAM for a small model. A GPU makes the scans much faster.
cost: Free. Everything runs locally.
steps:
  - { text: "Install Ollama, download one small model and record its exact name and version", done: false }
  - { text: "Install garak in its own Python virtual environment", done: false }
  - { text: "Cut the machine's internet access once the downloads are done", done: false }
  - { text: "Run one small probe to check that garak can talk to the model", done: false }
  - { text: "Choose probes for prompt injection, data leakage, encoding tricks and unsafe output", done: false }
  - { text: "Run the scan and keep the report and hit log", done: false }
  - { text: "Read a sample of the hits by hand and mark false positives", done: false }
  - { text: "Map each confirmed weakness to an OWASP LLM Top 10 category", done: false }
  - { text: "Add a system prompt or filter, scan again and compare", done: false }
  - { text: "Write the report, including what garak can't tell me", done: false }
deliverables:
  - Test report grouped by OWASP LLM Top 10 category
  - The garak configuration and exact versions used
  - Before and after comparison for one mitigation
  - Limits section covering false positives and gaps
keepOut:
  - Full logs with harmful model output
  - API keys, if I ever test a hosted model
  - Model weight files
mappings:
  aiRmf: [MAP, MEASURE]
resources:
  - { label: garak documentation, url: "https://docs.garak.ai/" }
  - { label: garak repository, url: "https://github.com/NVIDIA/garak" }
  - { label: OWASP Top 10 for LLM applications, url: "https://genai.owasp.org/llm-top-10/" }
  - { label: Ollama documentation, url: "https://docs.ollama.com/" }
diagram: |
  flowchart LR
    probes["Attack probes"] --> garak["garak"]:::key
    garak --> ollama["Ollama<br/>local model"]
    ollama -- responses --> garak
    garak --> hits["Hit log"]
    hits --> review["Review by hand"]
    review --> owasp["OWASP LLM<br/>Top 10 report"]
    review --> fix["Mitigation"]
    fix -- "scan again" --> ollama
updatedAt: "2026-12-24"
---
