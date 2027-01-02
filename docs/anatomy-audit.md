# Anatomy audit: Bedside ultrasound trainer

**Status:** all ten fixes are done. The tables below describe the app as it was before any fix.
**Not clinically reviewed.** No clinician has checked this audit or the anatomy. It compares the app with one mapped body and with published measurements. It does not validate either.

## What to fix, in suggested order

Ranked by how much each fault could mislead a learner, then by effort. Sizes: S is a few lines, M is one site, L is new mapped anatomy for a site.

| # | Fix | Why it matters | Size |
|---|---|---|---|
| **1** ✓ | **Groin.** Move the inguinal ligament down to its mapped line. Remove three stray vessels. Put iliopsoas under the nerve. Rename the "Groin crease" dot | The ligament is drawn about 2 cm too high, so the image shows 2 cm of artery as below the ligament when it is above it. That is the puncture the lesson warns about | M |
| **2** ✓ | **Forearm IV.** Build the site from the mapped body | The two veins are 1 cm apart and should be about 6. The artery has the wrong name for this level, and the cephalic vein is on the wrong side of it | L |
| **3** ✓ | **Abdominal aorta.** Build the site from the mapped body, then add the aneurysm to it | The aorta never divides, although the lesson says to scan to the bifurcation. The superior mesenteric artery (SMA) never joins the aorta. The Cutaway vessels are kinked and ignore the aneurysm | L |
| **4** ✓ | **Below the clavicle.** Put the vein behind pectoralis major | The vein is drawn inside the muscle, so the layers the needle crosses are wrong | M |
| **5** ✓ | **Pelvis.** Draw the Cutaway bladder at the chosen volume. Show the uterus in the Cutaway. Remove the prostate from the female pelvis. Correct one in-app note | The Cutaway and the image disagree, and the female pelvis contains a prostate | M |
| **6** ✓ | **Neck.** Bring the vein out of sternocleidomastoid, and put the nerve roots between the scalene muscles | The relations used to find the vein and avoid the plexus are wrong | M |
| **7** ✓ | **Muscles in the Cutaway.** Sternocleidomastoid, scalenes, pectoralis major and minor, sartorius, adductor longus, iliopsoas | The Cutaway shows bones and vessels with no muscle between them. Do this after 1, 4 and 6, or it will show their faults | M |
| **8** ✓ | **Vein behind the knee, for the DVT lesson** | Two-point compression includes the popliteal vein [35]. The lesson teaches two points in the groin. This is new content, not a correction | L |
| **9** ✓ | **Arm and wrist.** Move one nerve out of biceps, and move the wrist cephalic vein toward the thumb side | Small position faults away from the target vessel | S |
| **10** ✓ | **Surface and finish.** Muscle relief on the skin, lungs in the Cutaway, ragged jaw edge | Helps orientation. Nothing here is wrong in the ultrasound image | M |

**Nothing in this list is left.** The uncertain points below still need a clinician.

## Fixes 1 to 4, as built

![Before and after fixes 1 to 4](images/anatomy-fixes-1-4.jpg)

| Fix | Now | Checked against |
|---|---|---|
| 1 Groin | The ligament runs from hip point to pubic tubercle and crosses the artery at y +1.05. The artery divides about 3 cm below it. The stray vessels are gone. The nerve lies on iliopsoas, under fascia iliaca | [13, 16, 18] |
| 2 Forearm | Cephalic and basilic veins are 6.9 cm apart across the scan. Radial and ulnar arteries and veins, both bones and the muscles are mapped. The median nerve lies between the finger flexors | [19, 24, 28, 29] |
| 3 Aorta | It divides at y −4.3, level with the navel. The mesenteric artery leaves it near y +5 and diverges toward the feet. Front wall 6.4 cm deep at the navel. Every aneurysm is as wide as its name says, in the image and in the Cutaway | [14, 30 to 33] |
| 4 Below the clavicle | The vein lies behind both pectoral muscles. The cords follow the artery. The cephalic vein joins the axillary vein | [11, 12] |

## Fixes 5 and 6, as built

![Before and after fixes 5 and 6](images/anatomy-fixes-5-6.jpg)

| Fix | Now | Checked against |
|---|---|---|
| 5 Pelvis | The Cutaway draws the bladder at the patient's volume. The uterus has a body and a cervix, 7.3 cm long in all, and shows in both the image and the Cutaway. Free fluid collects behind it. The prostate and seminal vesicles are gone from the female pelvis. The in-app note is corrected | [34] |
| 6 Neck | Sternocleidomastoid lies in front of the jugular vein. The three nerve roots lie between the anterior and middle scalenes, the nearest 1.5 cm deep. The vagus is 2.2 mm². The thyroid lobe is 5 cm long and 1.3 cm front to back in both views. The smeared subclavian artery is gone, and the subclavian vein now meets the jugular | [6, 7, 8] |

Still different from the published figures: the nerve roots are deeper than the 0.9 ± 0.2 cm in [6].

## Fix 7, as built

![Before and after fix 7](images/anatomy-fix-7.jpg)

| Site | Muscles now in the Cutaway |
|---|---|
| Neck | Scalenes, sternocleidomastoid |
| Below the clavicle | Pectoralis minor, pectoralis major |
| Groin | Iliopsoas, adductor longus, sartorius |

Their shape comes from the same mapped tissue as the ultrasound image. They are see-through, so the vessels behind stay in view. A name is left out when it would cover a vessel or another name, and on a phone with the gown on. The arm, forearm and wrist muscles are still not drawn in the Cutaway. Fix 8 added three muscles behind the knee.

## Fix 9, as built

![Before and after fix 9](images/anatomy-fix-9.jpg)

| Part | Now | Checked against |
|---|---|---|
| Musculocutaneous nerve | It runs in the plane between biceps and coracobrachialis, and between biceps and brachialis lower down. It is 5.3 mm², published median 5 | [27, 38, 39] |
| Leftover "Axillary vein" label | Gone. Only the modelled vein is left | Label check |
| Cephalic vein at the wrist | It runs on the thumb side, behind the ridge of the radius, 11 mm from the artery. One study of 52 patients gives 1.4 to 16 mm. It touches no bone or muscle | [19, 40] |
| Median nerve at the wrist | 6.2 mm deep and 7.8 mm². It no longer meets the radius. The bone and muscle under it were lowered by up to 4.4 mm to make room | [23, 24] |
| Finger flexors | Where they cover the nerve, it lies between the superficial and the deep one. Nearer the hand the source has none over the nerve, so none are drawn | Label check |

The Cutaway now draws no vessel or nerve wider than its true size. Before, a vein on the steep side of the wrist was stretched into a ribbon.

Still different from the published figures: the musculocutaneous nerve lies deeper than the artery. Studies mostly find it further toward the front of the arm [39, 41]. Coracobrachialis is small at the level the tissue came from, which leaves no room for that.

## Fix 10, as built

![Before and after fix 10](images/anatomy-fix-10.jpg)

| Part | Now | Checked against |
|---|---|---|
| Muscle edges on the skin | With the gown off, sternocleidomastoid, pectoralis major and the front of deltoid show on the neck and chest. Their place and edges come from the thickness of the mapped muscle under each point of skin. How far they stand out, about 3 mm at most, is set by hand | The mapped muscles |
| Lungs in the Cutaway | Drawn see-through in the neck, below the collarbone, and in the heart, lung and both flank views. They use the surfaces or labels that make the ultrasound image | In the neck, lung and flank views, the pleura in the image and in the Cutaway differ by about 2 mm at most |
| Vena cava under the heart | The Cutaway now shows it, with one hepatic vein, faintly through the liver. It changes size with the patient and the breath | The image, in a normal and a dry patient |
| Ragged edge at the jaw | Gone. It was the top of the neck spine, the hyoid and the jaw, cut off where the skin climbs over the jaw. The neck Cutaway now stops just before that, and every other site ends in a clean face | Pictures of each site |
| Dark specks on the skin | Gone from the chin, shoulder and arm edges. A few faint marks remain in one crease under the chin, from tiny folds in the source skin | Pictures |

The muscle edges change only light and shade. The probe and the needle still rest on the same smooth skin, and the ultrasound image is the same as before.

The lungs in the Cutaway are drawn as after breathing out. They do not change with fluid, collapse or a pneumothorax.

`tests/anatomy.js` checks these points for all ten fixes. What is still a guess is listed in the app under Help and sources.

![Eight views that show the main faults](images/anatomy-audit.jpg)

*Anatomy colours are on. Artery red, vein blue, nerve yellow. In H, the uterus is purple and the prostate orange.*

## Fix 8, as built

![The view behind the knee](images/anatomy-fix-8.jpg)

The DVT lesson now covers both areas of two-point compression: the groin, and behind the knee. It has nine steps, a new patient with a clot in the popliteal vein, and a button for each place. The patient lies face down for the knee view.

| Part | Now | Checked against |
|---|---|---|
| Order from the skin | Tibial nerve, popliteal vein, popliteal artery, bone. The vein overlaps the artery at every level | [45, 49] |
| Popliteal artery | 3.4 cm deep and 6.8 mm wide with its wall | [42, 43] |
| Popliteal vein | 7.2 by 6.6 mm open. One study found 6.4 to 6.8 mm front to back below the middle of the thigh. It divides 3.5 cm below the joint, published 3 to 7 cm | [44, 46] |
| Small saphenous vein | 4 mm wide. It joins 2.7 cm above the skin crease, published 2 to 4 cm | [47, 48] |
| Tibial nerve | 22.6 mm², published 20.8 ± 4.8, and 23.2 in men. Placed by hand between the two veins | [49, 50] |
| Muscles | Hamstrings on both sides above the knee, and the two heads of the calf muscle below it. None touches a vessel | Label check |

What was changed to fit: the mapped vessels lie 4.4 cm deep or more, so they were brought up to the published depth. The back of the shin bone and the muscles on it were lowered by up to 1 cm, and the calf muscles and plantaris were trimmed beside the vessels. The branches below the division have no measured width or angle. All of this is in the in-app `REVIEW` list.

## How this was checked

- **The app:** positions and sizes were read from `app/scenes.js`, `app/shaders.js` and `app/patient.js`. Structure labels were then read back from rendered frames.
- **The mapped body:** sections were cut through the original BodyParts3D parts, and diameters and depths measured. This is one adult man.
- **Published figures:** the numbered sources are at the end. Most were read as abstracts or search extracts, not as full papers. Check a figure in the paper before it goes into the app.
- **Skin, Cutaway and image:** compared for every site, in 24 pictures of the 3D patient and 20 or so ultrasound frames.

**When the mapped body and the published figures disagree, the published range should win for depth and size.** The mapped body is unusual in places. Its femoral artery is 3.8 to 4.6 cm deep, against about 2 cm in the studies. The mapped body is best for what lies next to what.

**Words used in the tables**

- **Mapped:** taken from BodyParts3D.
- **Adjusted:** mapped, then moved, widened or rounded.
- **Hand-modelled:** drawn from a formula.
- **y:** centimetres along the body from the centre of the site. Positive y is toward the head, except in the neck, where it is toward the feet.
- **Depth:** to the centre of the structure, unless the row says otherwise.

---

## Neck: internal jugular

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| Internal jugular vein | Hand-modelled | Size and depth are fine. It sits partly **inside** sternocleidomastoid | App depth 1.7 cm, published 1.50 ± 0.36 [1] and 1.48 ± 0.35 [2]. In the image the muscle wraps the outer and deep sides of the vein (picture G) | **Fix 6.** Thin and move the muscle so that it stays in front of the vein | High: the muscle is the main landmark |
| Common carotid artery | Hand-modelled | Possibly 0.5 cm too close to the midline | Centre at x −0.66. Mapped −0.11. The position varies between people and with head turn [3, 4] | Uncertain. Leave, and list in `REVIEW` | Low |
| External jugular vein | Hand-modelled | Nothing found | Depth 0.33 cm, in the fat layer | None | None |
| Sternocleidomastoid | Adjusted | See the vein. Widening to close gaps pushed it round the vein | The build moves tissue here by up to 5.1 cm in depth toward the chest end | **Fix 6** | High |
| Nerve roots (brachial plexus) | Hand-modelled | They lie at the edge of sternocleidomastoid and the front of the anterior scalene, **not between the scalenes** | They belong between the anterior and middle scalenes, 0.9 ± 0.2 cm deep [6]. App 1.75 to 2.43 cm. Size is plausible: 5.3 mm² against 5.6 to 9.5 [7] | **Fix 6.** Follow the groove between the mapped scalenes | Medium: a hazard drawn in the wrong place |
| Vagus nerve | Hand-modelled | Slightly large | 3.1 mm² against 2.2 mm² [7]. Position between artery and vein is right | Resize with fix 6 | Low |
| Phrenic nerve | Missing | Not shown | It is not in the source either | Leave out, and say so in `REVIEW` | Low |
| Thyroid lobe | Hand-modelled | Overlaps the strap muscles. The image and the Cutaway use different lengths, 5.7 and 4.8 cm | Published lobe 4 to 6 cm long, 1.3 to 1.8 cm front to back [8]. App 1.1 cm front to back | One length for both. Cut the muscle back | Low |
| Subclavian artery | Adjusted | Smeared into a speckled streak at the lower right of the image | Picture G. An effect of the tissue shift | **Fix 6** | Medium: looks like a second vessel |
| Scalenes, strap muscles, windpipe, platysma | Adjusted | Nothing else found | Compared with the source sections | None | None |
| Clavicle, jaw, spine | Mapped | Ragged cut edge at the jaw in the Cutaway | Seen in the picture | **Fix 10** | Low |

## Below the clavicle: subclavian and axillary vein

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| Axillary-subclavian vein | Hand-modelled | Size and depth are fine. It lies **wholly inside pectoralis major** | Vein 1.7 to 2.5 cm deep, muscle 1.4 to 2.5 (picture E). The vessels lie deep to pectoralis major and minor [11, 12]. Published depth 1.95 to 2.49 cm, diameter 1.06 to 1.22 [9] | **Fix 4.** Keep the vein and move the muscle in front of it | High: wrong layers on the needle path |
| Axillary-subclavian artery | Hand-modelled | Slightly shallow | App 2.5 cm, published 2.7 to 3.2 [9, 10]. Diameter 0.66 against 0.79 | Review with fix 4 | Low |
| Pectoralis major | Adjusted | Surrounds the vein | As above | **Fix 4** | High |
| Pectoralis minor | Adjusted | Stops short of the vein | The vessels should run deep to it [11] | **Fix 4** | Medium |
| Nerve cords (brachial plexus) | Hand-modelled | Pass through serratus anterior, pectoralis minor and a rib away from the centre | Label check along their length. They should stay close to the artery [5] | **Fix 4.** Follow the artery | Medium |
| Cephalic vein | Missing | It joins the axillary vein here | Mapped vein crosses at y −0.24, 1.4 to 2.1 cm deep. Course confirmed in [19] | Add with fix 4 | Medium: the join is a useful landmark |
| Pleura | Hand-modelled | Nothing found. The distance fits | App 1.0 to 2.2 cm from the vein, larger further out. Published 1.02 to 2.24 [9] and 0.8 ± 0.5 [10] | None | None |
| Ribs, clavicle, intercostals | Mapped | Nothing found | Skin dot for the clavicle lines up with the bone | None | None |

## Groin: femoral vein, femoral artery and DVT

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| **Inguinal ligament** | Hand-modelled, image only | **About 2 cm too high**, and drawn straight across | It runs from the hip point to the pubic tubercle [16]. Between those mapped points it crosses the artery at **y +1.0**. The app draws it at y +2.7 to +3.4. With the mapped line, the artery divides 3.0 cm below the ligament, which is the published median [13] | **Fix 1.** Draw it along the mapped line, in the image and the Cutaway | **High.** Puncture above the ligament risks bleeding that cannot be pressed on [16] |
| "Groin crease" dot on the skin | Derived | It marks the middle of the **ligament**, not the crease | It was placed halfway between hip point and pubic tubercle. The crease averages 6.3 cm below the ligament in men, and varies from 0 to 11 cm [17]. A second source also calls it unreliable [15] | **Fix 1.** Rename it "Inguinal ligament". This came in with the gown-off view | High: same reason |
| Common femoral artery and its branches | Hand-modelled | Nothing found | Depth 2.2 cm, diameter 0.86. Published depth 1.6 to 2.0, diameter 0.8 to 0.9 [13, 14] | None | None |
| Common femoral vein | Hand-modelled | Nothing found | Depth 2.4 cm, published 2.0 to 2.3. Diameter 1.0 to 1.2, published 1.1 to 1.2 [13, 14] | None | None |
| Great saphenous vein | Hand-modelled | Nothing found | Joins the common femoral vein from the inner side | None | None |
| **Three stray vessels** | Mapped, left over | Blobs touch the artery and the vein, and a third lies under the nerve. Labels include "Superficial epigastric artery" and, further out, **"Calcaneal branches of posterior tibial artery"**, a heel vessel | Picture F. They are source parts at 0.5 to 0.7 cm across. The one called "Perforating arteries" may be the deep femoral artery, which the source otherwise lacks | **Fix 1.** Remove the three. Remove or rename the heel vessel | **High:** a learner could take them for a second artery or a clot |
| Femoral nerve | Hand-modelled | Size and depth are fine. It floats in loose tissue with **no iliopsoas beneath it** | 21 mm² against 21.7 ± 5.2 [18]. It lies on iliopsoas, under fascia iliaca [18]. Mapped iliopsoas starts further out and deeper | **Fix 1.** Bring iliopsoas and its fascia up to the nerve | Medium |
| Small bowel | Adjusted | Only 1.6 cm deep at y +2, and the nerve passes through it | Label check at y +2 to +3 | **Fix 1** | Medium |
| Lymph node | Hand-modelled | No fault seen | 1.1 × 1.4 × 0.6 cm. **No size source found** | List in `REVIEW` | Low |
| Pectineus, adductors, hip bone | Adjusted | The vessels sit about 1.2 cm above pectineus | The mapped vessels are 1.5 to 2.4 cm deeper than the app's | Review with fix 1 | Low |
| Popliteal vein (DVT lesson) | Missing | The lesson has no view behind the knee | Two-point compression covers the groin and the knee [35] | **Fix 8** | High for the DVT lesson |

## Wrist: radial artery

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| Radial artery | Hand-modelled | Nothing found | Depth 0.31 cm, published 0.27 to 0.47. Diameter 2.5 mm, published 2.5 to 3.0 [20, 21]. The mapped artery dives to 1.4 cm by y +5, which does not match the studies | None | None |
| Paired veins beside the artery | Hand-modelled | Nothing found | Position beside the artery is right | None | None |
| Cephalic vein | Hand-modelled | Lies on the front of the wrist | Mapped vein is on the thumb side and back at this level. It starts at the back of the radial styloid [19] | **Fix 9** | Low |
| Flexor carpi radialis tendon | Hand-modelled | Nothing found | 6.6 mm from the artery. Published 7.8 ± 2.0 [22]. The mapped tendon is 15 to 19 mm away, so the app is closer to the studies | None | None |
| Median nerve | Hand-modelled | Nothing found at the artery. It meets the radius at y −1 | 8.4 mm from the tendon, published 8.9 ± 2.6 [22]. Depth 5.5 mm, published 6.4 [23]. Size 6.3 mm² against 7.4 to 8.2 [24] | Nudge with fix 9 | Low |
| Radius, pronator quadratus, flexors | Adjusted | Tendon and nerve sit directly on pronator quadratus, with no finger flexors between | Label check | Review with fix 9 | Low |

## Arm: axillary artery

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| Axillary artery | Hand-modelled | Nothing found | Depth 1.6 cm, diameter 0.62. At the level shown on the skin the mapped artery is 0.49 cm wide and 1.4 cm deep | None | None |
| Axillary and basilic veins | Hand-modelled | A small leftover piece also carries the label "Axillary vein" | Label check | Remove with fix 9 | Low |
| Median, ulnar and radial nerves | Hand-modelled | Nothing found | The order round the artery matches published studies [25, 26] | None | None |
| Musculocutaneous nerve | Hand-modelled | Lies **inside biceps** | It runs between biceps and coracobrachialis, or within coracobrachialis [27] | **Fix 9.** Move to the plane between them | Medium for nerve avoidance, low for the line |
| Muscles and humerus | Adjusted | The tissue comes from about 8 cm nearer the shoulder than the probe is shown | Already stated in the app's `REVIEW` list | Leave, or cut a new block. Your choice | Medium |

## Forearm: peripheral IV

Nothing here is mapped. The whole site is drawn from formulas. **Fix 2 replaces it.**

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| Cephalic and basilic veins | Hand-modelled | **1 cm apart** (picture A). The cephalic is on the little-finger side of the artery | Mapped veins are **5.7 to 6.5 cm apart** at this level. Cephalic runs on the thumb side, basilic on the little-finger side [19] | **Fix 2.** Move the veins to their mapped lines and widen the scan range | **High:** learners will look for both veins in one view |
| Vein size and depth | Hand-modelled | Depth is plausible. Diameters are at the large end | App 3.0 to 4.4 mm wide, 5.8 to 7.2 mm deep. Published diameter 2.9 ± 0.9 and 2.2 ± 0.9 mm [28]. Mapped 3.5 mm wide, 2.4 to 5.7 mm deep | Set from both with fix 2 | Medium |
| Median antebrachial vein | Missing | It lies between the other two | Present in the mapped body | Add with fix 2 | Medium |
| "Brachial artery" and "Brachial vein" | Hand-modelled | **Wrong name for the level.** Artery and vein also touch | The site is the upper third of the forearm. The brachial artery divides near the elbow [29], and the mapped one ends there. Radial and ulnar arteries, 3.2 to 3.5 mm wide, should be here | **Fix 2.** Draw both arteries with their veins | **High:** wrong name for the artery to avoid |
| Median nerve | Hand-modelled | Beside the "brachial" artery. At this level it should lie between the finger flexors | General anatomy, no source gathered. Size 5.9 mm² is plausible against 5.3 to 5.9 [24] | **Fix 2** | Medium |
| Radius and ulna | Hand-modelled | Both bones carry the same label, **"Radius"**. In the Cutaway they are two straight rods | Label check | **Fix 2** | Medium: one label is wrong |
| Muscle | Hand-modelled | One block with a single dividing line | The source has every forearm muscle | **Fix 2** | Low |

## Abdomen: aorta

Nothing here is mapped. The whole site is drawn from formulas. **Fix 3 replaces it.**

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| **Bifurcation** | Missing | **The aorta runs on as one vessel** past the navel (picture C) | Mapped aorta divides at y −4, level with the navel. In studies it divides at L4 in about half of people, usually within a few centimetres of the navel [30, 31] | **Fix 3.** Add it, with both common iliac arteries | **High:** the lesson tells learners to scan to it |
| **Superior mesenteric artery** | Hand-modelled | Floats in front and never joins the aorta. The gap widens toward the **head** (picture B), which is the wrong way round | It leaves the aorta at L1 and separates from it toward the **feet** [32]. Mapped origin is at y +5 | **Fix 3** | **High:** it is a main landmark |
| SMA with the large aneurysm | Hand-modelled | Pushed to about 3.4 cm deep, just under the belly wall | It moves with the front of the aneurysm | **Fix 3.** Keep the aneurysm below the renal arteries | Medium |
| Aorta size and depth | Hand-modelled | Size is fine. It is deep | Diameter 1.9 cm, published 1.7 to 2.0 in men [14]. Front wall 9.1 cm deep. Published 5.7 ± 2.1 at the navel [33]. Mapped centre 9.6 cm near the SMA and 7.8 at the navel | **Fix 3.** Use the mapped slope, and check the depth against [33] | Medium |
| Inferior vena cava | Hand-modelled | Large and wide of the aorta. Does not form from iliac veins | 2.2 × 1.6 cm, mapped 1.4 to 1.75. Centres 2.3 cm apart, mapped 1.7 | **Fix 3** | Medium |
| Coeliac trunk, renal arteries, left renal vein, splenic vein, pancreas | Missing | None shown | All are in the source | Add in fix 3 | Medium: the renal level decides the type of aneurysm |
| Spine | Hand-modelled | A smooth rod, without discs or separate vertebrae | The source has both | **Fix 3** | Low |
| **Cutaway vessels** | Hand-modelled, separately | **Aorta and vena cava kink** outward and back below the navel (picture D). They stay the same size whichever aneurysm is chosen | The points are placed along the slope of the skin, which bends at the navel. Aorta is fixed at 2.3 cm | **Fix 3.** Draw them from the same geometry as the image | **High:** the 3D view contradicts the scan |
| Belly wall and bowel gas | Hand-modelled | Flat layers | Gas and the effect of pressure are simulated on purpose | Add mapped muscle with fix 3 | Low |

## Pelvis: bladder and FAST

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| Bladder in the image | Hand-modelled by volume | Nothing found | 90, 270 and 620 mL shapes hold the stated volumes. Already described in `REVIEW` | None | None |
| **Bladder in the Cutaway** | Adjusted | **Always the one mapped bladder**, whatever the volume | The mapped bladder holds about 233 mL. The image bladder reaches y +1.9, +4.5 or +7.1 at 90, 270 or 620 mL | **Fix 5.** Draw it from `bladderShape(ml)` | High: a full bladder should rise above the pubic bone |
| **Uterus** | Hand-modelled, image only | Not in the Cutaway. No cervix: one rounded shape stands for the whole organ | App 6.1 × 4.2 × 3.0 cm. Published 7.3 × 4.0 × 3.2, of which the cervix is about 3 cm [34] | **Fix 5** | Medium |
| **Prostate and seminal vesicles in the female pelvis** | Mapped | **Still there** when "Female pelvis" is on | Picture H, and the label check | **Fix 5** | High: plainly wrong |
| In-app note on the FAST lesson | Text | Says "The pelvis is male only", which is out of date | `REVIEW` in `app/content.js` | **Fix 5** | Low |
| Ovaries, vagina | Missing | Not shown | Not in the male source | Leave out, and say so in `REVIEW` | Low |
| Rectum, colon, small bowel, pelvic bones | Adjusted | Nothing found | Bowel was moved aside for the bladder, as `REVIEW` says | None | None |

## Flanks: FAST right and left

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| Liver, spleen, kidneys, stomach, colon, diaphragm, ribs | Mapped or adjusted | Nothing found | Image, Cutaway and skin agree | None | None |
| Inside of the kidneys | Hand-modelled | Nothing found. Not measured against a source | Already in `REVIEW` | None | None |
| Free fluid | Simulated | Nothing found | The source has none. Already in `REVIEW` | None | None |

## Heart

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| Left ventricle | Adjusted | Nothing found | Normal 4.7 cm, range for men 4.2 to 5.8 [36]. Severe failure patient 6.1 cm | None | None |
| Right ventricle, aortic root | Adjusted | Nothing found | Right ventricle 4.2 cm at its widest in the four-chamber view. The guideline limit is 4.1 at the base, a different point [36]. Root 2.8 cm in the long-axis view, against 3.4 ± 0.3 [36]: slightly small | Leave, and list in `REVIEW` | Low |
| Left and right atria, valves, papillary muscles | Adjusted, hand-modelled | Nothing found. Not measured one by one | Already in `REVIEW` | None | None |
| Inferior vena cava | Hand-modelled | Shown in the image, not in the Cutaway | No vena cava label in the heart block | Add with fix 10 | Medium for the fluid lesson |
| Liver, ribs, sternum, oesophagus, descending aorta | Mapped or adjusted | Nothing found | The costal margin and xiphoid dots line up with the bone | None | None |

## Lung

| Structure | Made by | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|---|
| Pleura and lung | Hand-modelled | Shown in the image. The Cutaway shows ribs over an empty chest | The source has no lungs | **Fix 10.** Draw the same pleural surface the image uses | Medium |
| Chest wall depth | Adjusted | Thinner than average | Pleura at 2.7 cm. Published 4.3 cm at the second space [37]. The lesson's site is lower and further out, so this is not a like-for-like check | Leave, and list in `REVIEW` | Low |
| Ribs, intercostals, diaphragm, liver | Mapped or adjusted | Nothing found | Already in `REVIEW` | None | None |

## Skin surface and Cutaway in every scene

| Part | What looks wrong | Evidence | Proposed fix | Teaching impact |
|---|---|---|---|---|
| Landmark dots | One is misnamed: the groin crease. The others line up with the bone beneath | Dot positions against the mapped bones | **Fix 1** | High for the groin |
| Muscle relief | The skin is smooth over sternocleidomastoid and the edge of pectoralis major | The skin was simplified and smoothed | **Fix 10** | Medium: learners feel for these edges |
| Muscles in the Cutaway | **None are drawn.** The drawing code leaves them out, although the data has them | `ORG` in `app/patient.js` | **Fix 7** | Medium |
| Hand-modelled parts in the Cutaway | Repeated by hand in `extras()`, so they drift from the image | Thyroid, aorta, bladder and ligament above | Use one definition for both, as part of each fix | Medium |

---

## Uncertain points for a clinician

These go into the in-app `REVIEW` list with the fix they belong to.

1. How deep the aorta should be in a typical patient. The mapped body, the app and the published mean all differ.
2. How far the carotid should sit from the jugular vein with the head slightly turned.
3. Whether the vessel named "Perforating arteries" in the groin is the deep femoral artery.
4. Whether the arm tissue should be cut again at the level where the probe is shown.
5. Size of a normal groin lymph node. No source was found.
6. Whether the view behind the knee should show the patient face down, or on the back with the knee bent.

## What the source can and cannot supply

- **Can:** everything for fixes 2 and 3 named above, and every muscle in fix 7.
- **Cannot:** nerves of the neck and limbs, thyroid, lymph nodes, lungs and pleura, inguinal ligament, uterus. These stay hand-modelled, with a cited size or an entry in `REVIEW`.
- **Licence:** BodyParts3D, © The Database Center for Life Science, CC BY 4.0. No other anatomy source was needed.

## When a fix is done

- The 3D view, the Cutaway and the ultrasound image agree, in before and after pictures.
- Every new measurement has a source, or is listed in `REVIEW`.
- Data files were made by `anatomy-build/`, not edited by hand.
- Vessel geometry was changed in the shader and in `app/engine.js` together.
- The full test suite passes, and `AGENTS.md` and the in-app help are up to date.

## Sources

1. Internal jugular vein and carotid size and depth: Sibai and others, *Middle East J Anesthesiol*, 2008.
2. Depth from skin to the middle of the jugular vein: Olayode, 2026. [doi 10.1177/08850666251364227](https://doi.org/10.1177/08850666251364227)
3. Head turn and overlap of the jugular and carotid: [PMC4760536](https://pmc.ncbi.nlm.nih.gov/articles/PMC4760536)
4. Variation of the internal jugular vein: Kosnik, *Folia Morphologica*, review, FM.a2023.0008.
5. Cords of the plexus below the clavicle: *AJNR* 24:1303, [PMC6251065](https://pmc.ncbi.nlm.nih.gov/articles/PMC6251065)
6. Plexus between the scalenes, depth: [PMC4296425](https://pmc.ncbi.nlm.nih.gov/articles/PMC4296425)
7. Nerve root and vagus size: Fisse and others, 2021. [doi 10.1111/ene.14862](https://doi.org/10.1111/ene.14862)
8. Thyroid lobe size: [PMC3683194](https://pmc.ncbi.nlm.nih.gov/articles/PMC3683194), [PMC9830140](https://pmc.ncbi.nlm.nih.gov/articles/PMC9830140)
9. Vein, artery and rib cage below the clavicle: Galloway and Bodenham, *Br J Anaesth*, 2003.
10. Vein, artery and pleura below the clavicle: *Can J Anesth*, 2017. [doi 10.1007/s12630-017-1032-8](https://doi.org/10.1007/s12630-017-1032-8)
11. Vessels deep to the pectoral muscles: [NYSORA](https://www.nysora.com/), infraclavicular block.
12. The same: StatPearls, [NBK537016](https://www.ncbi.nlm.nih.gov/books/NBK537016)
13. Femoral vessels at and below the ligament: Hughes and others, *Anaesthesia*, 2000. [doi 10.1046/j.1365-2044.2000.01615-2.x](https://doi.org/10.1046/j.1365-2044.2000.01615-2.x)
14. Femoral and aortic diameters: [PMC9071155](https://pmc.ncbi.nlm.nih.gov/articles/PMC9071155). Femoral depths and diameters: Zambetti and others, 2025. [doi 10.1177/11297298231200036](https://doi.org/10.1177/11297298231200036)
15. Femoral access and the crease: [Taming the SRU](https://www.tamingthesru.com/blog/procedural-education/the-anatomy-of-femoral-vascular-access). Secondary source.
16. Inguinal ligament, its ends, and bleeding after a high puncture: [StatPearls 23528](https://www.statpearls.com/point-of-care/23528)
17. Crease to ligament distance in 100 patients: *CardioVascular and Interventional Radiology*. [doi 10.1007/BF02577111](https://doi.org/10.1007/BF02577111)
18. Femoral nerve size: Gruber and others, *J Ultrasound Med*, 2003. [doi 10.7863/jum.2003.22.2.163](https://doi.org/10.7863/jum.2003.22.2.163). Relation to iliopsoas: [PMC7808109](https://pmc.ncbi.nlm.nih.gov/articles/PMC7808109)
19. Course of the cephalic and basilic veins: [PMC8606620](https://pmc.ncbi.nlm.nih.gov/articles/PMC8606620), [Dartmouth Human Anatomy, chapter 7](https://humananatomy.host.dartmouth.edu/BHA/public_html/part_2/chapter_7.html)
20. Radial artery depth: [PMC12949017](https://pmc.ncbi.nlm.nih.gov/articles/PMC12949017), [PMC4339866](https://pmc.ncbi.nlm.nih.gov/articles/PMC4339866)
21. Radial artery diameter: Roberts and others, *J Invasive Cardiol*, 2023.
22. Distances between tendon, artery and nerve at the wrist, in cadavers: *Ann R Coll Surg Engl*. [doi 10.1308/003588412X13171221501186](https://doi.org/10.1308/003588412X13171221501186)
23. Median nerve depth on MRI: Chavez and Smith, 2026. [doi 10.1177/15589447251314145](https://doi.org/10.1177/15589447251314145)
24. Median nerve size: [PMC11241269](https://pmc.ncbi.nlm.nih.gov/articles/PMC11241269)
25. Order of the nerves round the axillary artery: *Br J Anaesth* 103:606.
26. The same, with distances: [PubMed 24161518](https://pubmed.ncbi.nlm.nih.gov/24161518)
27. Musculocutaneous nerve: [NYSORA](https://www.nysora.com/), axillary block.
28. Forearm vein diameters: Salles-Cunha, 2012. [doi 10.1177/154431671203600403](https://doi.org/10.1177/154431671203600403)
29. Where the brachial artery divides: StatPearls, [NBK545155](https://www.ncbi.nlm.nih.gov/books/NBK545155)
30. Level of the aortic bifurcation: [doi 10.1002/ca.70223](https://doi.org/10.1002/ca.70223)
31. Navel and bifurcation: [doi 10.1007/s00276-015-1500-1](https://doi.org/10.1007/s00276-015-1500-1), [PMC3924739](https://pmc.ncbi.nlm.nih.gov/articles/PMC3924739)
32. Origin and angle of the SMA: [PMC9163471](https://pmc.ncbi.nlm.nih.gov/articles/PMC9163471)
33. Skin to aorta distance: [PMC13644464](https://pmc.ncbi.nlm.nih.gov/articles/PMC13644464)
34. Uterus size: [PMC10584964](https://pmc.ncbi.nlm.nih.gov/articles/PMC10584964)
35. Compression points for DVT: Needleman and others, *Circulation*, 2018;137:1505. [doi 10.1161/CIRCULATIONAHA.117.030687](https://doi.org/10.1161/CIRCULATIONAHA.117.030687). Also the ACEP Sonoguide. Leg position: Canty and others, 2020. [doi 10.1002/ajum.12188](https://doi.org/10.1002/ajum.12188)
36. Heart chamber sizes: ASE and EACVI guideline, 2015.
37. Chest wall thickness: [PMC4976926](https://pmc.ncbi.nlm.nih.gov/articles/PMC4976926)
38. Musculocutaneous nerve size and shape: Jones and others, *Anaesth Intensive Care*, 2020. [doi 10.1177/0310057X20929035](https://doi.org/10.1177/0310057X20929035)
39. Its place between biceps and coracobrachialis: [PMC8606604](https://pmc.ncbi.nlm.nih.gov/articles/PMC8606604)
40. Cephalic vein and radial artery at the wrist in 52 patients: *J Clin Diagn Res*, 2023;17(4):PC35
41. Nerves round the axillary artery on ultrasound: Gili and others, *Clin Anat*, 2019. [doi 10.1002/ca.23225](https://doi.org/10.1002/ca.23225)
42. Depth of the popliteal artery, lying face down: Olowoyeye and others, *J Diagn Med Sonogr*, 2017. [doi 10.1177/8756479317716394](https://doi.org/10.1177/8756479317716394)
43. Width of the popliteal artery: Wolf and others, *J Vasc Surg*, 2006. [S0741-5214(05)01997-X](https://www.jvascsurg.org/article/S0741-5214%2805%2901997-X/fulltext)
44. Leg vein widths: Hertzberg and others, *AJR*, 1997. [doi 10.2214/ajr.168.5.9129422](https://doi.org/10.2214/ajr.168.5.9129422)
45. Popliteal artery in front of the vein: Trigaux and others, *AJR*, 1991. [doi 10.2214/ajr.157.6.1950877](https://doi.org/10.2214/ajr.157.6.1950877)
46. Division of the popliteal vein: Kalinin and others, *J Diagn Med Sonogr*, 2022. [doi 10.1177/87564793221106198](https://doi.org/10.1177/87564793221106198)
47. Small saphenous vein width: [PMC4579690](https://pmc.ncbi.nlm.nih.gov/articles/PMC4579690)
48. Small saphenous vein, where it joins: Cavezzi and others, UIP consensus, 2006. [doi 10.1024/0301-1526.36.1.62](https://doi.org/10.1024/0301-1526.36.1.62)
49. Tibial nerve between the two veins: Ricci, *Eur J Vasc Endovasc Surg*, 2005. [doi 10.1016/j.ejvs.2005.06.004](https://doi.org/10.1016/j.ejvs.2005.06.004)
50. Tibial nerve size: *Front Neurol*, 2021. [doi 10.3389/fneur.2021.722403](https://doi.org/10.3389/fneur.2021.722403)
