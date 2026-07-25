# Project Working Agreement

## Test-driven development is required

All product-code changes must follow red, green, refactor:

1. Write the smallest automated test that describes the new behavior or bug.
2. Run it and confirm it fails for the expected reason.
3. Write the minimum implementation needed to pass.
4. Run `npm test` before considering the change complete.

Bug fixes require a regression test. User-interface changes also require a
browser interaction check with Playwright or the in-app browser tooling.
Do not weaken or remove tests merely to make a change pass.
