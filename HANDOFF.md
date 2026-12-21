# AI Buddy project handoff

**Checkpoint: 21 December 2026 (IST)**

## Current state

- Production runs in Mumbai on release `52d98b39` with database schema V30. Application source for the release is commit `810471c`; this handoff does not deploy anything.
- The live app, media worker, HTTP checks and certificate renewal were verified at cutover. Legacy browser links redirect to Mumbai, while the former host's API and uploads are closed. No shutdown or further deployment is pending in this checkpoint.
- Code, tests and implementation notes live in this repository. On the original workstation, **PROGRESS.md** adds the latest local notes and operational history. It is intentionally excluded from Git.

## Last work verified

- Repeated load tests on a disposable copy with fictional, already signed-in students. With staggered starts, 100 students completed all 200 journeys, with 95% within 1.92 seconds; 250 completed all 500, with 95% within 3.00 seconds. With simultaneous starts, 100 students completed all 200, with 95% within 2.79 seconds.
- Six light Mumbai checks returned HTTP 200. These were not a production load test. The controlled tests did not measure simultaneous sign-ins, video playback, or uploads.
- Updated the client report in editable Word and PDF on the original workstation. It prices 100 GB as an option; the production disk was not resized. The client exports are not source files.

## How to resume

1. Open the AI Buddy repository and check the current branch and working-tree changes. Read [README.md](README.md) and this handoff. On the original workstation, also read the local AGENTS.md and PROGRESS.md if present.
2. Follow the new task in the current chat. If nothing is in progress, don't infer that a server change is needed.
3. After the task, record the changed files, observed checks and any remaining work. Keep credentials, production data, and host-specific details out of the shared handoff.
