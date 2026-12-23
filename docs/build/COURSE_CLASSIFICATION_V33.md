# Course classification (V33)

| Screen | API and permission | Verification |
| --- | --- | --- |
| Public catalog and student Browse courses | `GET /api/v1/courses`; only published, non-deleted courses | Filter by School level or College, combine with search and pagination, retain legacy courses in All courses |
| Admin create and edit | Existing course POST and PUT, including multipart; admin only | Reject invalid School/College combinations; clear the level when switching to College |
| Course cards and details | Existing course responses and permissions | Display classification next to the unchanged subject category |

The catalog accepts optional `audience` (`SCHOOL` or `COLLEGE`) and `schoolLevel` (`BASIC`, `INTERMEDIATE`, or `ADVANCED`). A level filter requires `audience=SCHOOL`. The same fields are included in course inputs and responses. Older clients may omit both fields; an edit without classification preserves the saved values. The website asks admins to classify courses on create or edit.

The additive Flyway migration keeps both columns nullable for existing courses and constrains valid combinations. It does not infer classifications from course titles or categories. A legacy course stays visible in All courses until an admin assigns it.

Verified on disposable MySQL: V33 applied, the classification regression passed, and the existing admin lifecycle/catalog visibility regression passed. Eight backend and eight frontend unit tests, the frontend build/typecheck, and lint passed.

The development database upgraded from V32 to V33. The preview proxied readiness successfully and the login and catalog returned HTTP 200. Edge verified the School options, the Advanced filter, the College filter without a level, and clearing the filter. Reviewed catalog screenshots at 1600×1000 and 1440×900.

Private staging validated release `f44f4041`: encrypted backup and isolated database restore, V33 with zero failed migrations, prior release `78330691` running on V33, all three School levels, College without a level, legacy visibility, and a School-to-College edit. The first fixture exceeded the unchanged course-code length limit; the corrected fixture passed on the same artifact.

Mumbai production promoted `f44f4041` after a fresh encrypted backup and isolated database restore. Public HTTPS served the exact JS and CSS. All four valid filtered catalog requests returned 200, College with a School level returned 400, and anonymous attendance returned 401. API and media worker started, V33 had zero failed migrations, and monitoring passed. No production test courses or other fixture writes were made.
