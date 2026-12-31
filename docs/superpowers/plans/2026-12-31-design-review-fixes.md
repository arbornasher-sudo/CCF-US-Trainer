# Design Review Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the trainer say only what it knows, give the ultrasound image more room, and repair keyboard and screen-reader use.

**Architecture:** Guidance and scoring decisions move out of the render code into small pure functions in a new `app/coach.js`, which Node can test in milliseconds. `app.js` keeps the DOM work and calls them. Layout changes are CSS plus one moved element.

**Tech Stack:** Plain JavaScript globals, CSS, WebGL2, Playwright checks. No build step.

**Spec:** [`docs/design/2026-12-31-design-review.md`](../../design/2026-12-31-design-review.md). "F1" below means finding 1 there.

## Global Constraints

- No build step and no runtime dependencies. Scripts are plain globals in the order listed in `index.html`.
- Drags must not jitter. Never feed a value recomputed from the probe's position back into where the drag lands.
- Keep every probe and needle gesture listed in `AGENTS.md` rule 2.
- Reduced motion: every animation is off or instant.
- Everything fits and works at 390 px wide.
- Never edit `anat*.js` or `body.js`.
- Interface text: short sentences, plain words, British spelling.
- Keep the training-aid footer. Never claim the app is validated.
- Every clinical number needs a source. Do not invent one. List unsure items in `REVIEW` in `content.js`.
- After a visual change, take screenshots and look at them.
- `tests/run-all.js` treats `FAIL`, `ERR` or `TIMEOUT` anywhere in the output as a failure.

**Baseline (2026-12-31, before any change):** `viewer.js` fails. See Task 1. The other 28 jobs pass.

## Review Focus

1. A second mistake after the first was corrected, for example the same nerve touched twice: it must be reported again. Today it is silent. (Task 2)
2. An existing learner's saved record (`ust1`) that has none of the new fields: it must open without errors and keep its finished lessons. (Task 4)
3. New patient or a new lesson while a mistake banner is showing: the banner must go. (Task 2)
4. Changing window in FAST or RUSH (`moveTo`): the heart rate must stay with the patient. (Task 3)
5. Focus when the focused control no longer exists after a redraw: it must land on the panel heading, not on the page. (Task 7)

## Suggested pull requests

| PR | Tasks | Why together | Clinician check |
|---|---|---|---|
| 1. Trust | 1 to 4 | What the app claims | Yes: Tasks 2 and 3 |
| 2. Room for the image | 5, 6 | Same CSS | No |
| 3. Keyboard and screen reader | 7 | Independent | No |
| 4. Tidy and cover | 8, 9 | Low risk, touches many lines | No |

## Files

| File | Change |
|---|---|
| `app/coach.js` | **New.** Pure decisions: tip wording, highlighted action, mistakes, lesson result, next advice |
| `app/app.js` | Calls `coach.js`; shows mistakes; progress; focus |
| `app/scenes.js` | `hr` on trauma and shock patients |
| `app/content.js` | `begin` offsets; position-neutral tips; `REVIEW` entries |
| `app/index.html`, `app/style.css`, `app/sw.js` | Markup, layout, cached file list |
| `app/patient.js` | Tip label wording; labels keep clear of the camera buttons |
| `tests/coach.js` | **New.** Node only |
| `tests/needle-safety.js`, `tests/vitals.js`, `tests/progress.js`, `tests/frame.js`, `tests/keyboard.js`, `tests/new-lessons.js` | **New.** Browser checks |

---

### Task 1: Get the checks green, add `coach.js`

**Files:** Create `app/coach.js`, `tests/coach.js`. Modify `app/index.html`, `app/sw.js`, `tests/viewer.js:29`, `tests/run-all.js`.

**Interfaces — produces** (plain `function` declarations, no DOM, no `sim`):
- `tipState({plane, crossing, seen}) → {state:'seen'|'shaft'|'off', text}`. `plane` is `'in'|'out'`. `crossing` is what `needleCrossing()` returns, or null.
- `primaryAction({exam, step, wire, confirmed, fault, inTarget, inVessel, len, press, tip}) → 'fwd'|'back'|'out'|'wire'|'confirm'|null`. `fault` is a fault or null, `tip` is a `tipState().state`.
- `newFault(kind, len, name) → {kind, len, short, text}`. `kind` is `'lung'|'art'|'post'|'nerve'|'hard'`.
- `faultDone(fault, {len, inTarget}) → boolean`
- `worstFault(faults) → fault|null`, in the order lung, art, post, nerve, hard.
- `tally(stats) → string`

- [ ] **Step 1: Repair `viewer.js`.** On a 390 px screen `#tint` is now behind the Scanner tab. Before line 29's taps add `await p.tap('[data-mtab=scanner]')`.
- [ ] **Step 2:** Run `cd tests && node run-all.js viewer`. Expected: `PASS viewer.js`. If a later line fails for the same reason, open the matching tab there too. Do not remove a check.
- [ ] **Step 3: Write `tests/coach.js`.**

```js
const assert=require('node:assert/strict'),vm=require('vm'),fs=require('fs'),path=require('path');
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../app/coach.js'),'utf8'));
const out=c=>tipState({plane:'out',crossing:c,seen:false}), inn=s=>tipState({plane:'in',crossing:null,seen:s});
assert.equal(out(null).state,'off'); assert.equal(out({inSeg:false,past:0}).state,'off');
assert.equal(out({inSeg:true,past:.16}).state,'seen'); assert.equal(out({inSeg:true,past:.17}).state,'shaft');
assert.match(out({inSeg:true,past:2.1}).text,/21 mm deeper/);
assert.equal(inn(true).state,'seen'); assert.equal(inn(false).state,'off');
for(const t of[out(null),out({inSeg:true,past:0}),out({inSeg:true,past:1}),inn(true),inn(false)]) assert.doesNotMatch(t.text,/safe/i);

const base={exam:false,step:3,wire:false,confirmed:false,fault:null,inTarget:false,inVessel:false,len:1,press:0,tip:'seen'},act=o=>primaryAction({...base,...o});
assert.equal(act({}),'fwd');
assert.equal(act({tip:'shaft'}),null); assert.equal(act({tip:'off'}),null);
assert.equal(act({step:0,len:0}),null); assert.equal(act({step:1,len:0}),null);
assert.equal(act({step:2,len:0,tip:'off'}),'fwd'); assert.equal(act({step:2,len:0,press:.5}),null);
assert.equal(act({inTarget:true,inVessel:true}),'wire'); assert.equal(act({inVessel:true}),null);
assert.equal(act({wire:true}),'confirm'); assert.equal(act({wire:true,confirmed:true}),null);
for(const k of['lung','art']) assert.equal(act({fault:newFault(k,3,'Carotid artery')}),'out');
for(const k of['post','nerve','hard']) assert.equal(act({fault:newFault(k,3,'bone')}),'back');
assert.equal(act({exam:true}),null); assert.equal(act({exam:true,fault:newFault('lung',3)}),null);

const done=(k,len,inTarget=false)=>faultDone(newFault(k,3,'x'),{len,inTarget});
assert.equal(done('lung',.1),false); assert.equal(done('lung',.04),true); assert.equal(done('art',1),false); assert.equal(done('art',0),true);
assert.equal(done('nerve',2.8),false); assert.equal(done('nerve',2.7),true); assert.equal(done('hard',2.7),true);
assert.equal(done('post',2.5),false); assert.equal(done('post',2.5,true),true); assert.equal(done('post',0),true);
assert.equal(worstFault([newFault('post',2),newFault('lung',3)]).kind,'lung'); assert.equal(worstFault([]),null);
assert.equal(tally({lung:0,art:0,post:0,nerve:0,bone:0}),'');
assert.equal(tally({lung:1,art:2,post:0,nerve:0,bone:0}),'This attempt: pleura punctured once, artery punctured 2 times.');
console.log('coach ok');
```

- [ ] **Step 4:** Add `['coach.js','',['coach ok']]` to `jobs`. Run `node run-all.js coach`. Expected: FAIL, no such file.
- [ ] **Step 5: Implement `app/coach.js`.** Exact copy:

| Key | Text |
|---|---|
| `seen` | Tip in view. Check what lies ahead of it. |
| `shaft` | You are seeing the shaft. The tip is {n} mm deeper. Slide the probe ahead. |
| `off`, out of plane | Tip not in the beam. Slide or fan the probe toward the needle. |
| `off`, in plane | Tip not in view. Stop, then fan or slide the probe until you see it. |
| fault `short` | Pleura crossed · Wrong artery · Through the back wall · Touching a nerve · Hit {name} |
| fault `text` | The wording now in the matching `touch()` toast (`app.js:77-83`), moved here unchanged so the two cannot drift |
| `tally` | "This attempt: " + parts joined by ", " + "." Parts: pleura punctured, artery punctured, back wall punctured, nerve touched, bone or windpipe hit. Count: "once", or "{n} times" |

`faultDone`: lung and art clear at `len<.05`. Nerve and hard clear once pulled back .3 cm (the redirection threshold already in `moveNeedle`). Post clears when blood returns, or at the skin. Compare lengths with a 1e-9 tolerance.
- [ ] **Step 6:** Load `coach.js` before `patient.js` in `index.html`. Add it to `ASSETS` in `sw.js` and set `CACHE='ust-v3'`.
- [ ] **Step 7:** Run `node run-all.js coach`. Expected: PASS.
- [ ] **Step 8:** Commit: `test: repair viewer check; add coach decisions`

---

### Task 2: Needle guidance that never over-claims (F1, F2, F13)

**Files:** Modify `app/app.js` (`touch` 76, `moveNeedle` 95, `needleState` 102, `syncMobDock` 262, tip pill 631, `syringe` 660), `app/index.html` (needle panel), `app/patient.js:311-329`, `app/style.css`, `app/content.js` (`REVIEW`). Create `tests/needle-safety.js`.

**Interfaces:**
- Consumes: everything from Task 1.
- Produces: `sim.needle.faults: fault[]`. `needleGuide() → {tip, fault, action}` in `app.js`, the only source for the desktop buttons, the phone dock, `#tipCoach` and the image pill. `__t.guide` returns it.
- New elements in `#needle`, directly under `#syringe`: `<p id="fault" hidden></p>` and `<p id="tally" hidden></p>`. Neither is a live region, because the toast already announces the mistake.

- [ ] **Step 1: Write `tests/needle-safety.js`** on `#subclavianshort` at 1300×800. Reuse the pleura set-up from `layout.js` (pose `{x:.4,y:-.26,rot:-70}`, angle 60, advance by .05 until `stats.lung`). Helper `hot()` returns the ids with class `hot` among `back1, fwd1, out, wire, confirm` that are not hidden.

```js
// step 1, needle at the skin
assert.deepEqual(await hot(),[]);
// after the pleura is crossed
assert.deepEqual(await hot(),['out']);
assert.match(await txt('#fault'),/pleura/i);
assert.doesNotMatch(await txt('#needle'),/safe/i);
await p.waitForTimeout(6000);                       // longer than the 5.2 s toast
assert.equal(await p.isVisible('#fault'),true);
await p.evaluate(()=>__t.moveNeedle(0));
assert.equal(await p.isVisible('#fault'),false);
assert.match(await txt('#tally'),/pleura punctured once/);
// Review Focus 3: a new patient clears both
await p.click('#newpt');
assert.equal(await p.isVisible('#tally'),false);
```

Then on `#ij`:
- Put the needle 21 mm past the beam. `__t.guide.tip.state` is `'shaft'` and `hot()` is `[]`.
- Review Focus 1: touch the vagus nerve (`mod.nerves[0]`), pull back .4 cm, advance again. `stats.nerve` is `2`. Do the same for the back wall: `stats.post` is `2`.
- At 390×844 with step 0, no `#mobDock .hot`.
- In Test mode with the tip in view, `hot()` is `[]`.

Print `needle safety ok`.
- [ ] **Step 2:** Add the job. Run `node run-all.js needle-safety`. Expected: FAIL on the first `hot()`, which is `['fwd1']` today.
- [ ] **Step 3: Implement.** `touch()` pushes `newFault(...)` beside each toast and uses its `text`. `needleState()` drops faults where `faultDone` is true. When one is dropped, also make the mistake reportable again: delete its `n.ev` key (nerve, hard), or set `n.in[i]` from `'through'` to `'in'` (post).
- [ ] **Step 4:** Point `syringe()`, `syncMobDock()` and the pill at `needleGuide()`. With a fault, the pill shows `fault.short`, so phone users see it on the image. Test mode hides the tip coach and all highlights but still shows `#fault` and `#tally`, because those mistakes are already announced there.
- [ ] **Step 5:** In `patient.js`, use the same words as `coach.js`: "Tip in view" and "Tip not in the beam". Remove "Tip in beam" and "Tip off beam".
- [ ] **Step 6:** Style `#fault` with `--bad` and the warning icon, and `#tally` as muted 12 px text. Check at 390 px.
- [ ] **Step 7:** Add to `REVIEW`: `['Needle mistakes','The app asks for full withdrawal after a pleura or artery puncture, and a 3 mm pull-back after touching bone or a nerve. These are teaching simplifications. Check them against your own practice.']`
- [ ] **Step 8:** Run `node run-all.js needle` and `node run-all.js "lesson.js"`. Expected: PASS. `grep -rn "safe to" app/app.js app/coach.js` finds nothing.
- [ ] **Step 9:** Commit: `fix: needle coach no longer says an advance is safe`

---

### Task 3: One heart rate per patient (F6)

**Files:** Modify `app/scenes.js` (`SHOCKS`, `TRAUMA`), `app/sim.js:6` (`load`), `app/app.js` (117, 233, 235, 236). Create `tests/vitals.js`.

**Interfaces — produces:** optional `hr:number` on `TRAUMA` and `SHOCKS` entries. `patientHeart(key, hr) → {...HEARTS[key], hr: hr ?? HEARTS[key].hr}` in `scenes.js`.

- [ ] **Step 1: Write `tests/vitals.js`.** For every entry in `HEARTS`, `TRAUMA` and `SHOCKS` whose `vignette` matches `/HR (\d+)/`, `hr` equals that number. In the browser, on `#fast` and `#rush`, choose each patient in `#pat` and check `__t.sim.heart.hr` against the vignette. Review Focus 4: on `#rush` choose `sepsis`, click `[data-win=lung]`, then `[data-win=heart]`, and `sim.heart.hr` is still `116`. On `#fast` choose `liver`, go to the pelvis window and back to the heart, and it is still `116`. Print `vitals ok`.
- [ ] **Step 2:** Add the job and run it. Expected: FAIL at `TRAUMA.neg`.
- [ ] **Step 3: Implement.** Copy each number from its own vignette. `TRAUMA`: neg 82, liver 116, spleen 120, pelvic 110, heart 128. `SHOCKS`: hypo 122, cardio 104, pe 118, tamp 128, ptx 132, sepsis 116. `TRAUMA.chest` and `TRAUMA.ptx` state no rate, so they get no `hr`. Do not invent one: list them in `REVIEW`. Use `patientHeart` in all five places. `Sim.load` matters most: it resets the heart each time a FAST window changes. For RUSH the shock patient's rate wins over the trauma patient's.
- [ ] **Step 4:** Run `node run-all.js vitals`, `node run-all.js fast-lesson` and `node run-all.js "lesson.js fluid"`. Expected: PASS. The fluid check covers the VTI, which depends on heart rate.
- [ ] **Step 5:** Commit: `fix: patient story and scanner show the same heart rate`

---

### Task 4: Honest progress (F3, F4, F5, F11, F12, F28)

**Files:** Modify `app/content.js` (three modules), `app/coach.js`, `app/app.js` (`load` 116, `picker` 123, `csv` 192, `progress` 198, `lesson` 245, `advance` 258, exam toggle 375, clicks 383), `tests/lesson.js`. Create `tests/progress.js`.

**Interfaces — produces:**
- `begin:{x?,y?,rot?}` on a module: an offset added to the start pose in `load()`.
- `lessonResult({skips, wrong}) → 'done'|'viewed'` and `nextAdvice({modules, done, lines}) → string` in `coach.js`.
- `saved.viewed: {[id]:1}`, added to the defaults on `app.js:4`. `saved.done` keeps its meaning and is never removed by a later, weaker run.
- New log record `{viewed:1, skips:n, s}`.

- [ ] **Step 1: Write `tests/progress.js`.**
  - For every module: load it, wait 40 drawn frames with no input, and `__t.step` is `0`.
  - Skip all `ij` steps, answer wrongly: `#next` is absent and a "Try again" button is shown. Answer rightly, continue: `saved.done.ij` is unset and `saved.viewed.ij` is `1`. The progress row reads "Viewed".
  - Finish `basics` without skipping: `saved.done.basics` is `1`.
  - Review Focus 2: start with `localStorage.ust1='{"done":{"ij":1},"streak":{},"log":[]}'`. The page opens without errors and Progress shows `ij` as "Yes".
  - New learner: `.focus-tip` contains "Machine and probe basics" and not "RUSH".
  - `#info` text never matches `/readiness|mastered/i`.
  - Test mode: with `step>0`, one click changes nothing and the button reads "Restart in Test mode?". The second click switches. The same going back, with "Leave and restart?".
  - "Clear record" also empties `saved.far` and `saved.viewed`.

  Print `progress ok`.
- [ ] **Step 2:** Run it. Expected: FAIL on `basics`, step 1 without input.
- [ ] **Step 3: Start three lessons off target.** Tried in the live page: with these offsets step 1 stays open. `basics` `begin:{x:1.4}`. `subclavianshort` `begin:{x:.8,rot:-20}`. `lung` `begin:{y:-1.5,rot:30}`. (Turning `subclavianshort` by 30° alone was not enough.)
- [ ] **Step 4:** `tests/lesson.js` relied on the free step in `basics` and `lung`. Add the missing move: set `sim.pose` to `SCENES[mod.scene].pose` before the first `st()`.
- [ ] **Step 5: Implement results and retry.** `advance(true)` counts a skip. A wrong answer keeps `why` hidden, marks the choice, and shows "Try again". The right answer shows `why` and Continue. A wrong first answer that is then corrected still counts as finished. The end card reads "Lesson finished", or "Lesson viewed" with "You skipped {n} steps. Do them to finish the lesson."
- [ ] **Step 6: Implement advice.** Order: artery punctures, back-wall punctures, tip in view below 65% (as now), then the first lesson in `MODULES` order that is not done ("Next: {title}."), then "All lessons finished. Keep in practice with mystery patients in Test mode." The dialog title becomes "Your progress". The tour message becomes "Tour done. You have tried every probe grip."
- [ ] **Step 7: CSV.** Add a last column, "Skipped steps". Result is "Viewed" for a viewed record. Keep the existing columns in place, because educators may already import them.
- [ ] **Step 8: Reached step.** The picker reads "Reached step {n} of {N}". In lessons where `kind!=='line'`, step 1 offers "Continue from step {n}", which calls `load(id, far)`. Needle lessons do not, because needle and wire positions are not saved.
- [ ] **Step 9:** Use "lesson" everywhere ("Module complete", "another module"). The last step reads "Check question" until reached.
- [ ] **Step 10:** Run `node run-all.js progress` and `node run-all.js lesson`. Expected: PASS.
- [ ] **Step 11:** Commit: `fix: finished means finished; advice follows the lesson order`

---

### Task 5: The image stays in view on phones and short windows (F7, F19)

**Files:** Modify `app/style.css` (693-735), `app/index.html`. Create `tests/frame.js`.

- [ ] **Step 1: Write `tests/frame.js`, phone part.** At 390×844 on `#ij`, for each of the three tabs: scroll to the end. `#stage` top is `0`, its bottom is at most `300`, and `document.documentElement.scrollWidth` is `390`. At 844×390, and at 720×450: `#scan` does not scroll by itself (`scrollHeight<=clientHeight+1`), and the `.steps li.now` top is at most `900`. At 820×1180: the bottom of `.steps li.now` is at most `1180`.
- [ ] **Step 2:** Run it. Expected: FAIL, stage top is about `-443`.
- [ ] **Step 3: Phone.** `#scan{display:contents}` inside the 640 px block. This drops the section from the box tree, so move its name to the image: `#stage` gets `role="region"` and `aria-label="Ultrasound screen"`. Check that `#scan`'s own background and border are not needed there.
- [ ] **Step 4: Tablet and short windows.** Between 641 and 1180 px, `#lesson` comes first in column 2 and `#probe` second, using `grid-row`. Keep the DOM order as it is and check that Tab order still reads sensibly. If it does not, swap the sections in `index.html` instead. Under `max-height:500px`, `#scan` gets `max-height:none; overflow:visible` and the footer goes on one line.
- [ ] **Step 5:** Run `node run-all.js frame`, `layout` and `touch`. Expected: PASS. Look at screenshots at 390×844 (three tabs, scrolled), 820×1180 and 844×390.
- [ ] **Step 6:** Commit: `fix: ultrasound image stays on screen while scrolling`

---

### Task 6: A bigger image on laptops (F8, F20)

**Files:** Modify `app/index.html`, `app/style.css` (204-206, 299, 344-370, 409, 757-764), `app/patient.js` (labels, 311-329), `app/content.js` (nine tips). Test: `tests/frame.js`.

Tried in the live page on 2026-12-31, image size in CSS pixels:

| Window, lesson | Before | After |
|---|---|---|
| 1280×720, `ij` | 265×279 | 391×412 |
| 1366×768, `ij` | 389×409 | 437×460 |

- [ ] **Step 1: Add to `tests/frame.js`.** Image width from `sim.toPx(0,0)` to `sim.toPx(1,0)`, divided by the canvas pixel ratio. On `ij`: at least `380` at 1280×720 and `425` at 1366×768. With `#tuneBtn` pressed at 1440×900, the `#tuning` box does not overlap `#stage`.
- [ ] **Step 2:** Run it. Expected: FAIL, `265`.
- [ ] **Step 3: Move `#patients`** into `#probe`, straight after `.pose-bar`, at every width. On phones it then belongs to the Probe tab, so delete the two `#patients` tab rules (`style.css:758` and `763`). Remove its bar background and border.
- [ ] **Step 4: Fix the directions.** Nine texts in `content.js` say "below the image" or "under the image". Take the position out: "The patient list is below the image." becomes "Use the Patient list.", and "Press Right flank under the image." becomes "Press Right flank." In the bladder step, "Save W or Save D" becomes "Log W or Log D", to match the buttons. `grep -nE "(below|under) the image" app/content.js` must find nothing.
- [ ] **Step 5: Camera buttons over the 3D view.** Move `.cam-row` into `#mapbox`, bottom **right**. The cutaway callouts already dock bottom left. Keep 3D body labels out of the bottom 44 px, because "Abdomen" ended up behind the buttons in the trial. On phones leave the row below the 3D view.
- [ ] **Step 6: One row of keys.** Between 520 and 640 px of container width, `.keys` stays on one line: `.seg{flex:3 1 170px}`, buttons `flex:1 1 50px` with the icon above the word. Below 520 px keep the grid.
- [ ] **Step 7: Tuning.** From 1181 px, `#tuning` opens over the 3D view: `position:fixed`, placed over `#probe`'s box, at most 398 px wide with one column. Below 1181 px leave it as it is. Escape and a second press close it, and focus returns to `#tuneBtn`.
- [ ] **Step 8:** Run `node run-all.js frame`, `layout`, `drag`, `lesson.js` and `fast-lesson`. Expected: PASS. Look at `ij`, `heart` and `fast` at 1280×720, 1366×768, 1440×900 and 390×844. The needle panel overflows about 45 px more than before on laptops. Check that Thread wire can still be reached.
- [ ] **Step 9:** Commit: `feat: larger ultrasound image on laptops`

---

### Task 7: Keyboard and screen reader (F9, F10, F14 to F18)

**Files:** Modify `app/app.js` (10, 198, 245, 258, `patients`, `caseBox`, `quizBox`), `app/index.html`, `app/style.css`. Create `tests/keyboard.js`.

**Interfaces — produces:** `redraw(el, html, fallback)`. It sets `innerHTML`. If focus was inside `el`, it refocuses the element with the same `id` or `data-*` pair. If that is gone, disabled or hidden, it focuses `fallback`. Used by `lesson`, `patients`, `caseBox` and `quizBox`. It must not scroll or take focus that was elsewhere.

- [ ] **Step 1: Write `tests/keyboard.js`**, using only the keyboard after load. After each of Skip, an answer, Continue, New patient, a mystery answer and Try again: `document.activeElement` is not `body`, and is visible.
  - Review Focus 5: after the last Skip removes `#skip`, focus is on the lesson `h2`.
  - With focus on `#map`, a step completing leaves focus on `#map`.
  - Tab reaches a button in every Progress row, and Enter opens that lesson.
  - Phone tabs: Right arrow moves and selects. Each tab's `aria-controls` names an existing `role="tabpanel"`.
  - For every visible button with an `aria-label` and text, the name contains the text, ignoring case.
  - `#toast` after a step reads "Step done. Next: {step text}".
  - `.tgc` box height is at least `24`.

  Print `keyboard ok`.
- [ ] **Step 2:** Run it. Expected: FAIL, active element is `body` after Skip.
- [ ] **Step 3: Implement.** The lesson `h2` gets `tabindex="-1"` and is the fallback. Progress rows get `<button data-go>` in the first cell, and the row click stays. `#keysBtn` is named "Keys and shortcuts" and `#quiz` "Name it: name structures". `#ov` and `#map` get `role="application"` and `aria-roledescription` ("ultrasound image", "3D body map").
- [ ] **Step 4:** Tabs: `#probe` and `#lesson` are panels. The Scanner tab controls `#bar`. Set panel roles only at 640 px and below, through `setMTab` and a `matchMedia` listener, so desktop keeps its named sections.
- [ ] **Step 5:** Run `node run-all.js keyboard`, `touch` and `lesson`. Expected: PASS.
- [ ] **Step 6:** Commit: `fix: focus stays put; progress rows, tabs and names work without a mouse`

---

### Task 8: One set of sizes and colours (F21, F22, F24 to F27, F29)

**Files:** Modify `app/style.css`, `app/app.js` (`picker`, `patients`, badge), `app/content.js` (group names). Test: `tests/coach.js`.

- [ ] **Step 1: Add a style check to `tests/coach.js`.** Every `font-size:` in `style.css` uses `var(--t-*)`. Every `min-height` between 24 and 56 px uses `var(--h-*)`. Outside `:root` there are at most `40` hex colours.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3: Tokens.** Map each old size to the nearest:

| Token | Value | Replaces |
|---|---|---|
| `--t-xs` | 12px | 10.5, 11, 11.5, 12 |
| `--t-sm` | 13px | 12.5, 13, 13.5 |
| `--t-md` | 14px | 14, 14.5 |
| `--t-lg` | 16px | 15, 15.5, 16 |
| `--t-xl` | 18px | 18, 19 |
| `--t-2xl` | 20px | 20 |
| `--h-sm` | 32px | 24 to 33 |
| `--h-md` | 38px | 36 to 42 |
| `--h-lg` | 44px | 44 to 56, and every phone control |

- [ ] **Step 4: Orange.** `--prep` stays for the current step, the main button, the probe marker and needle handles. Freeze, Test mode, Measure and the cine bar use `--cyan` when on. View match uses `--teal`. Calipers stay as they are, because they must stand out on grey.
- [ ] **Step 5: Tidy.** Baseline-align `.knobs` outputs. Put the pressed bar on the bottom edge of `.keys` buttons. Merge "Trauma" and "Trauma & shock" into "Trauma and shock", in `content.js` and in the `cols` list in `picker()`. In case mode the button reads "Another mystery patient". The Test mode badge goes bottom left and reads "Test mode · Image labels and hints off".
- [ ] **Step 6:** Run `node run-all.js`. Expected: `All passed.` Compare before and after screenshots of the seven window sizes in the review. No text may be cut off. Check again that no text contrast is below 4.5:1.
- [ ] **Step 7:** Commit: `style: one scale for text, controls and colour`

---

### Task 9: Cover the newer lessons (F23)

**Files:** Create `tests/new-lessons.js`. Modify `tests/run-all.js`, `AGENTS.md`.

- [ ] **Step 1:** `piv` is a needle lesson: add `['lesson.js','piv',line]` and run it.
- [ ] **Step 2: Write `tests/new-lessons.js <id>`** for `dvt`, `bladder`, `aorta` and `rush`. Use the real controls for patient, window and buttons, and set only `sim.pose`, `press` and `depth` directly, as `fast-lesson.js` does. Each step must complete by its own `ok`. Print `END {n} of {n}`. Add one job per lesson.
- [ ] **Step 3:** If a step cannot be completed, that is a bug in the lesson. Fix it if the cause is code. If it is a threshold or teaching text, list it for the owner and do not change it.
- [ ] **Step 4: Update `AGENTS.md`.** Seventeen lessons, with the five new ids. Add `coach.js` to the folder map and the new checks to "Test it". Remove the "Save image button is hidden outside Claude" limit, which is no longer true. Add the rule: "The app never says an action is safe. It says what can be seen."
- [ ] **Step 5:** Run `node run-all.js`. Expected: `All passed.`
- [ ] **Step 6:** Commit: `test: cover the five newer lessons; update project notes`

---

## Left out on purpose

- **F30** (paint cost of three small animations): no slow machine has shown a problem.
- **Resuming a needle lesson part-way:** needs the needle, wire and patient saved. Worth its own plan if learners ask for it.
- **Fonts offline:** Barlow falls back to a system font. That is acceptable, and bundling it adds a file and a licence notice.

## Needs a person

1. A clinician should check the wording in Task 1, step 5, the withdrawal rules in Task 2, and the heart rates in Task 3.
2. Try the result on a real phone and with a screen reader. These checks only run in headless Chromium.
