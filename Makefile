.PHONY: lint test build hygiene check-repo verify

lint:
	npx eslint src

test:
	CI=true npm test -- --watchAll=false

build:
	CI=true npm run build

hygiene:
	node scripts/checkClientHygiene.js

check-repo:
	node scripts/checkRepo.js

verify:
	node scripts/checkClientHygiene.js && npx eslint src && CI=true npm test -- --watchAll=false && CI=true npm run build
