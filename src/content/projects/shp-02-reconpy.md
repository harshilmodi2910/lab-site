---
githubUrl: https://github.com/harshilmodi2910/reconpy
shippedAt: "2026-11-29"
id: SHP-02
title: reconpy
slug: reconpy
tier: shipped-earlier
order: 102 # shipped before the roadmap, so it sits outside the 1 to 25 sequence
status: done
tags: [Network, Offensive]
tools:
  - { name: Python, icon: code, docs: "https://docs.python.org/3/" }
objective: >-
  A TCP port scanner written in Python. I only run it against the isolated host-only
  lab I own.
whyItMatters: "Writing a scanner shows I understand what tools like Nmap do at the network level."
hoursEstimate: 0 # 0 means not recorded
# TODO: uncomment and fill in
# hoursSpent: 10
highlights:
  - "Concurrent TCP scanning, with terminal or JSON output"
  - "Banner grabbing to identify services, such as SSH on 8080"
  - "OS guess from ICMP TTL, with a banner fallback"
  - "39 tests, including integration tests on a real local socket, plus GitHub Actions CI and an MIT license"
  - "Used as attack traffic for the port scan scenario in my SOC home lab"
jobImpact: 2
steps: []
deliverables:
  - Source code on GitHub
keepOut:
  - Scan results from any network I don't own
learned:
  - "A port number doesn't tell you the service. Banner grabbing showed SSH running on 8080, which a port-only scanner would label wrong."
  - "OS guessing from TTL is rough at best, so I added a banner fallback instead of trusting one signal."
  - "Writing integration tests that open a real local socket made me think about what mocked unit tests can't show."
  - "First time setting up GitHub Actions CI on my own repo."
diagram: |
  flowchart LR
    scanner["reconpy"]:::key --> connect["TCP connection<br/>attempts"]
    connect --> target["Lab target"]
    target --> state["Open or closed"]
    state --> results["Results"]
updatedAt: "2026-12-25"
---
