# CareerPulse research report

Date: 2026-12-23. Prices and limits change, so check the linked page again before paying for anything.

## 1. Labels used

- **[Fact]**: stated in official documentation or a vendor's own page, linked.
- **[Research]**: result of a published study, linked. Preprints are marked.
- **[Recommendation]**: my engineering judgement for this project.
- **[Assumption]**: not proven. Needs a test or real users.

Vendor pages describe their own products. I did not sign up for or test the competitor products.

## 2. Main conclusions

1. Keep Next.js, Supabase and Gemini. Nothing found justifies a rewrite.
2. Real CVs should not go to Gemini's free tier. Google's terms forbid sending personal information to it.
3. The AI should collect evidence. Our own code should check the evidence and calculate the score.
4. Interview scoring needs a written rubric and a reference answer for each question.
5. Gemini text models support Urdu. Gemini's dedicated speech models do not list Urdu. Urdu voice needs a small real test before we promise it.
6. Turn-by-turn voice is the right first version.

## 3. Existing platforms

| Platform | What its own pages describe | Useful idea |
|---|---|---|
| [Huru](https://huru.ai/) | Live AI interviewer or one question at a time, follow-ups, transcript, score on 5 criteria | One question at a time with a transcript |
| [Yoodli](https://yoodli.ai/use-cases/interview-preparation) | Roleplay, follow-ups, feedback on structure, clarity and pacing | Short, specific feedback |
| [Big Interview PracticeAI](https://support.biginterview.com/en/article/practiceai-qxju4/) | Job description required, résumé optional, audio practice | JD drives the questions |
| [Final Round AI](https://www.finalroundai.com/ai-mock-interview) | Practice goal, debrief, repeat practice | Retry weak topics |
| [Huntr match score](https://help.huntr.co/en/articles/12241684-job-match-score) | Weighted parts, must-have and nice-to-have, five bands, explanations | Explain every part of the score |
| [Jobscan](https://jobscansupport.frontkb.com/en/articles/11537409) | Hard skills, education, title, soft skills, keywords | Separate the categories |
| [Teal tracker](https://help.tealhq.com/en/articles/14435727-how-to-track-your-job-applications) | Job application tracking | Simple statuses |

**What this means for "nobody has done it".** Mock interviews, CV matching and tracking all exist already. [Perch](https://github.com/huzaifa-ahmed894/perch-career-copilot) is a similar local project whose README claims voice interviews in English, Urdu and Roman Urdu (not tested by me). The other product pages I read did not mention Urdu, but I did not check every product, so we should not claim to be the first. A possible difference is the combination: verified CV evidence, English and Urdu, entry-level Pakistani users, and one connected workflow. **[Assumption]** That users want this combination is not proven.

## 4. CV parsing and ATS

- **[Fact]** Vendors differ. [Greenhouse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse) lists problems such as images, tables, columns, headers and footers, and files over 2.5 MB. [Lever](https://help.lever.co/s/article/Understanding-Resume-Parsing) cannot parse images. [Workable](https://help.workable.com/hc/en-us/articles/115012661408) can parse image-based CVs but [advises against image-only résumés](https://jobseekers.workable.com/hc/en-us/articles/360036231313).
- **[Recommendation]** There is no single "ATS score". Show "ATS readability observations" with a reason for each, and keep them out of the match score.
- **[Research]** In a [study of 736 résumés](https://aclanthology.org/2025.naacl-findings.270.pdf), GPT-4 scores correlated only weakly with human scores, and the authors recorded cases where the model added skills that were not in the résumé. Our bug 6 allows the same fault.
- **[Research]** [Another 2025 study](https://aclanthology.org/2025.naacl-industry.55.pdf) found better results with newer models, but also bias linked to school names.
- **[Research]** [ResumeBench](https://aclanthology.org/2025.emnlp-main.1626.pdf) found that JSON output helps the format but does not remove errors of meaning.
- **[Recommendation]** Require a CV quote for every match, check the quote in code, remove name, contact details and university name before scoring, and let the user correct the extracted data.

## 5. Interviews

- **[Research]** [Sackett et al. (2022)](https://pubmed.ncbi.nlm.nih.gov/34968080/) rank structured interviews at the top of common hiring methods. Mean validity is [.42 for structured and .19 for unstructured interviews](https://www.annualreviews.org/content/table/10.1146/annurev-orgpsych-020924-072127.t1), with [wide variation between studies](https://www.cambridge.org/core/journals/industrial-and-organizational-psychology/article/revisiting-the-design-of-selection-systems-in-light-of-new-findings-regarding-the-validity-of-widely-used-predictors/A20984B138319E3D432E643978BF026D). This is about employers predicting job performance. It does not prove that our app improves anyone's results.
- **[Research]** [Levashina et al. (2014)](https://onlinelibrary.wiley.com/doi/10.1111/peps.12052) describe structure as job-related questions, the same questions, limited follow-ups, rating each answer and anchored rating scales. Situational questions relate more to job knowledge, past-behaviour questions more to experience.
- **[Research]** After a simulated interview, feedback was [positively related to interview self-confidence in 240 recent graduates](https://onlinelibrary.wiley.com/doi/10.1111/ijsa.12334). A [small study of college students](https://www.tandfonline.com/doi/full/10.1080/01608061.2019.1632240) found that immediate feedback worked better than feedback after the session. A [field study](https://pubmed.ncbi.nlm.nih.gov/9494444/) found coaching related to interview performance in 3 of 4 jobs. These studies used human trainers, not AI.
- **[Recommendation]** One question, one answer, immediate short feedback, at most one follow-up. Use situational and project questions for entry-level users who have little work experience. Use STAR only for behavioural and experience questions.

## 6. Can an AI score answers fairly?

- **[Research]** [Zheng et al. (2023)](https://proceedings.neurips.cc/paper_files/paper/2023/file/91f18a1287b398d378ef22505bf41832-Paper-Datasets_and_Benchmarks.pdf) found that AI judges can prefer longer answers. With a reference answer, wrong maths answers were accepted 3 times in 20 instead of 14.
- **[Research]** Clear criteria in the prompt [improved AI grading of medical answers](https://www.nature.com/articles/s41539-024-00291-1). Agreement with humans was [moderate and lower for higher-order skills](https://onlinelibrary.wiley.com/doi/10.1002/jcal.70160) in another study. A [2026 preprint](https://arxiv.org/abs/2602.02219) reports that the order of rubric options can move scores.
- **[Recommendation]** Save key points and a sample answer when the question is created, and give them to the evaluator. Describe each score level in words. Tell it not to reward length. Calculate the total in code. Show results as practice guidance, not as a hiring prediction.

## 7. Gemini

### Models and prices

[Models](https://ai.google.dev/gemini-api/docs/models), [prices](https://ai.google.dev/gemini-api/docs/pricing), [deprecations](https://ai.google.dev/gemini-api/docs/deprecations). USD per 1 million tokens, paid tier.

| Model | Input | Output | Note |
|---|---|---|---|
| `gemini-helium` | $1.50 | $7.50 | Google's default general-purpose model since December 2026. Also on the free tier |
| `gemini-3.6-flash`, `gemini-3.8-flash` | $0.75 | $3.75 | Doubles on 1 January 2027 |
| `gemini-3.5-flash-lite` | $0.30 | $2.50 | Google's low-cost choice |
| `gemini-3.5-flash` | n/a | n/a | Deprecated. In our current list |

**[Recommendation]** Benchmark `gemini-helium` and `gemini-3.5-flash-lite` on our own cases. Use the cheaper one wherever its quality is good enough.

**[Assumption]** Rough cost, from my own token guesses and not measured: about $0.01 to $0.05 per CV match and $0.02 to $0.08 per 5-question text interview, depending on the model.

### Behaviour

- **[Fact]** [Structured output](https://ai.google.dev/gemini-api/docs/structured-output) follows types, enums, number ranges and list sizes, but ignores text length limits. Our code must validate the result.
- **[Fact]** [`temperature` is ignored by current models](https://aistudio.google.com/docs/text-generation). We should remove it.
- **[Fact]** Gemini [reads PDFs directly](https://ai.google.dev/gemini-api/docs/document-processing), including page images. This covers scanned CVs.
- **[Fact]** Gemini text models [understand and answer in Urdu](https://docs.cloud.google.com/gemini/platform/models/google-models). Quality is not stated, so we must test it.
- **[Fact]** The newer Interactions API [stores requests by default, for 55 days on the paid tier](https://ai.google.dev/gemini-api/docs/interactions), unless `store=false`. The API we use now, `generateContent`, is called legacy but remains fully supported.
- **[Recommendation]** Keep `generateContent` for now. If we move later, always set `store=false`.

### Privacy

**[Fact]** From [Google's terms](https://ai.google.dev/gemini-api/terms): on unpaid services, content can be used to improve products and human reviewers may read it. Google says not to submit sensitive, confidential or personal information there. Apps using the API must not be directed at people under 18.

**[Recommendation]** Use invented CVs for all free-tier testing. Turn on billing with a small spending cap before any real user uploads a CV. State in the app that it is for people aged 18 or over.

## 8. Voice

### Urdu support

| Option | Urdu speech to text | Urdu text to speech | Cost and notes |
|---|---|---|---|
| [Gemini Transcribe](https://ai.google.dev/gemini-api/docs/transcribe) | **Not listed** | n/a | About $0.003 per minute. Good candidate for English |
| [Gemini TTS](https://ai.google.dev/gemini-api/docs/speech-generation) | n/a | **Not listed** | Good candidate for English |
| [Gemini general model with audio](https://ai.google.dev/gemini-api/docs/audio) | Possible. The model lists Urdu for understanding, but the audio page gives no Urdu accuracy | n/a | Same key, 32 tokens per second of audio. **Test first** |
| [Gemini Live](https://aistudio.google.com/docs/live-api/capabilities) | Listed | Listed | Realtime. More complex. $0.005 per minute in, $0.018 out |
| [Google Cloud Speech](https://docs.cloud.google.com/speech-to-text/docs/speech-to-text-supported-languages) | `ur-PK` listed | `ur-IN` voices, `ur-PK` in preview | [$0.016 per minute](https://cloud.google.com/speech-to-text/pricing). Needs a billing account |
| [Azure Speech](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support) | `ur-IN` seen | `ur-PK` voices: Uzma, Asad | [Free tier: 5 audio hours and 0.5M characters a month](https://azure.microsoft.com/en-us/pricing/details/speech/). A second provider |
| [Browser SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) | Not verified | n/a | Free, but limited browser support, and some browsers send audio to a server |

### How accurate is Urdu recognition?

- **[Research]** Whisper Large made [28% word errors on Urdu broadcast speech and 47% on phone speech](https://aclanthology.org/2025.chipsal-1.20.pdf). [Another study](https://aclanthology.org/2026.latell-1.42/) reports 25%, or 22% after correction.
- **[Research]** For mixed Urdu and English speech, [an older study](https://www.cle.org.pk/Publication/papers/2020/42.pdf) went from 41% to 27% errors, with English words the hardest. Technical interviews in Urdu are full of English words.
- These numbers are not for the services in the table. They show why we must test.

### Recommendation

1. Turn-by-turn: play the question, record, transcribe, let the user correct the text, then evaluate. [MediaRecorder](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder) works in all current major browsers. The microphone [needs HTTPS or localhost](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).
2. English voice first.
3. Before building Urdu voice, compare the Gemini general model with Google Cloud on about 10 short recordings that you make. If neither is good enough, Urdu interviews stay in text and we say so.
4. Score only the corrected text. Never score accent.
5. Do not store audio. It is discarded after transcription.
6. Realtime conversation (Gemini Live) can be reconsidered later.

## 9. Job roles

- **[Fact]** [O*NET](https://www.onetcenter.org/database.html) has 1,016 occupations and over 54,000 job titles under [CC BY 4.0](https://www.onetcenter.org/license_db.html), with credit required. [ESCO](https://esco.ec.europa.eu/en/use-esco/download) covers 28 languages. I did not read its licence.
- **[Recommendation]** A small list of about 150 common titles in our code for suggestions, and any custom title accepted. No API is needed.

## 10. Supabase, hosting and security

- **[Fact]** New projects [no longer get table grants automatically](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically.md). See bug 1.
- **[Fact]** Built-in email [reaches only team members, 2 per hour](https://supabase.com/docs/guides/auth/auth-smtp). Custom SMTP works on the Free plan.
- **[Fact]** [Free projects](https://supabase.com/pricing) pause after 1 week without activity, include 1 GB of files and have no automatic backups.
- **[Fact]** Vercel [limits uploads through functions to 4.5 MB](https://vercel.com/docs/functions/limitations). Check Vercel's Hobby terms before charging users.
- **[Fact]** [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) advises checking file signatures because the declared type can be faked. For AI apps, [OWASP](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) advises limiting what the model can do and validating its output.

## 11. Recommended resources

Versions are from npm on 2026-12-23. For the packages below I checked the licence, latest version and release date. I looked at installed source for `mammoth`, `unpdf` and `@google/genai` only in part. This was not a full security review.

### Already installed, keep

| Package | Purpose and reason | Alternative | Licence, last release | Risk |
|---|---|---|---|---|
| [`@google/genai`](https://github.com/googleapis/js-genai) 3.12.0 | Official Gemini SDK | Plain `fetch` | Apache-2.0, Dec 2026 | Tied to Google. We keep it inside one folder |
| [`@supabase/supabase-js`](https://github.com/supabase/supabase-js) 2.121.0, [`@supabase/ssr`](https://github.com/supabase/ssr) 0.12.7 | Database, login, files | Separate services | MIT, Dec and Sep 2026 | Data is standard Postgres, so moving is possible |
| [`unpdf`](https://github.com/unjs/unpdf) 3.1.0 | Text from PDFs | `pdfjs-dist` | MIT, Dec 2026 | Cannot read scans |
| [`mammoth`](https://github.com/mwilliamson/mammoth.js) 1.13.1 | Text from DOCX | Send DOCX to Gemini | BSD-2-Clause, Dec 2026 | Needs size limits. We use plain text only, not its HTML |
| [`zod`](https://github.com/colinhacks/zod) 4.6.7 | Checks forms and AI output | Manual checks | MIT, Dec 2026 | Low |

### Suggested additions

| Resource | Purpose | Alternative | Price and licence | Phase |
|---|---|---|---|---|
| [PGlite](https://github.com/electric-sql/pglite) (development only) | Permission tests without Docker. I used it in this audit | Supabase local with Docker | Free, Apache-2.0, version 0.6.4, updated Dec 2026 | 2 |
| [Noto Nastaliq Urdu](https://fonts.google.com/noto/specimen/Noto+Nastaliq+Urdu) through `next/font` | Correct Urdu display | Noto Naskh Arabic | Free, [SIL OFL 1.1](https://github.com/google/fonts/blob/main/ofl/notonastaliqurdu/OFL.txt) | 4 |
| Playwright (development only) | End-to-end tests | Manual testing | Free, Apache-2.0 | 7 |
| Custom SMTP | Real signup emails | Google login only | Provider not chosen. Needs your approval | Before launch |

### Looked at, not recommended now

| Resource | Reason |
|---|---|
| [`next-intl`](https://github.com/amannn/next-intl) 4.17.4 (MIT) | Good library and it supports a language cookie. Two languages need only a small typed dictionary. Reconsider if plurals or more languages are needed |
| [`tesseract.js`](https://github.com/naptha/tesseract.js) 7.0.0 (Apache-2.0) | OCR in our own server. Gemini already reads scans, so this adds weight for little gain |
| [`file-type`](https://github.com/sindresorhus/file-type) 22.4.0 (MIT) | We need to recognise two formats only. A few lines are enough |
| LangChain or agent frameworks | Our AI calls are single requests. They would make the code harder to follow |

## 12. What is still unknown

1. Whether logged-in users can save data on the live project (bug 1).
2. Quality of real Gemini output for our tasks, in English and Urdu.
3. Accuracy of any speech service with Pakistani speakers and mixed Urdu and English.
4. Free-tier limits for text models. They appear only in your AI Studio account.
5. Whether students want this product. No users have been interviewed.
