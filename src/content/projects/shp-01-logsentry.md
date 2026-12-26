---
githubUrl: https://github.com/harshilmodi2910/logsentry
shippedAt: "2026-09-21"
id: SHP-01
title: LogSentry
slug: logsentry
tier: shipped-earlier
order: 101 # shipped before the roadmap, so it sits outside the 1 to 23 sequence
status: done
tags: [SOC]
tools:
  - { name: Python, icon: code, docs: "https://docs.python.org/3/" }
objective: A log analysis tool written in Python.
whyItMatters: "Reading logs is core SOC work, and this shows I can write my own tools for it."
hoursEstimate: 0 # 0 means not recorded
# TODO: uncomment and fill in
# hoursSpent: 10
highlights:
  - "Parses SSH auth logs and Apache/Nginx access logs"
  - "Flags SSH brute force (5+ fails from one IP in 10 min) and a success right after 3+ fails"
  - "Flags web scanning (20+ 403/404s in 5 min)"
  - "Shows off-hours SSH logins as context"
  - "Version 0.1: Python 3.9+, no dependencies, MIT license"
jobImpact: 2
steps: []
deliverables:
  - Source code on GitHub
keepOut:
  - Real log files, which can hold usernames and IP addresses
learned:
  - "auth.log lines have no year, so I guess it from the current date. That breaks at a December to January rollover and I still need to fix it."
  - "Fixed time buckets were easier than a sliding window, but an attack split across a bucket edge can slip through. Now I get why SIEMs care so much about windowing."
  - "Off-hours logins were too noisy as alerts, so I show them as context instead."
differently:
  - "Add tests (there are none yet)"
  - "Make thresholds configurable"
  - "Handle timezones for off-hours detection"
diagram: |
  flowchart LR
    logs["Log files"] --> read["Read"]
    read --> analyze["LogSentry<br/>analysis"]:::key
    analyze --> findings["Findings"]
    findings --> me["Analyst review"]
updatedAt: "2026-12-25"
---
