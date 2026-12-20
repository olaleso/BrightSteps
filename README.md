# BrightSteps — Maths & English

BrightSteps is a responsive, username-only learning platform for Years 1–11. It provides 3,000 generated, distinct-in-bank question prompts for each year/subject combination (66,000 items across 22 banks), timed practice, 70% goals, supportive feedback, revision explanations, non-repeating bank cycles, progress and stickers.

## Architecture

- React and Vite static frontend; Cloudflare Worker API at `/api/quiz`.
- Cloudflare D1 (`DB` binding) stores pseudonyms, learning progress, quiz history, active questions and reward milestones.
- Stable per-bank question generation, no external AI service or API key needed.
- Original design and quiz logic from the live BrightSteps site. This standalone version removes dependency on the ChatGPT Sites runtime.
- England's National Curriculum is the starting point, not a teacher-certified assessment. See [CURRICULUM.md](CURRICULUM.md).

## Requirements

Node.js 22.13+ (Node 24 recommended), npm, Git, an existing GitHub repository and your Cloudflare account. Wrangler is pinned in the lockfile. No paid add-on is required by the code; Cloudflare usage limits and account-specific pricing still apply. Review your plan before making the service available at scale.

## Local development

From the project root:

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run db:local
npm run dev
```

Open the local URL printed by Wrangler (usually http://localhost:8787).
To run the HTTP integration test against the development server, use a second terminal: `npm run test:local`. It creates disposable pseudonymous test profiles in the local database; don't run it against the public deployment.

## GitHub

The public source repository is [olaleso/BrightSteps](https://github.com/olaleso/BrightSteps). Clone it:

```sh
git clone https://github.com/olaleso/BrightSteps.git
cd BrightSteps
npm ci
```

Authenticate through your own GitHub credential manager/browser for changes you wish to push. Never put credentials in a remote URL or commit tokens, local database files or learner data. The source is public, including question templates and expected answers; the app is intended for low-stakes practice, not secure examinations.

## Deploy to Cloudflare (first time)

```sh
npx wrangler login
npx wrangler whoami
npx wrangler d1 create brightsteps_db
```

Choose the intended Cloudflare account if asked. If the database already exists, use `npx wrangler d1 list` and check the existing database. Do not create a second database accidentally.

Copy the actual database UUID returned by Wrangler, configure it, and apply the included migration:

```sh
npm run configure:d1 -- YOUR_ACTUAL_DATABASE_UUID
npm run db:remote
npm run deploy
```

The configuration script updates `wrangler.jsonc`. The deployed Worker is `brightsteps-learning`; Wrangler prints its public workers.dev URL. Check login, starting a quiz, answering and signing out/signing back in. If the target account already has a Worker called brightsteps-learning, confirm it is the correct Worker before deploying.

Commit the D1 configuration to GitHub (the UUID is a resource identifier, not a credential):

```sh
git add wrangler.jsonc
git commit -m "Bind BrightSteps production D1 database"
git push origin main
```

## Automatic deployments (optional)

After the first successful deployment, connect the Worker to the GitHub repository in Cloudflare's Workers & Pages dashboard using Workers Builds. Use main as production branch, project root as root directory, `npm run build` as the build command, and `npx wrangler deploy` as the deploy command. Ensure the configured production database binding is committed. Install dependencies with the lockfile; the dashboard normally does this automatically. Keep secrets in Cloudflare, not Git.

Database schema changes should be added as new migration files and applied with `npm run db:remote` before a matching Worker release. Never delete/reapply previous production migrations or apply a change against the wrong database.

## Privacy, content and migration

Use fictional, unguessable pseudonyms and do not enter names, emails, school information or dates of birth. Anyone who knows a nickname can retrieve its progress; user-nickname-only is not account authentication. Before widespread school use, implement stronger pseudonymous access, abuse protection, data retention/deletion and a child-facing privacy policy, and have teachers review the generated items.

No live student records are included in this source export. The new D1 database starts empty. Keep the existing ChatGPT Sites deployment online until you are ready to announce the replacement. Existing progress can only be transferred through a separate authorised data export/import, if supported.

Verified: full 60,000-item validation, quiz scoring and non-repetition, TypeScript, Vite build, Wrangler dry-run, D1 migrations and local HTTP integration covering login, a complete quiz, review, rewards, account isolation and resumed progress.

### Version 1.1.0: stronger questions
The 20 banks have been regenerated with a challenging year-specific progression and 15% fluency, 55% reasoning, 30% stretch. Existing scores and rewards are preserved; in-progress legacy quizzes finish with the original bank. New attempts start the new no-repeat cycle. No database migration is required when upgrading from 1.0.0.


### Quiz navigation and final review
- Cancel quiz permanently ends only the unfinished attempt, not previous scores or stickers. Questions already presented remain in the per-year/subject rotation; only a fully seen bank starts a new cycle.
- Previous and numbered question buttons revisit questions already presented. Unanswered questions can be skipped and revisited while their own saved time allowance remains. Choices are saved immediately and can be changed until their time expires.
- The final review pauses the active question timer, lists answered/skipped/expired questions, and requires explicit submission. A short topic-specific learning hint appears after a choice is saved, regardless of whether the chosen answer is correct. No answer marking or full solutions are displayed during the quiz; explanations appear in the missed-question review after submitting.
- Existing active records are converted automatically without a D1 schema change. Previously marked answers from the old interface are retained and locked because their explanations were already displayed. Refresh any browser tab still running the old frontend after deploying.


### Version 1.2.0: age-calibrated practice and Year 11

- 22 version-3 banks, 3,000 generated prompts per year and subject.
- Years 1–2: 60% fluency, 30% reasoning, 10% stretch; shorter questions, visual counting, shapes, money, time, measurement, sharing, phonics and early reading. Years 3–4: 45/40/15; Years 5–6: 35/45/20; Years 7–9: 30/45/25; Years 10–11: 25/45/30.
- Year 11 adds GCSE-style maths (including probability, completing the square, proportion, surds and similarity) and English language/reading analysis and evaluation. No claim of official exam-board coverage or separate Foundation/Higher exam papers.
- Accessible native-dialog confirmations replace browser confirm popups for leaving, restarting and submitting quizzes. An expiry dialog offers continuation. Timers continue while an active-question dialog is open.
- Existing version-1 and version-2 active quizzes still resolve their original questions and use their own history. New quizzes start the version-3 cycle; previously completed results and badges are retained. A familiar prompt may appear in the new bank, while no question ID repeats within a version-3 bank cycle.
- No new subjects or database schema changes.

Verify locally with `npm ci`, `npm test`, `npm run typecheck`, `npm run build`, `npx wrangler deploy --dry-run`, and the local D1 integration test. Teacher review remains recommended; generated variants are not independently authored examination items.


### Version 1.3.0 — simpler student experience
- One compact quiz setup with 5, 10, 20, 50 or 100 questions; the last started quiz settings are remembered across sign-ins.
- Select another answer or clear a choice while time remains. The existing timers, skip/revisit workflow and short hints remain intact.
- Missed-question review shows the revision topic and an expandable lesson note (concept reminder and worked answer).
- Five additional achievement stickers reward three consecutive UTC practice days, three distinct practice days in a rolling seven-day window, a higher score on the same year/subject/length/timer setting, 90%+ on at least ten topic questions, and a later quiz scoring at least 80% on three or more questions in a previously weak topic (under 60% on at least three earlier questions).
- Existing profiles and earned stickers are retained. Topic statistics begin accumulating with this release; old aggregate scores are not treated as topic-level history. No D1 migration is required.

### Version 1.4.0 — private administrator dashboard

- Visit `/admin` directly. The pupil interface contains no administrator link, and nickname sign-in cannot access administrator data.
- Read-only overview: nickname profiles, activity in the last 24 hours/7 days, completed and unfinished quizzes. Search and filter learner profiles, view latest scores, up to 20 retained results per learner, stickers and topic-level practice statistics (where available).
- Updated activity means last saved quiz interaction or sign-in, not real-time online presence. Existing quiz and reward history remains unchanged. No schema migration is needed. The student privacy note explains that the administrator can see nickname and learning progress.
- To enable access, use the existing **brightsteps** Worker in Cloudflare. Under Settings → Variables and Secrets → Add, choose **Secret**, name it `ADMIN_ACCESS_KEY`, and enter a privately generated random value of 32–128 characters using letters, digits, hyphens or underscores (a password manager is recommended). Deploy. Alternatively run `npx wrangler secret put ADMIN_ACCESS_KEY` and enter the value at the hidden prompt. Never put the secret in git, a plaintext variable, a shared message or the pupil username.
- Without the secret, admin routes fail closed. A signed, secure, HttpOnly, SameSite=Strict host-only cookie expires after two hours; replacing the key invalidates existing sessions. Cloudflare's rate-limiting binding restricts login attempts per connecting IP at each location. The app does not persist IP addresses for this feature.
- This is a single-operator shared-key model, not multi-user role-based authentication. Consider individual authentication with MFA, audit logging, retention/deletion policies and further privacy review before a school-wide rollout. No student data is exported to GitHub or analytics services by this feature.
- Run `npm test`, `npm run typecheck` and `npm run build`. To test the administrator against local D1 only, start Wrangler with a temporary test-only admin key, set `BRIGHTSTEPS_ADMIN_TEST_KEY` to that same key in your local terminal, and run `npm run test:admin-local`. Do not use the production key or test script with production.

### Version 1.5.0 — practise again

- The result screen offers **New questions** (same year, subject, length and timer setting) and **Retry this quiz** (the exact same questions in the same order).
- Retries are new attempts with a fresh timer and no saved answers. Results, stickers and progress remain cumulative; the previous result remains in recent history. Exact replay is available for quizzes completed after upgrading. Older results can still start a fresh set.
- New sets avoid the just-completed questions even across a question-bank cycle rollover where the saved question bank version matches. Existing learner records and administrator access are retained; no D1 migration is required.
