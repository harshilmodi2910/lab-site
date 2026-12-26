---
id: LAB-14
title: AWS cloud audit
slug: aws-cloud-audit
tier: advanced
order: 10
status: planned
tags: [Cloud, GRC]
tools:
  - { name: AWS, icon: cloud, docs: "https://docs.aws.amazon.com/" }
  - { name: Prowler, icon: scanner, docs: "https://docs.prowler.com/" }
  - { name: Terraform, icon: code, docs: "https://developer.hashicorp.com/terraform/docs" }
  - { name: Checkov, icon: rules, docs: "https://www.checkov.io/" }
objective: >-
  Build a small AWS environment with deliberate mistakes, audit it with Prowler, fix it
  and prove the improvement. I'll do the same in code with Terraform and Checkov, all in
  a new AWS account that I own and that holds no real data.
whyItMatters: "Cloud audit skills fit both GRC and analyst roles, and before and after evidence is easy to discuss."
hoursEstimate: 16
jobImpact: 3
hardware: None beyond a laptop with the AWS CLI, Terraform and Python.
cost: New accounts can use the credit-based Free plan, with $100 to $200 in credits lasting 6 months. Set the budget alert first.
steps:
  - { text: "Create a new AWS account and set a budget alert on day one, before anything else", done: false }
  - { text: "Turn on MFA for the root user, then stop using root", done: false }
  - { text: "Create an admin identity with short-lived credentials and a read-only audit role for Prowler", done: false }
  - { text: "Write Terraform for a small setup: one bucket, one security group, one role and a trail", done: false }
  - { text: "Add deliberate mistakes, such as SSH open to the world and an over-broad policy, with no real data", done: false }
  - { text: "Run Checkov on the Terraform and save the before results", done: false }
  - { text: "Deploy, run Prowler against a CIS benchmark and save the before results", done: false }
  - { text: "Rank the findings and write a fix plan", done: false }
  - { text: "Fix everything in Terraform and deploy again", done: false }
  - { text: "Run Checkov and Prowler again, then compare before and after", done: false }
  - { text: "Destroy the environment and check that billing drops to zero", done: false }
deliverables:
  - Terraform for the weak and the fixed versions
  - Before and after results from Prowler and Checkov
  - Audit report with ranked findings and CIS references
keepOut:
  - AWS access keys, account IDs and ARNs
  - Terraform state files and .tfvars files
  - Unedited Prowler output, which includes account details
mappings:
  attack: [T1078.004, T1530, T1580]
  nistCsf: [ID.RA-01, PR.AA-05, PR.DS-01, PR.PS-01, DE.CM-09]
resources:
  - { label: AWS Free Tier, url: "https://aws.amazon.com/free/" }
  - { label: AWS Budgets, url: "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html" }
  - { label: Prowler documentation, url: "https://docs.prowler.com/" }
  - { label: Checkov documentation, url: "https://www.checkov.io/1.Welcome/Quick%20Start.html" }
diagram: |
  flowchart TD
    budget["Budget alert"] --> tf["Terraform<br/>with mistakes"]
    tf --> checkov["Checkov<br/>code scan"]
    tf --> aws["AWS account"]
    aws --> prowler["Prowler audit"]:::key
    checkov --> plan["Ranked fix plan"]
    prowler --> plan
    plan --> fixed["Fixed Terraform"]
    fixed -- "deploy and rescan" --> aws
    prowler --> report["Before and<br/>after report"]
updatedAt: "2026-12-24"
---
