# CataractCare — Technical Testing Summary

> [!IMPORTANT]
> **Academic Prototype Notice:** This document reports automated technical verification and live browser-based QA across desktop, tablet, and mobile viewports. It does **not** constitute formal clinical validation, NHS/Moorfields approval, WCAG 2.2 AA certification, or real patient usability testing. No user-testing results have been fabricated.

## 1. Summary of Automated & Browser Checks

| Suite / Viewport | Result | Details |
| --- | --- | --- |
| `npm run lint` (`oxlint`) | **Passed** | 0 errors, 0 warnings across 26 files |
| `npm test` (`vitest run`) | **Passed** | 2 test files, 35/35 tests passed (including all 18 clinical intents × 3+ formulations) |
| `npm run build` (`tsc -b && vite build`) | **Passed** | Clean production build, 0 TypeScript errors |
| Browser QA — Desktop (`1280×800`) | **Passed** | Compact toolbar, conversation + input near top, balanced 3-col cards (3 + 2), About section, all 3 display modes, urgent override, checklist + Settings reset, 0 console errors |
| Browser QA — Tablet (`768×1024`) | **Passed** | Balanced 2-col card grid, unobstructed conversation + input, 0 horizontal overflow, 0 console errors |
| Browser QA — Mobile (`375×812`, Standard & 200% `Extra-large`) | **Passed** | 1-col card stack, zero button clipping, zero overlap, zero horizontal overflow, 0 console errors |

---

## 2. Verification Checklist

| Requirement | Method | Status | Evidence & Notes |
| --- | --- | --- | --- |
| **Compact accessibility toolbar & grouped audio controls** | Automated (`app.test.tsx`) + Browser QA | **Passed** | Reduced toolbar vertical footprint (`padding: 6px 0`) without shrinking text; grouped `Read reply` + `Pause`/`Stop`/`Replay` into `.audio-control-cluster`; `Settings` button aligned alongside controls; zero clipping at 200% zoom. |
| **Header & single welcome message** | Automated (`app.test.tsx`) + Browser QA | **Passed** | Logo, product name (`CataractCare`), tagline, `Main menu`, and `I have an urgent concern` preserved in header; repetitive intro hero removed; welcome message appears once (`welcomeMatches: 1`), inside the main conversation area. |
| **Balanced responsive navigation cards** | Browser QA (Desktop / Tablet / Mobile) | **Passed** | 3-column grid on desktop (`1280×800`), 2-column grid on tablet (`768×1024`), 1-column stack on mobile (`375×812`) and 200% zoom with concise descriptions and zero overflow. |
| **Top-of-page conversation & non-obscuring input** | Automated (`app.test.tsx`) + Browser QA | **Passed** | Conversation panel sits at the top of Home with question input, Voice input, and Send attached directly beneath the messages; non-sticky placement avoids obscuring messages or controls; long replies align the top of the new reply into view so older adults start reading from Step 1; individual `Read aloud` buttons and ophthalmologist-informed suggested questions preserved. |
| **Disclaimer, targeted demo notice & About section** | Automated (`app.test.tsx`) + Browser QA | **Passed** | Top academic/clinical safety disclaimer retained; demonstration data warning displays on fictional-data views (`My recovery today`, `My eye drops`, `My follow-up appointment`) without repeating on Home; supplementary project overview, non-affiliation (NHS / Moorfields), and all 8 verified reference links consolidated in [AboutSection.tsx](file:///home/antigravity/cataractcare/src/components/AboutSection.tsx). |
| **All 18 clinical intents & urgent escalation** | Automated (`nlu.test.ts`, `app.test.tsx`) + Browser QA | **Passed** | All 18 intents (54+ English UK formulations + UK phrasing) verified; urgent red flags override routine and multi-concern flows (`I16`); ambiguous symptom caution and exact safe fallback intact. |
| **Medication checklist & demonstration reset** | Automated (`nlu.test.ts`, `app.test.tsx`) + Browser QA | **Passed** | Self-reported confirmation modal, duplicate prevention, `Self-reported` / `Not yet logged` text+icon badges, missing-prescription safeguard, and Settings → Reset demonstration data verified end-to-end. |
| **Display modes (Soft light, Dark, Black & white) & 200% zoom** | Automated (`app.test.tsx`) + Browser QA | **Passed** | All 3 modes preserve warm ivory / deep blue / dark teal / dark / B&W palettes, visible borders, and clear focus rings; 200% enlargement works cleanly across desktop and mobile without clipping or loss of functionality. |
| **English (UK) TTS & Voice recognition** | Automated mocked (`app.test.tsx`) + **Manual needed** | **Passed (unit) / Manual Validation Required** | `en-GB` TTS playback controls and privacy-gated voice recognition with editable transcript review verified in unit tests; real-device audio clarity and microphone accuracy require manual testing. |

---

## 3. Items Requiring Manual Validation

- **Formal WCAG 2.2 AA / AAA Audit:** Independent contrast, target-size, focus-appearance, and 320px/400% browser-zoom verification across all three display modes.
- **Assistive Technologies:** Live testing with NVDA, JAWS, VoiceOver (macOS/iOS), and TalkBack (Android).
- **Real-Device Speech APIs:** Testing `en-GB` `SpeechSynthesis` and microphone `SpeechRecognition` across Chrome, Edge, Safari, iOS, and Android.
- **Clinical Governance & Older-Adult Usability Testing:** Formal clinical sign-off on [en-GB.json](file:///home/antigravity/cataractcare/src/content/locales/en-GB.json) and structured usability testing with older adults recovering from cataract surgery.
