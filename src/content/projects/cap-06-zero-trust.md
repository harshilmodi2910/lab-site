---
id: CAP-06
title: Zero Trust upgrade
slug: zero-trust-upgrade
tier: capstone
order: 16
status: planned
tags: [Network, Cloud, GRC]
tools:
  - { name: Cloudflare Access, icon: key, docs: "https://developers.cloudflare.com/cloudflare-one/" }
  - { name: OPNsense, icon: firewall, docs: "https://docs.opnsense.org/" }
  - { name: CISA Zero Trust Maturity Model, icon: framework, docs: "https://www.cisa.gov/zero-trust-maturity-model" }
objective: >-
  Move my lab from "trusted once you're inside" to checking identity on every request,
  with MFA and segmentation. I'll collect before and after evidence and score the
  result against CISA's Zero Trust Maturity Model.
whyItMatters: "Federal agencies and their contractors are working toward Zero Trust, so a scored example is useful in interviews."
hoursEstimate: 18
jobImpact: 3
hardware: The LAB-10 firewall setup.
cost: Free on Cloudflare's Zero Trust free plan for a single user. The domain is the only paid part.
buildsOn: [LAB-06, LAB-10, LAB-16]
steps:
  - { text: "List the systems, users and data in the lab and how each one is reached today", done: false }
  - { text: "Score the starting point on the five CISA pillars, with evidence", done: false }
  - { text: "Save before evidence, such as reaching a service with no login from inside the network", done: false }
  - { text: "Put one lab web service behind identity-aware access with an explicit allow policy", done: false }
  - { text: "Require MFA for every admin login", done: false }
  - { text: "Tighten the LAB-10 segments so systems can only reach what they need", done: false }
  - { text: "Document this site as evidence: it sits behind Cloudflare Access and only my email can open it", done: false }
  - { text: "Send access logs to Wazuh and alert on denied attempts", done: false }
  - { text: "Repeat the before tests and save the results", done: false }
  - { text: "Score the pillars again and write a roadmap for the remaining gaps", done: false }
deliverables:
  - Before and after architecture diagrams
  - Evidence for each control, including denied access attempts
  - CISA maturity scorecard, before and after
  - Roadmap with effort and priority for the remaining gaps
  - Entra ID Conditional Access and PIM evidence from LAB-16, mapped to the CISA ZTMM identity pillar
keepOut:
  - Tunnel tokens, API tokens and client secrets
  - My email address and identity provider details in screenshots
  - Private hostnames and policy IDs
mappings:
  nistCsf: [PR.AA-01, PR.AA-03, PR.AA-05, PR.IR-01, DE.CM-01]
resources:
  - { label: CISA Zero Trust Maturity Model, url: "https://www.cisa.gov/zero-trust-maturity-model" }
  - { label: NIST SP 800-207 Zero Trust Architecture, url: "https://csrc.nist.gov/pubs/sp/800/207/final" }
  - { label: Cloudflare Access policies, url: "https://developers.cloudflare.com/cloudflare-one/access-controls/policies/" }
diagram: |
  flowchart LR
    user["Me, on any network"] --> access["Identity-aware access<br/>policy and MFA"]:::key
    access --> site["This site"]
    access --> app["Lab web service"]
    app --> fw["Segment firewall"]
    fw --> data["Lab systems"]
    access --> logs["Access logs"]
    logs --> wazuh["Wazuh"]
    wazuh --> score["CISA maturity score"]
updatedAt: "2026-12-25"
---
