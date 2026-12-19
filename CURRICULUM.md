# BrightSteps
An original, responsive Maths and English practice app for Years 1–11. Each year/subject bank has 3,000 deterministic multiple-choice questions (66,000 total). The items use curated templates, contextual variations, and generated numerical values, with a unique prompt per bank, four distinct choices, answer, topic and feedback. Bank IDs are stable as long as the bank generator version is unchanged; version it before modifying after real pupils use the platform.

## Curriculum scope
England's Department for Education National Curriculum, Key Stages 1–4, is the reference; Ofsted inspects schools rather than setting curriculum. Topics are progressively staged, not an official assessment, and many questions use equivalent variants of a skill. Key Stages 3 and 4 do not prescribe all content year-by-year; the platform makes reasonable suggested allocations. Teacher review is recommended before classroom adoption, especially for age-appropriateness, breadth and English nuance. Multiple-choice recall and comprehension cannot replace extended written work, practical reasoning or spoken English.
- https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study
- https://www.gov.uk/government/publications/national-curriculum-in-england-english-programmes-of-study

## Progress and privacy
D1 stores only a case-insensitive pseudonym, quiz state, attempted question indexes, summary scores and stickers, and most recent answer review. No emails, names, or school information requested. The username itself is the only means to retrieve progress; anyone who knows it can access that learner's practice history. Suggested pseudonyms include random suffixes. Before public school use, review privacy, data retention, abuse prevention and safe account recovery. Public leaderboards are deliberately absent.

Server-side timed questions, with double-time option. A skipped/timed-out question is considered encountered, not a correct answer. No repeated question IDs in a bank cycle, including across attempts. At bank exhaustion the next question begins a new cycle. A learner can return to an active quiz; the question clock continues while they are away. Once checked, feedback pauses the clock until Next. Active progress is written with optimistic concurrency control. A result of 70% or higher reaches the practice goal; all scores get supportive feedback.
 
## Verification
Run `node scripts/verify-quiz.mjs` for bank and progression checks and `npx tsc --noEmit` for type checks. Local browser QA covered creating a pseudonym, selecting a quiz, receiving a question, checking an answer and progressing to the next question. 

## Version 2 challenge revision
All 20 current banks are rebuilt: 450 fluency, 1,650 reasoning, 900 stretch questions per year/subject. A typical 20-question quiz has 3 fluency, 11 reasoning and 6 stretch items. The selector favours different topics and falls back to any unused item if a tier is exhausted. Maths moves from age-appropriate number and measurement reasoning through fractions, ratio, algebra and GCSE-style problems. English develops from phonics and early comprehension through grammar in context, inference, comparison, evidence, and critical reading of original passages. Many items are deterministic variations of curated question styles, not independently authored exam papers.
The DfE maths and English curriculum for England informs the topic choices. Secondary year allocations are suggested progression within the key-stage programmes; these are not official examination questions. A qualified teacher should review the questions before school-wide use.
Version 1 active quizzes retain the original generator and timer; scores, reviews and badges remain unchanged. New quizzes use a separate version 2 no-repeat cycle. No schema migration is required. Revised limits are 60–180 seconds per question according to school year, with the existing double-time option.


## Version 3: Year 1–11 progression (v1.2.0)

| Years | Fluency | Reasoning | Stretch | Focus |
|---|---:|---:|---:|---|
| 1–2 | 60% | 30% | 10% | Foundational arithmetic, concrete representations, age-appropriate reading and phonics |
| 3–4 | 45% | 40% | 15% | Core arithmetic, measurement, fractions, spelling, punctuation and inference |
| 5–6 | 35% | 45% | 20% | Upper-primary arithmetic and reasoning, grammar and comprehension |
| 7–9 | 30% | 45% | 25% | KS3 algebra, geometry, probability, critical reading |
| 10–11 | 25% | 45% | 30% | GCSE-style maths and English analysis, evidence and evaluation |

Year 1 is predominantly single-step problems using small numbers and familiar words. Equal sharing and simple two-step arithmetic are extensions, not the default. Visual symbol counting, basic 2D/3D shape recognition, time and measurement supplement arithmetic. Year 11 includes additional question families and the full range of KS4 practice; difficulty tiers are not exam-board Foundation/Higher certifications.

The bank selector interleaves tier targets and favours varied topics; it can fall back to remaining unseen items towards bank exhaustion. Structural automated checks do not constitute a pedagogical review of each variant. For version 3, seen-item tracking starts a separate cycle while historical scores and active earlier-version quizzes are preserved.
