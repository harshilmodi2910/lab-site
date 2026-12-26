---
id: LAB-15
title: AWS cloud detection (CloudTrail into Wazuh)
slug: lab-15-cloudtrail-wazuh
tier: advanced
order: 11
status: planned
tags: [Cloud, SOC]
tools:
  - { name: AWS CloudTrail, icon: cloud, docs: "https://docs.aws.amazon.com/cloudtrail/" }
  - { name: Amazon S3, icon: storage, docs: "https://docs.aws.amazon.com/s3/" }
  - { name: AWS IAM, icon: key, docs: "https://docs.aws.amazon.com/iam/" }
  - { name: Wazuh, icon: siem, docs: "https://documentation.wazuh.com/current/" }
objective: >-
  Send CloudTrail logs from my AWS lab account into my Wazuh server, then write and test
  detections for common cloud attacks. LAB-14 audits the account. This lab detects
  attacks on it.
whyItMatters: "Cloud SOC work is mostly reading CloudTrail. This shows I can detect attacks in the cloud, not just scan for misconfigurations."
hoursEstimate: 6
jobImpact: 3
hardware: Existing Wazuh server from LAB-06.
cost: >-
  Uses the same AWS account as LAB-14. One trail of management events plus a small S3
  bucket should stay inside the free credits, but check CloudTrail pricing before
  enabling data events. Keep the budget alert from LAB-14 on.
buildsOn: [LAB-06, LAB-14]
steps:
  - { text: "Confirm the AWS budget alert from LAB-14 is still active", done: false }
  - { text: "Create an S3 bucket for CloudTrail logs, with public access blocked", done: false }
  - { text: "Create a trail for management events, delivering to that bucket", done: false }
  - { text: "Create a dedicated IAM user (or role) for Wazuh with read-only s3:GetObject and s3:ListBucket on that bucket only", done: false }
  - { text: "Store its credentials in ~/.aws/credentials on the Wazuh server, not inside ossec.conf", done: false }
  - { text: "Add the aws-s3 wodle to ossec.conf with bucket type=\"cloudtrail\", restart Wazuh, and confirm events arrive in the dashboard", done: false }
  - { text: "Simulate each attack in the lab account and record whether the default ruleset alerts: root account console login; several failed console logins; new IAM user created and an access key added; security group opened to 0.0.0.0/0; S3 bucket public access block removed; CloudTrail logging stopped (StopLogging)", done: false }
  - { text: "Write custom Wazuh rules for anything the default rules missed or rated too low", done: false }
  - { text: "Re-run the simulations and record caught vs missed in a table", done: false }
  - { text: "Clean up: delete the test IAM user, close the security group, restore the public access block, restart logging", done: false }
deliverables:
  - Architecture diagram
  - Wazuh aws-s3 config with the bucket name and account ID replaced by placeholders
  - Custom rule XML
  - Caught vs missed table, before and after custom rules
  - Screenshots of each alert
  - Short writeup of what the default rules missed and why
keepOut:
  - AWS access keys and the credentials file
  - AWS account ID
  - Real bucket names
  - Raw CloudTrail JSON (it contains account IDs and IPs)
mappings:
  attack: [T1078.004, T1110, T1136.003, T1098.001, T1562.007, T1562.008, T1530]
  nistCsf: [DE.CM, DE.AE]
resources:
  - { label: "Wazuh docs: AWS CloudTrail", url: "https://documentation.wazuh.com/current/cloud-security/amazon/services/supported-services/cloudtrail.html" }
  - { label: "Wazuh docs: AWS credentials", url: "https://documentation.wazuh.com/current/cloud-security/amazon/services/prerequisites/credentials.html" }
  - { label: "Wazuh proof of concept: monitoring AWS", url: "https://documentation.wazuh.com/current/proof-of-concept-guide/aws-infrastructure-monitoring.html" }
diagram: |
  flowchart LR
    attacker["Attacker actions<br/>in the AWS account"] --> trail["CloudTrail"]
    trail --> bucket["S3 log bucket"]
    bucket -- "read-only IAM user" --> module["Wazuh<br/>aws-s3 module"]
    module --> rules["Wazuh rules"]:::key
    rules --> alerts["Dashboard<br/>alerts"]
updatedAt: "2026-12-25"
---
