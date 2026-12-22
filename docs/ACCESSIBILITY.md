# Accessibility Checklist

- Ensure all form inputs and icon-only controls expose clear labels or `aria-label` attributes.
- Use native `<button type="button">` elements for interactive actions rather than clickable `<div>` containers.
- Maintain visible focus indicators and readable contrast for highlighted matches and destructive actions.
- Prefer semantic roles and accessible names in tests so accessibility regressions fail early.
