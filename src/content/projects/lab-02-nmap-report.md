---
id: LAB-02
title: Nmap scan and remediation report
slug: nmap-remediation-report
tier: beginner
order: 2
status: planned
tags: [Offensive, Network, GRC]
tools:
  - { name: Nmap, icon: scanner, docs: "https://nmap.org/book/man.html" }
  - { name: NVD, icon: document, docs: "https://nvd.nist.gov/" }
objective: >-
  Scan the LAB-01 targets, rank what I find by real risk, and write fixes a system
  owner could follow. Scans only touch the isolated host-only lab I own.
whyItMatters: "Analyst roles want people who can turn raw scan output into a ranked list of fixes."
hoursEstimate: 5
jobImpact: 2
hardware: The LAB-01 VMs. Nothing extra.
cost: Free.
buildsOn: [LAB-01]
steps:
  - { text: "Write a one-page scope: target IPs, what's allowed and when I'll scan", done: false }
  - { text: "Find live hosts on the lab subnet with nmap -sn", done: false }
  - { text: "Scan all TCP ports on each target with -p- and save every format with -oA", done: false }
  - { text: "Identify services and versions with -sV, then run the default scripts with -sC", done: false }
  - { text: "Run a UDP scan of the top 100 ports and note how much slower it is", done: false }
  - { text: "Look up known CVEs for each service version in NVD", done: false }
  - { text: "Rank each service by likelihood and impact, with one sentence of reasoning", done: false }
  - { text: "Write a specific fix for each of the top 10 findings: patch, disable, restrict or replace", done: false }
  - { text: "Fix two of them, rescan and compare the results with ndiff", done: false }
deliverables:
  - Remediation report with a ranked findings table
  - The exact scan commands and what each option does
  - Before and after comparison for the two fixed findings
keepOut:
  - Scans of any network other than the lab
  - Raw output that shows my host machine or home IPs
mappings:
  attack: [T1046, T1595.001]
  nistCsf: [ID.AM-02, ID.RA-01, ID.RA-05, ID.RA-06]
resources:
  - { label: Nmap reference guide, url: "https://nmap.org/book/man.html" }
  - { label: Ndiff manual, url: "https://nmap.org/ndiff/" }
  - { label: "NVD: CVSS severity ratings", url: "https://nvd.nist.gov/vuln-metrics/cvss" }
diagram: |
  flowchart TD
    scope["Written scope"] --> scan["Nmap scans<br/>TCP, UDP, versions"]
    scan --> results["Open services<br/>and versions"]
    results --> cve["CVE lookup in NVD"]
    cve --> rank["Risk ranking"]:::key
    rank --> report["Remediation report"]
    report --> fix["Fix two findings"]
    fix -- rescan --> scan
updatedAt: "2026-12-24"
---
