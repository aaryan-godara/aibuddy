# AI Buddy project handoff

**Checkpoint: 24 December 2026 (IST)**

## Current state

- Production runs at [lms.myaibuddy.in](https://lms.myaibuddy.in/) on Mumbai release `6f1f51fa` with database schema V33. The preceding release `f44f4041` was rehearsed as an application-only rollback against V33 in private staging.
- The live app, media worker, HTTPS checks, favicon, and monitoring were verified at cutover. Legacy browser links redirect to the hostname; private media still requires signed URLs. The former production host remains fenced against writes.
- Code, tests and implementation notes live in this repository. On the original workstation, **PROGRESS.md** adds the latest local notes and operational history. It is intentionally excluded from Git.

## Last work verified

- Admins can classify courses as School (Basic, Intermediate or Advanced) or College (no level). Existing courses remain in the unfiltered catalog until assigned. Private staging verified classification writes, reclassification, and published catalog filters. Production verified the public filters, exact frontend assets, migration, monitoring, and an isolated pre-release backup restore. No production fixtures were created. [V33 evidence](docs/build/COURSE_CLASSIFICATION_V33.md).
- Pending teachers and invited administrators can receive a manual activation reminder using their existing invitation. The reminder contains no token or temporary password, and expired invitations must be resent. Production serves the updated confirmation copy with no local-inbox instruction. Private staging verified both reminder emails, backup restore, and application rollback; no production reminder was sent for verification.
- Published course curriculum PDFs can be downloaded without signing in; lessons and private learning material remain protected. Verified an actual anonymous PDF download on private staging.

- The course's **Live lectures** folder lets assigned teachers and admins upload, edit, replace, and delete recordings. The browser reports upload and worker processing percentages separately. Published recordings stay available until a replacement is published.
- Private staging accepted a signed 2,000,000,000-byte synthetic replacement, processed it, and let an enrolled student download and decode it after publication. A request over the limit and unsigned media requests were rejected. Staging and production backup restores were verified. Production public checks and upload preflight passed; no authenticated production upload or playback was run.
- The original AI Buddy logo is served as the favicon over HTTPS. Local backend and frontend unit tests, frontend build/lint, and targeted browser fixtures passed.

## Earlier benchmark

- Repeated load tests on a disposable copy with fictional, already signed-in students. With staggered starts, 100 students completed all 200 journeys, with 95% within 1.92 seconds; 250 completed all 500, with 95% within 3.00 seconds. With simultaneous starts, 100 students completed all 200, with 95% within 2.79 seconds.
- Six light Mumbai checks returned HTTP 200. These were not a production load test. The controlled tests did not measure simultaneous sign-ins, video playback, or uploads.
- Updated the client report in editable Word and PDF on the original workstation. It prices 100 GB as an option; the production disk was not resized. The client exports are not source files.

## How to resume

1. Open the AI Buddy repository and check the current branch and working-tree changes. Read [README.md](README.md) and this handoff. On the original workstation, also read the local AGENTS.md and PROGRESS.md if present.
2. Follow the new task in the current chat. If nothing is in progress, don't infer that a server change is needed.
3. After the task, record the changed files, observed checks and any remaining work. Keep credentials, production data, and host-specific details out of the shared handoff.
