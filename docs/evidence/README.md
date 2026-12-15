# Evidence

This folder records which hardening checks ran and which remain blocked.

- Constraint tests: NOT RUN because `DATABASE_URL` is unset and no local environment file is present. See `constraint-tests-2026-12-15.txt`.
- Two-browser Playwright: spec ran, but the live flow was SKIPPED because the API database health endpoint was not reachable at the configured local API URL. Playwright Chromium is installed and the HTML report is in `two-browser-2026-12-15/report/index.html`.
- No live screenshots were created because the two-browser flow skipped before browser actions.
- Lighthouse, keyboard-only, 320px, and 200% zoom remain manual and are recorded only after a deployed browser run.
