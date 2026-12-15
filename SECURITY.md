# Security Policy

## Supported versions

Security fixes are applied to the latest `0.3.x` release and the current `master` branch.

## Reporting a vulnerability

Do not disclose security vulnerabilities in a public issue. Use GitHub's private vulnerability reporting flow:

<https://github.com/cytgit/qiuqiu-earth/security/advisories/new>

Include:

- Affected version or commit;
- Reproduction steps;
- Security impact;
- Suggested mitigation, if known;
- Whether sensitive data or credentials were exposed.

Maintainers will acknowledge the report through GitHub and coordinate a fix and disclosure when appropriate.

## Scope

The application is a local-first static PWA. Relevant security areas include supply-chain integrity, unsafe HTML injection, dependency vulnerabilities, service-worker cache poisoning, credential leakage, and untrusted external assets.

Never include passwords, tokens, private keys, or personal data in issues, pull requests, logs, screenshots, or test fixtures.
