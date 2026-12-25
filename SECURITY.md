# Security Policy

## Scope

EasyPIVA accepts reports about:

- frontend or supply-chain vulnerabilities;
- privacy issues or incorrect disclosure of local data;
- behavior that could expose content saved in the browser;
- build or deployment configurations that introduce a concrete risk.

## How to report

Prefer the **Report a vulnerability** button in the repository Security section, which opens a private report. Alternatively, send an email to `michael@mikesoft.it` with the subject `EasyPIVA Security Report`.

Do not open public issues for vulnerabilities, exploitable proofs of concept, or issues that could expose a user's local data.

In your message include, when possible:

- a description of the problem;
- the expected impact;
- steps to reproduce it;
- the affected version, commit, or branch;
- minimal screenshots, logs, or proof of concept.

To protect users and the project, avoid public disclosure before an initial triage.

## Supported versions

Reports are evaluated with priority on the current version of the `main` branch and the latest published build derived from that branch.

## Response times

The goal is to confirm receipt within 5 business days and provide updates once the issue is reproducible and classified.

## Automated controls

The repository uses:

- GitHub CI with `npm run ci`;
- Dependabot alerts and automatic pull requests for security updates;
- Dependency Review on pull requests that change dependencies;
- CodeQL, secret scanning, and push protection on GitHub.

These controls reduce supply-chain risk but do not replace private vulnerability reports for real issues.

## Out of scope

- generic support requests unrelated to security;
- questions about tax rules without a security or privacy impact;
- issues caused by changes in third-party forks without a reproduction on the upstream code.
