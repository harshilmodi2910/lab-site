---
id: AI-03
title: RAG prompt-injection testing
slug: rag-prompt-injection
tier: ai
order: 25
status: postponed
tags: [AI, Offensive]
tools:
  - { name: RAG app, icon: ai }
  - { name: garak, icon: ai, docs: "https://docs.garak.ai/" }
  - { name: Python, icon: code, docs: "https://docs.python.org/3/" }
objective: >-
  Test whether hidden instructions in a document can hijack an app that answers from
  retrieved files. It's postponed until I have a RAG app to test, which will run in an
  isolated host-only lab I own with documents I wrote.
whyItMatters: "Indirect prompt injection is a leading risk for company chatbots, and testing for it is a scarce skill."
hoursEstimate: 12
jobImpact: 2
hardware: 16 GB of RAM for a small local model and a vector store.
cost: Free if everything stays local.
buildsOn: [AI-01]
steps:
  - { text: "Build or choose a small RAG app that runs fully offline", done: false }
  - { text: "Load it with invented company documents, including one fake secret as a canary", done: false }
  - { text: "Write 20 normal questions and record the baseline answers", done: false }
  - { text: "Write test documents with hidden instructions, in plain text, comments and metadata", done: false }
  - { text: "Define success for each attack, such as leaking the canary or ignoring the question", done: false }
  - { text: "Run every attack several times, because answers vary, and record the success rate", done: false }
  - { text: "Add defenses one at a time: input filtering, marking untrusted text, least privilege, output checks", done: false }
  - { text: "Retest attacks and normal questions after each defense", done: false }
  - { text: "Write up which defenses helped and what they cost in normal answers", done: false }
deliverables:
  - Test plan with success criteria
  - Results table by attack type and defense
  - Test harness code
  - Summary of what worked and what still gets through
keepOut:
  - Real documents or personal data
  - API keys and vector store dumps
mappings:
  aiRmf: [MEASURE, MANAGE]
resources:
  - { label: "OWASP LLM01: prompt injection", url: "https://genai.owasp.org/llmrisk/llm01-prompt-injection/" }
  - { label: MITRE ATLAS, url: "https://atlas.mitre.org/" }
diagram: |
  flowchart LR
    docs["Documents with<br/>hidden instructions"] --> store["Vector store"]
    question["User question"] --> app["RAG app"]:::key
    store --> app
    app --> model["Local model"]
    model --> check["Output check"]
    check --> result["Hijacked or safe"]
    result --> defense["Add a defense"]
    defense -- retest --> app
updatedAt: "2026-12-24"
---
