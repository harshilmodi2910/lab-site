---
id: CAP-02
title: AWS cloud security
slug: aws-cloud-security
tier: capstone
order: 12
status: planned
tags: [Cloud, GRC]
tools:
  - { name: AWS, icon: cloud, docs: "https://docs.aws.amazon.com/" }
  - { name: Terraform, icon: code, docs: "https://developer.hashicorp.com/terraform/docs" }
  - { name: Checkov, icon: rules, docs: "https://www.checkov.io/" }
  - { name: Prowler, icon: scanner, docs: "https://docs.prowler.com/" }
  - { name: GitHub Actions, icon: code, docs: "https://docs.github.com/en/actions" }
objective: >-
  Turn the LAB-14 audit into a finished repo: a secure AWS baseline in Terraform, with
  automatic checks that block insecure changes. It runs in an AWS account I own.
whyItMatters: "Cloud security posts ask for infrastructure as code with guardrails, and this repo is a working example."
hoursEstimate: 16
jobImpact: 3
hardware: None.
cost: Should fit in the AWS credits if I destroy resources after each session. Keep the budget alert on.
buildsOn: [LAB-14, LAB-15]
steps:
  - { text: "Split the LAB-14 Terraform into modules for logging, identity, storage and network", done: false }
  - { text: "Keep the insecure version in a clearly labeled folder for comparison", done: false }
  - { text: "Store Terraform state remotely with encryption and locking", done: false }
  - { text: "Add a GitHub Actions check that runs terraform validate and Checkov on every pull request", done: false }
  - { text: "Connect GitHub to AWS with OIDC so no long-lived keys exist", done: false }
  - { text: "Open a pull request with a deliberate mistake and capture the failed check", done: false }
  - { text: "Add alerts for root login and public bucket changes, then test them", done: false }
  - { text: "Map each control to a CIS AWS benchmark item and a NIST CSF 2.0 outcome", done: false }
  - { text: "Write the README with before and after numbers from Prowler", done: false }
  - { text: "Destroy everything, then scan the repo history for secrets before publishing", done: false }
deliverables:
  - Terraform modules for the secure baseline
  - Pipeline that blocks insecure changes, with an example
  - Control mapping to CIS and NIST CSF 2.0
  - Before and after Prowler summary
  - CloudTrail detection results from LAB-15
keepOut:
  - Access keys, account IDs and ARNs
  - Terraform state, plan files and .tfvars files
  - Unedited scan output
mappings:
  attack: [T1078.004, T1530, T1098]
  nistCsf: [PR.AA-05, PR.DS-01, PR.PS-01, DE.CM-09, ID.RA-01]
resources:
  - { label: "Terraform: AWS provider", url: "https://registry.terraform.io/providers/hashicorp/aws/latest/docs" }
  - { label: "GitHub: OIDC with AWS", url: "https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws" }
  - { label: CIS AWS benchmarks, url: "https://www.cisecurity.org/benchmark/amazon_web_services" }
diagram: |
  flowchart LR
    pr["Pull request"] --> actions["GitHub Actions"]
    actions --> checkov["Checkov gate"]:::key
    checkov -- fails --> pr
    checkov -- passes --> deploy["Terraform apply<br/>through OIDC"]
    deploy --> aws["AWS baseline"]
    aws --> prowler["Prowler audit"]
    aws --> alerts["Alerts"]
    prowler --> mapping["CIS and CSF<br/>mapping"]
updatedAt: "2026-12-25"
---
