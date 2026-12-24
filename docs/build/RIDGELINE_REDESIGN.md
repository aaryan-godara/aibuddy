# Ridgeline redesign checklist

Source of truth: approved Ridgeline PDF and supplied Ridgeline hero PNG. The existing screen register and implementation are authoritative for behavior. Dynamic segments below use the real numeric resource IDs. Test status is recorded separately from design coverage.

| Existing page / routes | Audience and existing data boundary | Ridgeline treatment and verification |
| --- | --- | --- |
| Home `/` | Public; published popular courses only | Floating masthead, supplied hero, path trail, collaboration, real courses, workspace preview, illustrative chart, FAQ, CTA and full footer |
| Catalog `/courses`, detail `/courses/:id` | Public catalog, classification filters, published course thumbnail and optional curriculum | Dark catalog, editorial detail and shared navigation; search/filter/download regressions |
| Sign in, register, verify, recovery, reset, teacher and administrator activation | Existing identity API and one-time links | Editorial account shell, readable controls, errors and status; identity browser checks |
| Privacy, terms, About, Contact, QR verification, development health, unknown public routes | Public; QR existing verification and health existing readiness; About and Contact become in-page footer destinations | Shared policy and identity shells; legacy URL redirects and certificate regression |
| Student, Teacher, Admin overviews | Existing scoped dashboards and charts; Owner remains an administrator | Workspace shell, editorial headings, productive metrics, existing controls and fresh visual checks |
| Shared profile/security, notifications and maintenance | Session-scoped; admin maintenance stays admin-only | Shared forms, timelines, panels and accessible status; existing session tests |
| Student My Courses and Explore; Teacher Assigned; Admin Courses, create/edit, course details | Roles and course assignments/enrollment unchanged | Catalog lists, media covers, edit/detail surfaces and responsive tables |
| Student enrollment confirm/success; Admin enrollments and course enrollments | Existing free enrollment service and admin records | Action hierarchy and completion states; existing enrollment tests |
| Live lecture lists, course live hubs and lecture detail | Scoped Zoom/manual links and sessions | Compact calendars, task cards, responsive action bars |
| Attendance course list, lecture attendance, import/review/corrections | Existing scoped workbook/manual/publication flows | Responsive review tables, status chips, readable forms |
| Teacher videos, lesson list/view/editor, recordings and playback | Existing private grants and worker behavior | Framed media, quiet lesson surfaces and progress feedback |
| Assessments and assignment actions, quiz setup, student attempts, gradebook | Existing validated submissions, timers, releases and scoring | Distraction-free panels and controls; timer, gradebook and assignment regression |
| Progress, attendance analytics, course analytics, learner detail and admin reports | Same private metrics, calculations and exports | Chart palette and legends, readable figures/tables, responsive labels and layout |
| Role certificate lists, course certificates, signature settings and public QR | Existing issue, eligibility, upload and verification flows | Editorial records/surfaces; do not modify generated artwork |
| Discussions, threads, messages, assistant course picker and Q&A | Existing course/user scope and notifications | Shared panels, form controls, conversation states and navigation |
| Teacher/Student people directory and profiles; admin student, teacher, owner/admin directories, invitations and assignments | Existing staff provisioning and role boundaries | Shared management tables, forms and fixed/drawer navigation |
| Student/Teacher/Admin course hubs, scoped navigation and permission/empty/error states | Existing role and object checks remain server authoritative | Existing routes and status copy styled through the shared primitives |
| Institution | No separate institution role/dashboard exists; single-tenant deployment | Preserve the public institutions selector and support, no new dashboard |

Implementation phases: shared palette/type and primitives; public home, footer and catalog; authenticated rail, headers, actions, panels, tables, chart tokens and responsive behavior; verification against existing test suite and screenshots. No change to API, schema, storage or authorization. The only planned route adjustment is a compatibility redirect for About and Contact to the relevant homepage footer anchor.

## Route-by-route cross-check

- [x] Public home, course catalog, numeric course detail, public verification, legal and development health pages.
- [x] Login, registration, account verification, password recovery, password reset, teacher activation and admin activation. Unknown and denied routes use the refreshed account/status shell.
- [x] Former About and Contact URLs now resolve to homepage footer sections; privacy and terms stay separate.
- [x] Student: overview, My Courses, Explore, course detail and player, enrollment and success, live hub and individual sessions, recordings, attendance, assessment list, quiz and attempt, certificates, teacher directory/profile, discussions/thread, messages and study assistant.
- [x] Teacher: overview, assigned courses and course hub, Videos, individual lesson create/view, live hub/session/recordings, attendance entry/review/import, roster and learner progress, analytics/gradebook, course assessments and quiz editor, certificates and signature settings, people, discussions, messages and support.
- [x] Admin and Owner: overview, courses and archived state, course create/edit/detail, teacher assignments and invitation, teacher/student/administrator directories and account views, enrollment lists, live and attendance workflows, course analytics/gradebook, assessments, reports, certificates/signatures, maintenance and support.
- [x] Shared signed-in surfaces: profile, account security, notifications, maintenance history, responsive role navigation, alerts, empty states and access checks. Institution remains a support/audience grouping, not a new account role.

## Main modified files

- `frontend/src/ridgeline.css`: central color and typography tokens, role shell, account layout, forms/tables, chart colors and footer.
- `frontend/src/courses/{LandingPage,LandingShowcase,CoursePages}.tsx` and `landing.css`: public shell, existing filtered links, real popular courses, collaboration, illustrative analysis, FAQs and existing support links.
- `frontend/src/{main,SiteFooter}.tsx` and `identity/IdentityPages.tsx`: shared footer, compatibility redirects, no duplicate standalone content.
- `frontend/src/assets/`: optimized approved hero, two artwork crops, self-hosted Latin font files and their OFL licenses.
- `frontend/e2e/`: updated visual/route expectations and a fixture aligned to existing required course classification; no production data or backend code changed in this phase.

## Verification and remaining limits

- Build/typecheck, lint and eight frontend unit tests passed. The broad 66-case browser run passed 65; the last case caught a legacy dark-mode logo background. After correcting it, the final scoped browser rerun passed all 17 cases, including the theme regression, three dashboards, footer redirects, course and attendance flows.
- A live local, read-only smoke passed 40 public route/viewport combinations, decoded the supplied hero, opened an existing course and verified both legacy redirects. The API remained healthy. No persistent local records were written.
- The screenshot archive contains 55 PNGs from fixture-based browser captures, including desktop/tablet/mobile homepage and role dashboards, account screens, attendance, course/player, progress, certificates and maintenance. Visual inspection was representative; it did not manually cover every dynamic state or device/browser.
- Two browser cases that require writing registration and enrollment fixtures to a running database were not run against the persistent development database. Fixture-based enrollment, approval paths and role checks passed. No real Zoom, SMTP, production action or external provider retest; no backend or migration change.
- No verified public support mailbox is configured in the handoff. The footer uses existing course messaging, teacher support, password recovery and institution administrators instead of publishing a sender-only address.
