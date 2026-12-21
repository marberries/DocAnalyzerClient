# Testing Guide

## Commands

```bash
npx eslint src
CI=true npm test -- --watchAll=false
CI=true npm run build
```

## Testing Library Rules

- Use semantic queries (`screen.getByRole`, `getByLabelText`, `getAllByText`) instead of direct DOM node access (`document.querySelector`) to comply with `testing-library/no-node-access`.
- Mock network calls from `src/data/api.js` rather than hitting live backend or AI services.
- Keep assertions focused on visible user-facing text and state changes.
