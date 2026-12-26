---
id: LAB-08
title: Phishing simulation
slug: phishing-simulation
tier: intermediate
order: 20
status: planned
tags: [SOC, Offensive, GRC]
tools:
  - { name: Gophish, icon: mail, docs: "https://docs.getgophish.com/user-guide/" }
  - { name: Mailpit, icon: mail, docs: "https://mailpit.axllent.org/docs/" }
objective: >-
  Run a full phishing awareness exercise against test inboxes I own, inside the isolated
  host-only lab I own. It never targets real people. The useful output is the defender's
  side: spotting the email, reporting it and measuring the response.
whyItMatters: "Security awareness is a GRC duty and phishing triage is daily SOC work, so this covers both."
hoursEstimate: 7
jobImpact: 2
hardware: One small Linux VM with 2 GB of RAM.
cost: Free.
buildsOn: [LAB-01]
steps:
  - { text: "Write rules of engagement: lab inboxes only, invented names, no real brands", done: false }
  - { text: "Check Gophish's last release date and open issues, since development has largely stalled, and note the risk", done: false }
  - { text: "Install a mail catcher that accepts lab mail and can't relay to the internet", done: false }
  - { text: "Install Gophish on the host-only network and change its admin password", done: false }
  - { text: "Create five test accounts with invented names", done: false }
  - { text: "Write a template for a fictional company and a landing page that explains the test and stores no passwords", done: false }
  - { text: "Run the campaign and play each user: ignore, open, click or report", done: false }
  - { text: "Review the email as an analyst: headers, sender, links and indicators", done: false }
  - { text: "Write a triage playbook and a one-page awareness summary", done: false }
deliverables:
  - Rules of engagement
  - Phishing triage playbook with a header analysis example
  - Campaign metrics from the test accounts, clearly labeled as simulated
  - One-page awareness summary for managers
keepOut:
  - Ready-to-send templates or landing pages
  - Real names, email addresses or company brands
  - The Gophish database, API key and admin password
mappings:
  attack: [T1566.002, T1204.001]
  nistCsf: [PR.AT-01, DE.AE-02, RS.MA-02]
resources:
  - { label: Gophish user guide, url: "https://docs.getgophish.com/user-guide/" }
  - { label: Gophish releases, url: "https://github.com/gophish/gophish/releases" }
  - { label: "CISA: recognize and report phishing", url: "https://www.cisa.gov/secure-our-world/recognize-and-report-phishing" }
diagram: |
  flowchart LR
    rules["Rules of<br/>engagement"] --> gophish["Gophish"]
    gophish --> mail["Lab mail catcher<br/>no internet relay"]
    mail --> inbox["Test inboxes<br/>I own"]
    inbox --> landing["Landing page<br/>stores nothing"]
    inbox --> triage["Analyst triage"]:::key
    landing --> metrics["Metrics"]
    triage --> playbook["Playbook"]
    metrics --> summary["Awareness summary"]
updatedAt: "2026-12-24"
---
