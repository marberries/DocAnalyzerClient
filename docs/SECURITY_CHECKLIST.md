# Frontend Security Checklist

- [ ] No private API keys, tokens, or secrets in `REACT_APP_*` variables.
- [ ] No hardcoded production credentials inside `src/`.
- [ ] Dependabot pull requests reviewed before merging.
- [ ] `npx eslint src` passes with 0 errors.
- [ ] External links and downloads avoid unsafe inline execution.
