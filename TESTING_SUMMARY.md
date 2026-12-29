# CataractCare — Technical Testing Summary

> [!IMPORTANT]
> **Academic Prototype Notice:** This document reports automated technical verification and browser-based QA across desktop, tablet, and mobile viewports (320px–1280px). It does **not** constitute formal clinical validation, NHS/Moorfields approval, WCAG 2.2 AA certification, or real patient usability testing. No user-testing results have been fabricated.

## 1. Summary of Recent Refinements

1. **Responsive Mobile Typography & Layout (`src/index.css`, `src/components/ChatComposer.tsx`)**
   - Implemented relative (`rem`) responsive typography scaling so mobile viewports (`<=640px`) default to **16px** body text, **24px** (`1.5rem`) main headings, **~20.5–20.8px** (`1.28–1.3rem`) section headings, and **16px** (`1rem`) button labels, while desktop retains **18px** body text.
   - Retained `Standard`, `Large`, and `Extra-large` (200%: `32px` on mobile, `36px` on desktop) accessibility scaling without disabling browser zoom (`<meta name="viewport" content="width=device-width, initial-scale=1.0" />`).
   - Reduced excessive mobile padding and vertical spacing, ensured natural toolbar wrapping, preserved large touch targets (`>=48px`), added a `<=360px` narrow-screen safeguard for `320px` devices, and added gentle focus scroll-into-view (`scroll-margin-bottom: 120px` + `handleInputFocus`) to help keep the question input and Send button visible when mobile virtual keyboards open.

2. **New Supplementary Pre-Operative Intent: `I19` – Prepare for cataract surgery (`src/content/types.ts`, `src/content/locales/en-GB.json`, `src/engine/nlu.ts`, `src/components/ChatPanel.tsx`, `src/components/GuidanceView.tsx`, `src/App.tsx`)**
   - Added `I19` as a supplementary pre-operative educational intent while keeping post-operative recovery as CataractCare's primary purpose.
   - Recognises all requested alternative phrasings (e.g. `"What should I do prior to surgery?"`, `"How do I prepare for cataract surgery?"`, `"My operation is tomorrow. What should I do?"`, `"Can I eat before my operation?"`, `"Should I take my usual medication?"`, `"Do I need someone to take me home?"`).
   - Renders the exact patient-friendly guidance, a separate dedicated follow-up response for fasting and usual medication questions (never recommending stopping medicines, altering doses, or universal fasting times), verified NHS and Moorfields reference links, English (UK) Text-to-Speech (`Read aloud`) support, and follow-up prompts.
   - Added a strict pre-operative isolation guard so pre-op queries never trigger post-operative medication schedules (`I1`), checklists (`I3`), or post-op rules (`I5`/`I7`/`I14`), while preserving urgent clinical escalation (`I16`) as the highest-priority override.
   - Added a supplementary `"Before your surgery"` card inside **Recovery guidance** featuring a `"How do I prepare for surgery?"` button without overcrowding the Home screen.

---

## 2. Automated Verification & Regression Results

| Suite / Check | Result | Details |
| --- | --- | --- |
| `npm run lint` (`oxlint`) | **Passed** | 0 errors, 0 warnings across 26 files |
| `npm test` (`vitest run`) | **Passed** | 2 test files, **41/41 tests passed** (`nlu.test.ts`: 34 tests covering all **19 intents** × 3–6 formulations, UK phrasing, `I19` exact text, fasting/medication sub-response, pre-op isolation, urgent override, multi-topic, fallback, context; `app.test.tsx`: 7 tests covering Home layout, 3 display modes, 200% zoom, checklist + Settings reset, urgent override, `en-GB` TTS playback, privacy-gated voice review, and `Recovery guidance` → `I19` flow) |
| `npm run build` (`tsc -b && vite build`) | **Passed** | Clean production build, 0 TypeScript errors |

---

## 3. Multi-Viewport Browser QA Matrix (`http://localhost:5173`)

All browser QA checks passed with **zero console errors**, **zero failed network requests**, and **zero horizontal overflow** (`htmlWidth === bodyWidth`, `bodyXAfterWheel === 0`, no overflowing buttons):

| Viewport | Font Setting | Root / Body Size | Headings & Buttons | Overflow / Clipping | Status |
| --- | --- | --- | --- | --- | --- |
| **320×700** (Small mobile) | Standard | `16px` | `h1` `24px`, `h2` `20.5–20.8px`, `.btn` `16px` | None (`maxBtnRight=295px` in `305px`) | **Passed** |
| **320×700** (Small mobile) | Extra-large (200%) | `32px` | Scales proportionally (`200%`) | None (`overflowingBtns=[]`) | **Passed** |
| **375×812** (Mobile) | Standard | `16px` | `h1` `24px`, `h2` `20.5–20.8px`, `.btn` `16px` | None (`maxBtnRight=348px` in `360px`) | **Passed** |
| **375×812** (Mobile) | Extra-large (200%) | `32px` | Scales proportionally (`200%`) | None (`overflowingBtns=[]`) | **Passed** |
| **390×844** (Mobile) | Standard | `16px` | `h1` `24px`, `h2` `20.5–20.8px`, `.btn` `16px` | None (`maxBtnRight=363px` in `375px`) | **Passed** |
| **430×932** (Large mobile) | Standard | `16px` | `h1` `24px`, `h2` `20.5–20.8px`, `.btn` `16px` | None (`maxBtnRight=403px` in `415px`) | **Passed** |
| **768×1024** (Tablet) | Standard | `18px` | 2-column card grid, `h1` `27px`, `h2` `~23px` | None (`maxBtnRight=735px` in `753px`) | **Passed** |
| **1280×800** (Desktop) | Standard | `18px` | 3-column card grid, `h1` `27px`, `h2` `~23px` | None (`maxBtnRight=1164.5px` in `1265px`) | **Passed** |
| **1280×800** (Desktop) | Extra-large (200%) | `36px` | Scales proportionally (`200%`) | None (`overflowingBtns=[]`) | **Passed** |

Additional end-to-end browser flows verified:
- **Home uncluttered**: Strictly 5 post-operative navigation cards (`preOpOnHomeCount: 0`).
- **Recovery guidance → `I19`**: `"Before your surgery"` card (`data-testid="pre-op-guidance-card"`) opens `"Preparing for your cataract surgery"` with all 5 points, closing disclaimer, NHS & Moorfields links, `Read aloud` button, and follow-ups.
- **Fasting/medication follow-up**: Clicking `"Can I eat before my operation?"` renders the dedicated pre-op fasting/medication response without triggering post-op schedules or checklists.
- **Urgent override**: Mixed pre-op + urgent query (`"My operation is tomorrow and I suddenly lost vision and have severe pain"`) immediately triggers `I16` urgent escalation.
- **Regression**: Soft light / Dark / Black & white display modes, `My recovery today` self-reported dose confirmation modal, and `Settings → Reset demonstration data` all passed.

---

## 4. Outstanding Technical Limitations & Manual Validation Required

- **Physical Mobile Virtual Keyboards (iOS Safari / Android Chrome):** Simulated browser viewports cannot replicate real OS virtual keyboard resizing (`visualViewport`) or autofill bars; on-device testing on iOS and Android smartphones is required to confirm the question input and Send button stay unobstructed when typing.
- **Browser Reminders When Closed:** Browser-based medication reminders rely on the browser tab remaining open and do not provide guaranteed background push notifications; phone alarms or downloaded `.ics` calendar files are recommended as reliable alternatives.
- **Real-Device Speech APIs (`en-GB`):** `SpeechSynthesis` voice quality and `SpeechRecognition` microphone accuracy vary significantly across browsers and devices (for example, Firefox lacks `SpeechRecognition`); real-device testing is required.
- **Assistive Technology & Formal WCAG 2.2 AA Audit:** Automated and visual checks do not replace live screen-reader testing (NVDA, JAWS, VoiceOver, TalkBack) or a formal independent WCAG 2.2 AA/AAA audit.
- **Clinical Governance & Patient Usability Testing:** Content in [en-GB.json](file:///home/antigravity/cataractcare/src/content/locales/en-GB.json) is grounded in verified NHS, Moorfields, DVLA, and W3C sources, but has not undergone formal clinical sign-off or structured usability testing with older adults recovering from cataract surgery.
