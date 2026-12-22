# Release Process

1. Update version in `package.json` to match `DocAnalyzerMERN` when releasing together.
2. Add release notes under the matching heading in `CHANGELOG.md`.
3. Run the full verification pipeline:

```bash
npx eslint src
CI=true npm test -- --watchAll=false
CI=true npm run build
```

4. Commit changes, create an annotated tag (`git tag -a vX.Y.Z -m "Release vX.Y.Z"`), and push both `main` and the tag.
