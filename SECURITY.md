# Security Policy

## Reporting a Vulnerability

Do not open public issues for active security vulnerabilities or leaked secrets.
Report issues directly to the repository maintainer with steps to reproduce.

## Frontend Notes

- Never place API keys or private credentials in `REACT_APP_*` environment variables (they are bundled into client JavaScript).
- Keep dependencies updated and review Dependabot pull requests before merging.
