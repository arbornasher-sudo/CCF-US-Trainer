# Design review: Bedside ultrasound trainer

**Maturity level:** L0 (no design system or `DESIGN.md`)
**Passes run:** Visual quality, UX heuristics, accessibility (WCAG 2.1 AA), motion. Design-system compliance was skipped because there is no system to check against.
**Total findings:** 30 (P0: 1, P1: 9, P2: 13, P3: 7)
**Plan:** [`docs/superpowers/plans/2026-12-31-design-review-fixes.md`](../superpowers/plans/2026-12-31-design-review-fixes.md)

**How it was checked.** The running app was driven in headless Chromium with software rendering, at 1440×900, 1366×768, 1280×720, 820×1180, 844×390, 390×844 and 320 px, and at 200% zoom. Each finding below was seen or measured there. It was not tried on a real phone, with a screen reader, or with learners. No clinician took part: items marked **[clinical]** need one.

## What's working

- **Text contrast.** The lowest text contrast measured was 5.5:1, on the heart and jugular lessons with the tuning panel open. AA asks for 4.5:1.
- **Orientation on the image.** The depth ruler, marker dot, probe-orientation icon and medial/lateral labels answer "which way round am I?" without leaving the picture.
- **Mistake messages.** "Artery punctured: … Withdraw and hold pressure." says what happened and what to do. Keep this pattern.
- **The line debrief.** It shows the tip path, not only a score.
- **Reduced motion.** CSS, anime.js and probe glides all respect it.
- **Keyboard and touch basics.** Probe, needle and calipers all work from the keyboard. There is a skip link and visible focus. Phone controls are 44 px, with no sideways scrolling at 390 or 320 px.

## P0: must fix first

| # | Category | Pass | Location | Issue | Effort | Fix |
|---|---|---|---|---|---|---|
| 1 | Unsafe feedback **[clinical]** | UX (H1, H5, H9) | `app.js:668` `syringe()` | In the long-axis subclavian lesson the app said **"In-plane tip visible — safe to advance."** with an orange Forward button when the tip was about 1 mm from the pleura and had already gone through the back wall of the vein. After the pleura was crossed, Forward was still orange. Six seconds later nothing on screen recorded the puncture. The coach only knows that the tip is *visible*, never that it is *safe*. | M | Say only what is known ("Tip in view"). Never say "safe". Highlight Forward only when advancing is the right next action. Keep a mistake on screen until it is corrected. |

## P1: major

| # | Category | Pass | Location | Issue | Effort | Fix |
|---|---|---|---|---|---|---|
| 2 | Conflicting guidance | UX (H4) | `syringe()`, `syncMobDock()` | Forward is orange whenever the tip is outside a vessel: during step 1 "Find the vein", and while the coach says "tip is 21 mm deeper. Slide probe ahead." Desktop and phone. | S | One function decides the highlighted action. |
| 3 | False progress | UX (H1) | `check()`, `load()` | Step 1 completes with no input in 3 of 17 lessons: basics, subclavian short axis and lung. | S | Start those lessons off target, as the heart lesson already does. |
| 4 | False progress | UX (H1) | `advance()`, `progress()` | Skipping every step and answering the question wrongly records "Finished: Yes". An educator reading the CSV cannot tell. There is no second try at the question. | M | Record "Finished" only with no skips and a right answer. Otherwise record "Viewed". Add "Try again". |
| 5 | Misleading advice | UX (H2) | `progress()` | A brand-new learner is told their next milestone is the RUSH capstone. A learner with 1 of 17 lessons done is told "Strong readiness across lessons". This also sits badly beside "not validated". | S | Advice follows the lesson order. Remove "readiness" and "mastered". |
| 6 | Vital signs disagree **[clinical]** | UX (H2) | `scenes.js`, `app.js:117, 233, 235` | The patient story and the scanner show different heart rates in 5 FAST and all 6 RUSH patients. Example: sepsis story HR 116, scanner 70 bpm. FAST: 82/70, 116/70, 120/70, 110/70 and 128/122. | S | Give each patient one heart rate and use it in both places. |
| 7 | Phone monitor scrolls away | Visual, UX (H1) | `style.css:718` | On a phone the ultrasound image is meant to stay at the top. It does not: at the needle controls it is off screen, so the learner advances without seeing the picture. The sticky box is trapped inside `#scan`. | S | `#scan{display:contents}` on phones. Tried in the live page: the image stays put. |
| 8 | Image too small | Visual | `style.css:356`, `patients()` | At 1280×720 the jugular image is 265×279 px, about 8% of the window. The scanner controls take nearly as much height as the image. At 1366×768 it is 389×409 px. | M | One row of scanner keys, patient controls moved to the probe column, camera buttons laid over the 3D view. Tried live: 391×412 px (2.2× the area) and 437×460 px. |
| 9 | Focus lost | A11y (2.4.3) | `lesson()`, `patients()`, `caseBox()`, `quizBox()` | After Skip, an answer, Continue, New patient or a mystery answer, keyboard focus drops to the top of the page. | M | One render helper that puts focus back. |
| 10 | Mouse-only rows | A11y (2.1.1) | `progress()` | Progress rows open lessons on click but cannot be reached from the keyboard. | S | Put a button in the lesson cell. |

## P2: minor

| # | Category | Pass | Location | Issue | Effort | Fix |
|---|---|---|---|---|---|---|
| 11 | Lost work | UX (H3, H5) | `$('exam').onclick` | Leaving Test mode restarts the lesson in one click. Entering it needs a second press that only a short message explains. | S | The same two-press confirm both ways, shown on the button. |
| 12 | Broken promise | UX (H4) | `picker()` | A card says "Step 4 of 7" but opens at step 1. "Clear record" does not clear these numbers either. | S | Say "Reached step 4 of 7". Offer "Continue from step 4" in lessons without a needle. Clear them with the record. |
| 13 | Repeated message | UX (H8) | `overlay()`, `patient.js` | Tip position appears in up to three places with different wording. | S | One source of wording, shown on the image and in the needle panel. |
| 14 | Names differ | A11y (2.5.3) | `#keysBtn`, `#quiz` | Visible "Keys" is named "Keyboard shortcuts", and "Name it" is named "Name structures". Voice control users cannot say what they see. | S | Use the visible words in the name. |
| 15 | Tabs incomplete | A11y (4.1.2) | `#mobTabs` | Phone tabs use tab roles without panels, links to panels or arrow keys. | S | Complete the pattern. |
| 16 | Next step not announced | A11y (4.1.3) | `advance()` | A screen reader hears "Step done" but not the next step. | S | Announce the next step. |
| 17 | Canvas roles | A11y (4.1.2) | `#ov`, `#map` | Focusable canvases have a name but no role. | S | `role="application"` with a role description. |
| 18 | Small sliders | A11y (target size, WCAG 2.2) | `.tgc` | Six gain-by-depth sliders are 20 px high. | S | 24 px. |
| 19 | Step off screen | Visual | `style.css:693` | At 820×1180 the current step is below the fold while half the left column is empty. At 844×390 and 200% zoom the step is about 1,000 px down. | M | Put the lesson first in the right column. Drop the nested scroller on short windows. |
| 20 | Tuning hides the image | UX (H1) | `.tune-pop` | The tuning panel covers the lower 45% of the image being tuned. | M | On desktop, open it over the 3D view. |
| 21 | Orange means too much | Visual `[cross-dim]` | `--prep` | Orange marks the current step, main button, probe marker, needle handles, Freeze, Test mode, view match and calipers. The next action does not stand out. | M | Keep orange for "do this next", the probe marker and the needle. Use the cyan already in the palette for things that are on. |
| 22 | Sizes drift `[systemic]` | Visual | `style.css` | 15 font sizes, 15 control heights and about 120 colours written out by hand. | M | Six text sizes and three control heights as variables. One fix instead of about 80. |
| 23 | Newer lessons untested | Process | `tests/run-all.js`, `AGENTS.md` | 5 of 17 lessons (piv, dvt, bladder, aorta, rush) have no check, and `AGENTS.md` still says twelve lessons. | M | Add checks. Update the file. |

## P3: cosmetic

| # | Category | Pass | Location | Issue | Effort | Fix |
|---|---|---|---|---|---|---|
| 24 | Alignment | Visual | `.knobs` | "0 dB" sits 2 px above its "Gain" label. | S | Align to the baseline. |
| 25 | Pressed state | Visual | `.keys` | The "on" bar touches the Freeze and Tuning icons. | S | Move the bar to the bottom edge. |
| 26 | Picker groups | Visual | `picker()` | "Trauma" and "Trauma & shock" hold one lesson each. | S | Merge them. |
| 27 | Duplicate control | UX (H8) | `patients()` | In case mode, a "Mystery patient" menu sits beside a "Mystery patient" button. | S | The button reads "Another mystery patient". |
| 28 | Mixed words | UX (H4) | `lesson()` | "Module" and "lesson" are both used. The last step is titled "Question" until reached. | S | Always "lesson". "Check question". |
| 29 | Overlaps | Visual | `#toast`, `.exam-badge` | The Test mode message covers the Test mode badge. The badge says labels are off, but 3D body labels stay. | S | Move the badge. Say "Image labels and hints off". |
| 30 | Paint cost | Motion | `artbeat`, `.meter i` | One pulse animates a shadow, and two bars animate width. | S | Leave unless a slow machine shows a problem. The motion itself is useful and calm. |

## Summary

The app looks and feels strong. The image, orientation cues and debrief are better than the interface around them. The main theme is **trust**: in several places the app states more than it knows ("safe", "finished", "strong readiness", a heart rate). Fix those first. The second theme is **giving the image the space it deserves**, on phones and small laptops. Accessibility needs repair rather than a redesign, and the visual work is mostly tidying.
