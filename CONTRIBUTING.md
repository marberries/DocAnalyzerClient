# Contributing

## Requirements

- Node.js `22` (see `.nvmrc`)
- npm (repo includes `.npmrc` with `legacy-peer-deps=true`)

## Local Checks

Run these before opening a pull request:

__FENCE__bash
npx eslint src
CI=true npm test -- --watchAll=false
CI=true npm run build
__FENCE__

## Testing Conventions

- Prefer Testing Library queries (`screen.getByRole`, `getByLabelText`, `getAllByText`) over direct DOM node access (`document.querySelector`) to satisfy `testing-library/no-node-access`.
- Keep pull requests small and focused.
