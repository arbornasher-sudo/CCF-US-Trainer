# Bedside ultrasound trainer: instructions for an AI working on this project

Read this file before you change anything. Exported 2026-12-25.

## What this is

A browser simulator that trains clinicians who are new to bedside ultrasound. The learner moves a virtual probe (and needle) over a 3D patient, and a grey-scale image is computed live from 3D anatomy. No patient scans are used.

The owner's goals, in their own words: "ultrarealistic", to "help with provider onboarding", "as realistic anatomically" as possible, and "the best in its class". They also asked for direct hands-on control of the probe and needle, no jitter while dragging, and steady improvement of graphics, animation and interface.

Seventeen lessons: machine basics; internal jugular, subclavian (long and short axis) and femoral vein lines; radial, axillary and femoral arterial lines; peripheral IV; two-point DVT scan (groin and behind the knee); cardiac views; fluid status; lung; FAST trauma exam; RUSH shock exam; bladder volume; abdominal aorta.

## Run it

    node serve.js            # then open http://localhost:8123/

There is no build step and there are no runtime dependencies. It needs WebGL2 and `DecompressionStream` (any current browser). The Barlow font loads from Google Fonts, with a fallback if offline. Do not open `index.html` by double-clicking; serve it.

Open a lesson directly with its id: `#basics #ij #subclavian #subclavianshort #femoralv #radial #axillary #femorala #heart #fluid #lung #fast #piv #dvt #bladder #aorta #rush`.

## Folder map

| Path | What it holds |
|---|---|
| `app/index.html`, `app/style.css` | Page shell and all styling |
| `app/content.js` | **All teaching text, answers, patient stories and sources.** Lessons are in `MODULES`, mystery cases in `CASES`, needle patients in `PATIENTS`, clinical notes to check in `REVIEW`, references in `SOURCES` |
| `app/scenes.js` | Scene setup (`SCENES`), standard views (`VIEWS`, `FVIEWS`), heart, lung and trauma patients (`HEARTS`, `LUNGS`, `TRAUMA`), physiology over time (`Phys`) |
| `app/shaders.js` | GLSL: tissue textures, one scene function per site, and the image passes |
| `app/engine.js` | WebGL2 setup, unpacking anatomy into 3D textures, running the passes, vector and vessel maths |
| `app/sim.js` | One `Sim` object: machine settings, probe pose, patient, needle, one frame per `tick` |
| `app/patient.js` | 3D patient, gown and drape, landmarks, patient outline, probe, needle, camera, grab handles |
| `app/maps.js` | Flat drawing used if the 3D patient cannot start, plus labels |
| `app/coach.js` | Needle guidance (`tipState`), lesson result (`lessonResult`) and the next lesson to suggest (`nextAdvice`). No page or graphics code, so Node can test it |
| `app/app.js` | Interface: lesson flow, pointer, touch and keyboard input, needle logic, quiz, test mode, progress |
| `app/anat*.js`, `app/body.js` | **Generated data. Never edit by hand.** `anat` needle sites, `anat2` heart, `anat3` lung, `anat4` FAST windows, `anat5` aorta, `body` skin |
| `app/marks.js` | **Generated too.** Skin landmarks over mapped bones, for the gown-off view |
| `app/relief.js` | **Generated too.** How far the neck and chest muscles lift the skin. Used only to shade it |
| `app/t.html` | Bare canvas used by `tests/tools/`. Not part of the product |
| `anatomy-build/` | Scripts that regenerate the data files |
| `tests/` | Browser checks |

Scripts load as plain globals in the order listed in `index.html`. That order matters.

## How the image is made

Passes run in this order: `hit` (first bone or gas on each scan line), `shade` (scatterers, attenuation, flow), `atten` (attenuation along the line), `axial` and `lateral` (blur of the beam), `mcol` (M-mode strip), `show` (scan conversion to the screen).

- They work in beam space: one column per scan line, one row per depth sample.
- Units are centimetres. x and y lie on the skin and z points into the body. In most scenes y points to the head.
- A probe pose is `{x, y, rot, tilt, rock}` in degrees and centimetres. `basisOf()` turns it into axes.
- `ANAT[scene]` holds one structure number per small cube, with `names: [structure, kind, fibre direction]`. Kinds: 0 connective, 1 muscle, 2 tendon, 3 cartilage, 4 bone, and so on; the full list is in the header of `anat.js` and the material code in `shaders.js`. Kinds 10 and 14 to 17 are bowel, bladder wall, kidney cortex, renal pyramid and renal sinus.
- Vessels at the needle sites are mathematical tubes in `SCENES`, so the shader and the needle logic agree. **If you change vessel geometry in GLSL, change its match in `engine.js` too**, and the other way round. `anatomy.js` checks that they agree.
- Nerves in the neck, below the collarbone, in the groin, behind the knee, in the arm, wrist and forearm, and the inguinal ligament, are tubes too: `NERVES` and `LIGAMENT` in `scenes.js`. The image, the Cutaway and the needle logic all read them from there. The neck lessons do not score touching a nerve. The thyroid lobe is `THYROID`, in the same place.
- `MUSCLES` in `scenes.js` lists the muscles the Cutaway draws. Their shape comes from `ANAT`, the same as in the image. Keep those in front of a vessel faint, and never let a muscle's name cover a vessel. An optional fourth value (1 or -1) makes the name run to one side of its point.
- The lungs in the Cutaway come from `lungIn()` in `scenes.js`, or from the scene's lung labels where it has them (`heart`, `subclav`). `lungIn()` reads the same pleura and diaphragm surfaces as the shader, through `wallAt()` in `engine.js`. `APEX` is the top of the lung in the neck. `CAVA` is the vena cava and hepatic vein in the heart scene. The shader gets both as defines, so change them in `scenes.js` only.
- `finish()` in `patient.js` closes and smooths every mapped surface where the mapped box ends. `STOP` ends the neck before the jaw, where the steep skin stretches what lies under it.
- Muscles in `grow.py` keep clear of the vessels, so its `V`, `BEND`, `CEPH`, `WCEPH`, `MEDIAN`, `MUSCULO`, `CORDS`, `ROOTS`, `TIBIAL`, `SAPH` and `THYROID` repeat the shapes in `scenes.js`. Change both, then rebuild.
- An aneurysm is a bulge on the aorta tube: `aortaTubes()` in `scenes.js`, `swell()` in `engine.js` and `vG`, `vH` in the shader.
- The heart uses distance fields that beat in the shader. Lung findings and free fluid are simulated, because the source anatomy has neither.

## The gown and the whole body

- `P3.gown` and the `whole` camera change only what `patient.js` draws. The probe, needle and scan must be the same with the gown on and off; `gown.js` checks this.
- The probe rides on a height field, `s.H`. `bareSkin()` eases the body mesh onto that surface round the site, so the two never part. Keep both modes on the same `s.H`.
- Muscle relief (`relief.js`, `relief()` in the patient shader) changes light and shade only. Never add it to `s.H` or to the mesh, or the probe would ride over it.
- `knee` shows the patient face down: `prone:1` in `SC` turns the whole-body view, the bed, the gown and the small outline. Its `lean` scales how far the scan columns tilt with the round leg, and must match `lean` in `mk.py`.
- The DVT lesson uses two scenes. A step's `on` names its scene and `y` the level the guide leads to. `targets` names the vein to find in each scene, and `dvtVeins()` puts a patient's clot in the scene now open.
- Every scene but the practice block has a frame `f` in `SC` that places it on the body. `toS()` and `toBody()` convert between the two.
- The source skin has two layers. `prep.py` leaves the inner one out of `body.js`, because it pokes through wherever the app bends the skin.
- The arms and the body are separate shells. `join()` makes their edges meet and `weld()` shares the shading there. `lift()` turns a point by where it is, not by which shell it is in, so the shoulder stays closed when the arm moves.
- Keep big flat shapes such as the bed in small pieces. One huge triangle that reaches behind the camera can be drawn over everything.
- The body has no genital detail, because `prep.py` smooths the pelvis. Keep it that way.

## Common changes

- **Teaching text or a threshold:** edit `content.js`. A step is `{t, ok, tip}`, where `ok(sim)` returns true when the learner has done it. Questions are `Q(question, options, rightIndex, why)`.
- **A new patient:** add to `PATIENTS`, `HEARTS`, `LUNGS` or `TRAUMA`, and to `CASES` if it can be a mystery patient.
- **A new scene:** add to `SCENES` and `TISSUE` (scenes.js), `GLSL.scene` (shaders.js), `SC` (patient.js) and `MAP.view`, `MAP.draw` and labels (maps.js). Then add a lesson to `MODULES`.
- **A landmark:** add it to `anatomy-build/marks.py`, run `bash build.sh skin`, then name it in `NEAR` or `FAR` (patient.js). Say where it comes from in `REVIEW`.
- **Anatomy:** edit the script in `anatomy-build/`, then run `bash build.sh needle`, `heart`, `lung`, `fast`, `aorta` or `skin`. It overwrites the matching file in `app/`.

### Rebuilding the anatomy

    cd anatomy-build
    pip install -r requirements.txt
    bash build.sh               # everything, about 3 minutes on 4 cores

The first run downloads the source meshes from GitHub at a fixed commit. A rebuild on 2026-12-25 gave the same content as the files in `app/`. File bytes can differ because gzip stores a time. Main files: `mk.py`, `grow.py` and `pack.py` needle sites; `marks.py` landmarks; `h1.py`, `h2.py` and `hb.py` heart; `lb.py` lung; `fb.py` and `fpack.py` FAST; `ao.py` and `apack.py` aorta; `vox.py` shared code. `lb.py` and `fb.py` reuse a block of code from `hb.py` by reading its text, so keep `def want` and the `idx=json.load` line there.

## Rules that are easy to break

1. **Dragging must not jitter.** Drags run once per drawn frame in `pull()` (app.js) and are eased. Never let a value recomputed from the probe's current position feed back into where the drag lands. `drag-steadiness.js` checks this.
2. **Controls the owner asked for.** Probe: the tail tilts and rocks, the middle slides, the ring or scroll wheel turns, the side grip presses. Needle: the syringe end aims, the middle or scroll wheel advances, the shaft moves the entry point before insertion. Right-click or press and hold opens quick controls. Dragging the background moves the camera.
3. **Reduced motion.** Every animation must be off or instant when the visitor's system asks for reduced motion.
4. **Phones.** Everything must fit and work at 390 px wide.
5. **Slow machines.** 3D breathing runs only on fast machines (`MAP.fast`), because it cut the frame rate badly under software rendering.
6. **Generated files** are only changed through `anatomy-build/`.
7. **Plain wording.** Interface text uses short sentences and plain words, in British spelling, as in the existing lessons.
8. **The app never says an action is safe.** It says what can be seen. The needle messages come only from `tipState()` in `coach.js`.
9. **Text sizes, control heights and colours** come from the tokens at the top of `style.css`. Orange is only for what to do next, the probe marker and the needle. A setting that is on is blue.
10. **Keyboard focus.** Redraw a panel with `redraw()`, and call `refocus()` after hiding a control, so that focus never drops to the top of the page.

## Clinical content

- **No clinician has reviewed this.** Keep the training-aid notice in the footer. Do not claim it is validated.
- Every clinical number needs a source. When sources disagree, say so in `REVIEW`, which appears in the app under Help and sources.
- Do not invent values. If one is a guess, list it in `REVIEW` as needing a check.
- The textbooks in `SOURCES` were used as references only: facts reworded and cited, with no text or figures copied. The PDFs are copyrighted and are not in this folder. Keep to that.

Decided by the owner: teach both subclavian techniques, long and short axis.

Assumed and never confirmed by the owner:
- it runs in a browser, and learners are new to ultrasound
- procedures are on the patient's right side
- the pass marks, and the 3 mm of sideways tip travel that counts as a needle redirection
- the heart is on the right of the screen in the IVC view
- the FAST lesson, which was added while working from the textbooks

## Licences

- **BodyParts3D**, © The Database Center for Life Science, CC BY 4.0: all anatomy. Keep the credits in the data file headers and in the app's sources list.
- **github.com/Yoosseph/pocus-bedside-simulator** is AGPL-3.0. The owner suggested it for ideas. None of its code is used here, and none should be copied in. The build downloads it only for its converted copy of the BodyParts3D meshes.
- No licence has been chosen for this project's own code. Ask the owner before sharing it publicly.

## Test it

    cd tests
    npm run setup            # once: installs Playwright and Chromium
    npm test                 # everything, about 8 to 10 minutes with software rendering
    node run-all.js lesson.js     # only checks whose name contains this text

Run a single check with `node serve.js` running in another terminal, from inside `tests/`: `node lesson.js ij`. Output and screenshots go to `tests/out/`.

- `lesson.js`, `fast-lesson.js` and `new-lessons.js` complete whole lessons, start to finish.
- `coach.js` needs no browser. It checks the needle messages, the lesson results and advice, the wording rules, and the style tokens.
- `needle-safety.js`, `vitals.js` and `progress.js` check needle mistakes, heart rates that match the patient story, and what counts as finished.
- `gown.js` checks that the gown and the whole-body view leave the exam alone, and that Test mode names no landmarks.
- `anatomy.js` checks that the main structures of the groin, back of the knee, collarbone, forearm and aorta sit in their mapped places, and that the picture and the needle logic agree. It also checks the neck, arm, wrist and female pelvis.
- `frame.js` checks the image size and that it stays in view. `keyboard.js` checks focus, names and the phone tabs.
- `probe-drag.js`, `needle-drag.js`, `probe-touch.js` and `needle-touch.js` use the mouse and touch handles.
- `layout.js` and `animation.js` print measurements. Page width must equal the window width.
- `tools/screenshot.js <lesson> <width> <height> - <name>` takes a screenshot. `tools/render.js` draws single ultrasound frames through `t.html`. `tools/find-pose.js` searches for probe positions that show chosen structures.

**The checks prove that things work, not that they look right.** After any visual change, take screenshots and look at them. For anatomy, compare the image with a reference and turn on Show anatomy to see the labels.

`window.__t` exposes the running lesson for checks and debugging, for example `__t.sim.pose` and `__t.step`.

## Known limits

- In the bladder lesson, `bladderShape(ml)` in `scenes.js` sets the size and place of the bladder from the volume in the patient's name, and `bladderView()` gives the matching probe pose. The 3D Cutaway draws the same bladder.
- The uterus, cervix and the fluid behind them come from `WOMB`, `wombShape()` and `wombDist()` in `scenes.js`. The image repeats the same tests in `GLSL.scene.pelvis`, so change both. The female pelvis always has a drawn bladder, because the mapped one leaves no room for a uterus.
- Tested only in headless Chromium with software rendering, at desktop and 390 px. Never tried on a real phone or graphics card.
- One adult male body. The uterus behind the Female pelvis button is modelled by hand. In the axillary lesson the arm is swung out by code, so the shape of the armpit is a guess, and the probe is shown lower on the arm than the level the mapped tissue came from.
- Hand-modelled or adjusted, not mapped: nerves, thyroid, lymph nodes, pleura, inguinal ligament, rectus abdominis, aneurysms, wrist flexor tendon, heart valves, inside of the kidneys, bladder shape.
- Progress is stored in the browser only (`localStorage`, key `ust1`). There are no accounts and no server.

## Ideas not built

More lung pathology; catheter and dilator steps; left-side subclavian; a mapped female pelvis. The owner's first list of topics ended with a comma, so a topic may be missing. Ask them.

## Hosting

The app is the contents of `app/` without `t.html`, as static files on any web host. `vercel.json` and `.vercelignore` set this up on Vercel, which publishes `main`. Keep `framework` as `null`: without it Vercel sees the Python scripts in `anatomy-build/`, treats the project as a Python app and the build fails. Leave Root Directory empty in the Vercel project settings. If it points at `anatomy-build`, the build passes but the site publishes the scripts, not the app. The owner also has a private copy hosted on Claude; changes in this folder do not reach it.
