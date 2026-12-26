---
id: LAB-04
title: Password cracking and policy test
slug: password-cracking
tier: beginner
order: 4
status: planned
tags: [Offensive, GRC]
tools:
  - { name: Hashcat, icon: key, docs: "https://hashcat.net/wiki/" }
  - { name: John the Ripper, icon: key, docs: "https://www.openwall.com/john/doc/" }
  - { name: Python, icon: code, docs: "https://docs.python.org/3/library/hashlib.html" }
objective: >-
  Generate my own password hashes under a weak and a strong policy, crack what I can,
  and use the results to argue for a policy based on NIST SP 800-63B. Everything runs
  offline in the isolated host-only lab I own, on hashes I made myself.
whyItMatters: "GRC roles write password policy, and I can back mine with test results instead of opinion."
hoursEstimate: 5
jobImpact: 2
hardware: The Kali VM works for small tests. A GPU on the host is faster but optional.
cost: Free.
buildsOn: [LAB-01]
steps:
  - { text: "Read the password sections of NIST SP 800-63B and list the requirements I'll test", done: false }
  - { text: "Write a script that makes two sets of invented passwords: short with complexity rules, and long passphrases", done: false }
  - { text: "Hash both sets with MD5, SHA-256 with salt, and bcrypt", done: false }
  - { text: "Benchmark the hardware with hashcat -b and record the speed for each hash type", done: false }
  - { text: "Run a wordlist attack on both sets and log the crack rate", done: false }
  - { text: "Add a rule set, then a mask attack, with the same time limit for each", done: false }
  - { text: "Chart the crack rate by policy and by hash type", done: false }
  - { text: "Write a one-page policy recommendation that cites the results and SP 800-63B", done: false }
deliverables:
  - Script that generates the test passwords and hashes
  - Results table by policy, hash type and attack
  - One-page password policy recommendation
keepOut:
  - Any real password or hash, including old ones of mine
  - Leaked password lists, which I should link to instead of copying
  - Hashcat potfiles from other work
mappings:
  attack: [T1110.002]
  nistCsf: [PR.AA-01, PR.AA-03, GV.PO-01]
resources:
  - { label: NIST SP 800-63B, url: "https://pages.nist.gov/800-63-4/sp800-63b.html" }
  - { label: Hashcat wiki, url: "https://hashcat.net/wiki/" }
  - { label: John the Ripper documentation, url: "https://www.openwall.com/john/doc/" }
diagram: |
  flowchart TD
    gen["Password generator"] --> weak["Weak policy set"]
    gen --> strong["Strong policy set"]
    weak --> hash["Hash with MD5,<br/>SHA-256, bcrypt"]
    strong --> hash
    hash --> crack["Hashcat or John<br/>wordlist, rules, masks"]:::key
    crack --> rates["Crack rates"]
    rates --> policy["Policy recommendation<br/>SP 800-63B"]
updatedAt: "2026-12-24"
---
