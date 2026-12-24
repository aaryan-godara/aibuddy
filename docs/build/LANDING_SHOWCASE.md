# AI Buddy homepage showcase

## Reference decisions

- [Clevered](https://www.clevered.com/): group courses by learner stage, surface the collaboration early, and answer enrollment questions with expandable FAQs. Do not reuse its copy, outcome figures, or partner claims.
- [Schbang](https://www.schbang.com/): adapt its motion-led hierarchy into original ASCII artwork, a short text scramble, a connecting-logo reveal, and section transitions. Motion is optional and never hides content permanently.
- [Bhrata AI](https://bhrata.ai/): provide an audience selector and a contact section organized around what visitors need. Use existing support routes instead of adding a form without an approved recipient.
- Supplied sketch: the homepage uses the AI Buddy tagline, collaboration reveal, audience selector, interactive paths, expandable FAQs, and ASCII motion. The AI Buddy logo and course thumbnail resolver are unchanged.
- Collaboration imagery: the supplied IIC image and the [IIT Kharagpur crest](https://github.com/tsg-iitkgp/tsg-frontend/blob/main/public/images/IIT_Kharagpur_Logo.png) are separate from the AI Buddy logo. The collaboration description is scoped to IIC; preview use only pending any publication approvals.

## Scope and checks

| Homepage feature | Existing route or data | Verification |
| --- | --- | --- |
| Hero, original logo and partnership | Public home; no new data contract | Accessible tagline, both collaborator logos, responsive and reduced-motion checks |
| Student and institution paths | Public catalog with existing School/College filters; existing contact page | Audience switching and four filter links |
| Dashboard example | Local illustrative dataset, not learner records or impact metrics | Metric switching and text equivalents |
| Popular courses | Published popular-course endpoint and existing cover resolver | Custom thumbnail, course details and search |
| FAQ and contact | Public help, sign-in and password reset | Keyboard accordion and contact navigation |

No schema, authorization, account, or enrollment changes are required.

Verified locally on 2026-12-24: production frontend build, lint, eight unit tests and five targeted Edge browser tests passed. Visual captures cover 1600×1000, 1440×900 and 390×844. Live smoke confirmed API readiness, partner assets, settled tagline and scroll reveal, real College navigation, metric switching and the existing password reset route. No production deployment.
