# Bhoomee mission engine v2: how Bhoomee decides what to suggest

Status: design, not yet built. v1 is `src/lib/pilgrimEngine.js` + `src/lib/geo.js`.

The question this engine answers, every time someone opens Home:

> Of everything this person *could* do here, which few things should they do
> **today** and **this week**, so that the place is measurably better and they
> climb one rung further than last time?

---

## 1. Why v1 isn't enough (Arbroath, 26 Nov 2026)

Running v1 for a point by Arbroath harbour, exactly as the phone does:

| What v1 did | Why it's wrong |
|---|---|
| Classified Arbroath as `urban` | It's a harbour town on the North Sea. The Overpass request in `fetchNearestWater` returned HTTP 406 when run from a dev machine, so `nearest_water` was `null` and the coastal branch never fired. Not yet checked from a phone browser; if it fails there too, every place loses its water signal. |
| "Go to the nearest water — even the rain in the gutter" | Follows from the above. The sea is a few hundred metres away. |
| "Note whether the air today is a little heavy today" | Grammar bug *and* an invented reading: `airReadingPlain` is derived from "overcast", not from any air-quality data. |
| "Photograph the way it moves under this night light" | `daylight_phase` slot dropped into a sentence that doesn't fit it. |
| 30-day stay → 13 missions, then nothing | The template library has 13 entries. A person staying months runs out in two weeks. |
| Same pack for everyone | No model of the person: time windows, stay length, role (a business owner has levers a tourist doesn't), what they've already done. |
| Nothing connects to the town | No mission references a real local issue, group, dataset or decision. "Notice" is the destination, not the on-ramp. |

v1 is good at one thing worth keeping: place-blind *framing* (Jane's voice, the
slot grammar, real daylight maths). v2 keeps that as the Notice rung and builds
the rest of the ladder above it.

---

## 2. Principles (each one is enforced somewhere below)

1. **Real over poetic.** Every mission either changes something, or produces
   something a real dataset, group or decision-maker will use. Noticing is the
   on-ramp. → §4 ladder, §6.2 impact factor.
2. **Grounded.** Every factual claim in a mission traces to an Atlas fact with
   a source and a verified date. If we don't know, the mission is "find out", and
   the answer improves the Atlas. → §3.2, §7.
3. **Fits the actual person.** Time *windows* (not just a weekly total), stay
   horizon, comfort, connections, role, mobility. → §3.3, §6.1.
4. **One rung at a time.** Suggest the next rung up, never two. → §6.2 growth.
5. **Repeated data beats one-off data.** For anyone staying weeks or longer,
   prefer adopting a spot and monitoring it on a cadence. → §6.2 impact.
6. **Fill the gaps others leave.** Prefer the beach stretch nobody surveyed this
   month, the pipeline step still short of people. → §6.2 coordination.
7. **Safe by construction.** Darkness, wind, tide, cliffs and water after heavy
   rain are hard gates, not advice. → §6.1, §8.
8. **Explainable.** Every suggestion carries *why this, why now, why you*,
   generated from its top scoring factors. → §9.

---

## 3. Data model

### 3.1 Mission (catalogue entry)

A mission is data, not a sentence. Jane's wording is rendered last (§10).

```js
{
  id: "uk.mcs.beachwatch-survey",
  title: "Survey 100 m of beach the MCS way",
  domain: "Waste",                 // Water | Air | Light | Noise | Soil | Waste | Wildlife | Civic | Business
  rung: 3,                         // 1 Notice · 2 Learn · 3 Record · 4 Act · 5 Organise · 6 Influence  (§4)
  minutes: 45,
  comfort: 1,                      // existing calibration scale: 1 observe · 2 post · 3 write · 4 show up
  needs: {
    reach: false,
    connection: null,              // null | "local_gov" | "media" | "business"
    role: null,                    // null | "business_premises" | "business_staff" | …
    daylight: true,
    dry: false,
    tideBelowHalf: true,           // rocky/sand shore work
    maxGustKmh: 50,
    cliffEdge: false,
    waterContact: false,
    equipment: ["bags", "gloves"],
  },
  where: { kind: "stretch", ref: "atlas:arbroath.victoria-park-beach" }, // or "anywhere" / "home" / "desk"
  recurrence: { type: "cadence", everyDays: 30, seriesTarget: 4 },        // or "once" | { type: "cooldown", days }
  window: null,                    // or { opens: "2027-04-01", closes: "2027-07-31", reason: "seabird breeding" }
  prereqs: [],                     // mission ids that must be done first
  unlocks: ["uk.mcs.adopt-stretch"],
  artifact: { type: "survey", verify: "form-receipt" },  // photo-geotag | survey | reference-number | count | text
  impact: { kind: "data", dataset: "MCS Beachwatch", unit: "survey" },   // data | material | decision | capacity | system
  issue: "atlas:arbroath.coastal-litter",  // null for universal missions
  source: "https://www.mcsuk.org/…",       // where the method/channel is documented
}
```

Three origins feed the catalogue:

- **A. Place-blind templates**: v1's 13, kept as rung 1–2 on-ramps and as the
  fallback when nothing else fits. Grammar fixed, and no slot may assert a live
  reading we don't have.
- **B. Universal programmes, keyed by jurisdiction**: work anywhere, instantiated
  locally: MCS Beachwatch surveys, iRecord / BTO BirdTrack sightings, "report a
  problem" to the council, pollution report to the environment regulator, reply
  to an open consultation, business waste audit. Jurisdiction decides the
  channel (Scotland → SEPA, Scottish Water, the local council; England → EA, the
  water company, and so on).
- **C. Issue pipelines from the Atlas**: local, evidence-backed, ordered steps
  that end in a real outcome (§3.2).

### 3.2 Issue Atlas (per place)

```js
{
  id: "arbroath.brothock-water",
  place: "arbroath",
  domain: "Water",
  summary: "Burn through the town to the harbour; SEPA has investigated pollution here before and said the source may never be found.",
  facts: [
    { text: "Arbroath (West Links) bathing water: Excellent for the 2026 season (Good in 2024/25).",
      source: "https://beta.sepa.scot/news/2025/bathing-waters-continue-to-perform-well-across-scotland-for-2026/",
      verifiedAt: "2026-11-26", confidence: 0.9 },
  ],
  actors: [{ name: "SEPA", channel: "report-pollution" }, { name: "Scottish Water", channel: "overflow-map" }],
  status: "open",                 // open | watching | closing | resolved | stale
  pipeline: ["uk.sw.overflow-map-check", "uk.sepa.burn-walk-after-rain", "uk.sepa.report-pollution"],
  hotspots: [{ name: "Brothock Water, lower course to harbour", lat: 56.556, lon: -2.585 }],
}
```

Facts **decay**: `confidence(t) = confidence₀ · exp(−age_days / 180)`. Below 0.5
the issue goes `stale`, its pipeline is demoted, and a rung-2 "verify this"
mission is offered to locals. Crowd verification keeps the Atlas alive.

The Atlas is seeded by a server-side research job (LLM + web search, every claim
with a URL), then reviewed by a person before it goes live. Nothing an LLM writes
reaches a user without a source attached.

### 3.3 Person model

| Field | Values | Source |
|---|---|---|
| `stay` | `passing` (hours) · `visit` (≤ 2 weeks) · `sojourn` (2 weeks–6 months) · `resident` | asked once per new place ("How long are you here?") |
| `role` | `none` · `business` (+ `premises`, `staff`, `customerFacing`) · `student` · `parent` … | asked once |
| `windows` | weekly free windows, e.g. weekdays 07:00–08:30 & 18:00–22:00, weekends all day | asked once; default by role |
| `weeklyMinutes` | from calibration `time` | existing |
| `comfort`, `reach`, `connections` | existing calibration | existing |
| `mobility` | walk radius (m), car/bike, step-free | asked once, default 2 km walk |
| `history` | per mission: done / skipped (+ reason) / artifacts / dates | stored (Firestore when team-shared, localStorage otherwise) |
| `maxRung` | highest rung completed | derived |
| `affinity` | Beta(α, β) per domain | derived from done/skip (§6.4) |
| `anchor` | where they usually are (hotel, office) | last N location fixes, rounded to ~200 m for privacy |

### 3.4 Live context (recomputed per session)

Daylight windows (sunrise/sunset from the existing solar maths), weather now and
the next 12 h, rain over the last 24/48 h, wind gusts, air quality (Open-Meteo
air-quality API, so the reading is real, not inferred from cloud), tide state
where we have it, open Atlas windows (consultations, events, seasons).

### 3.5 Community state

Per pipeline step: `peopleNeeded`, `peopleDone`. Per Atlas hotspot: last
surveyed date, number of surveys in the current series. Team members' plans this
week (so two teammates are offered complementary, not identical, missions).

---

## 4. The ladder

| Rung | Name | What it produces | Comfort | Example (Arbroath) |
|---|---|---|---|---|
| 1 | Notice | attention | 1 | Five sounds at the harbour wall |
| 2 | Learn | a fact the person now holds | 1 | Check Scottish Water's live overflow map for Arbroath |
| 3 | Record | data in a real dataset | 1 | MCS 100 m survey of Victoria Park beach |
| 4 | Act | a physical change | 4 | Join a weekly litter pick |
| 5 | Organise | other people / a recurring commitment | 4 | Adopt the stretch; bring your staff to the spring clean |
| 6 | Influence | a decision-maker's input | 3 | Written submission to the Arbroath Neighbourhood Board |

Rungs 3+ are where the town changes. The default mix shifts upward as `maxRung`
rises (§6.3).

---

## 5. Pipeline

```
Sense ─► Gate ─► Score ─► Compose ─► Render ─► Learn
 (§3.4)   (§6.1)  (§6.2)   (§6.3)    (§10)     (§6.4)
```

Everything up to Render is deterministic and unit-testable with a fixed
`(person, place, date, live)` fixture. The LLM only writes words.

---

## 6. The algorithm

### 6.1 Gate: hard constraints, applied in order

A failed gate removes the mission from *today*; the reason is kept so the UI can
show it as **locked with a reason**, never silently hidden.

1. **Done / cooldown.** `once` and done → drop. `cooldown` not elapsed → drop.
   `cadence`: drop until `lastDone + everyDays − 3`.
2. **Prereqs** unmet → lock ("Do *X* first").
3. **Window.** Outside `window.opens…closes` → lock with the date it opens.
4. **Evidence.** Linked issue `stale` → drop the step and offer its
   "verify" mission instead.
5. **Person.** `comfort` > person's comfort, `needs.connection` ∉ connections,
   `needs.reach` and no reach, `needs.role` not held → lock (existing
   `lockReason` messages).
6. **Reach.** `where` beyond walk radius from anchor, and no car or bike → lock.
7. **Time fit.** No free window ≥ `minutes` in the next 7 days → lock.
8. **Safety (§8).** Any safety rule fails for *every* window this week → lock
   with the reason ("Gusts over 50 km/h all week; cliffs are off until it
   drops").

### 6.2 Score: soft preference, each factor in [0, 1]

```
score = evidence × ( wI·Impact + wU·Urgency + wG·Growth + wC·Coordination
                     + wF·Fit + wA·Affinity ) − wX·Friction
```

- **Impact**
  `= rungValue[rung] × saturation × series × counterfactual`
  - `rungValue = [0.15, 0.25, 0.6, 0.7, 0.85, 1.0]` for rungs 1–6.
  - `saturation = 1 − min(1, peopleDone / peopleNeeded)`. No target set → 1.
  - `series` (cadence missions): `0.6 + 0.4 · min(1, n / seriesTarget)`. Each
    repeat at the same spot is worth more than the last, up to the target.
  - `counterfactual`: 0.3 if a scheduled group event already covers this spot
    this week, else 1.
- **Urgency**
  `= max(deadline, live, season)`
  - `deadline = exp(−daysLeft / 7)` when a window closes within 21 days.
  - `live = 1` when live context triggers the mission (≥ 10 mm rain in 24 h →
    burn-watch; storm passed → wrack-line survey).
  - `season = 0.6` in the mission's peak season (e.g. winter for storm litter).
- **Growth**: 1.0 if `rung = maxRung + 1`; 0.7 if `rung ≤ maxRung`; 0 above
  that (the gate already caps comfort).
- **Coordination**
  `= min(1, daysSinceLastSurvey / everyDays)` for hotspot missions, plus 0.2 if
  a teammate is doing the complementary step this week.
- **Fit**
  `= 0.4·windowFit + 0.3·proximity + 0.3·roleMatch`.
  `windowFit` = 1 if the mission fits a window *today*. `proximity` = 1 at the
  anchor, falling linearly to 0 at the walk radius. `roleMatch` = 1 when the
  mission uses a lever only this person has (a business owner's premises, staff,
  supplier list).
- **Affinity**: a Thompson sample from the domain's Beta(α, β) (§6.4), so the
  engine keeps exploring domains the person hasn't tried.
- **Evidence**: the linked issue's decayed confidence; 1 for universal missions.
- **Friction**: `0.5·cost + 0.3·travel + 0.2·prep`, each in [0, 1].

Weights depend on **stay horizon**. Short stays favour fit and quick wins; long
stays favour impact, series and coordination:

| stay | wI | wU | wG | wC | wF | wA | wX |
|---|---|---|---|---|---|---|---|
| passing | .15 | .15 | .10 | .05 | .35 | .20 | .30 |
| visit | .25 | .20 | .15 | .10 | .20 | .10 | .25 |
| sojourn | .30 | .20 | .15 | .15 | .10 | .10 | .20 |
| resident | .30 | .15 | .15 | .20 | .10 | .10 | .15 |

Weights are config, not code, so they can be tuned against §11's metrics.

### 6.3 Compose: a plan, not a ranked list

Output is three things:

1. **Today**: one quick mission (≤ 10 min, fits any window today) and one main
   mission that fits a real window today. If the only windows today are dark,
   the main mission is a desk or civic one, not a beach.
2. **This week**: greedy knapsack by `score / minutes` up to `0.8 ×
   weeklyMinutes`, re-scored after each pick with an MMR diversity penalty
   (`λ = 0.75`, similarity = same domain or same hotspot), under these
   constraints:
   - at least one mission at `maxRung + 1` when one passed the gate;
   - at most one rung-6 (Influence) mission a week, to avoid fatigue;
   - at least two domains;
   - if the person has an active pipeline, its next step is included;
   - at least 70% of the minutes sit at rung 3 or higher once `maxRung ≥ 3`.
3. **Your arc** (visit / sojourn / resident only): the one to three recurring
   commitments that give a stay its shape. "Adopt this stretch: one survey a
   month through March" is how four surveys become a winter dataset.

Locked missions with reasons are returned alongside, so the ladder is visible.

### 6.4 Learn: after every completion or skip

- `history` gets the event. Skips ask for one tap of reason: *no time · not
  safe · not interested · already done · couldn't find it*.
- **Affinity:** done → `α += 1`; skip "not interested" → `β += 1`. Other skip
  reasons don't count against the domain. "Couldn't find it" flags the
  Atlas hotspot for review.
- **Community state:** `peopleDone += 1`; hotspot `lastSurveyed = now`.
- **Atlas:** a "verify" mission's answer updates `verifiedAt` and confidence.
- `maxRung` recomputed. The next plan is built from the new state; nothing is
  hard-coded to day N.

---

## 7. Evidence rules (non-negotiable)

- A mission's text may state a fact only if it comes from an Atlas fact or the
  mission's own `source`. The renderer receives facts as data and is told not to
  add others.
- Live readings are shown only if we fetched them. No fetch, no claim.
- An event, consultation or grant is described as open only if it was verified
  open within the last 14 days. Otherwise the mission is "find out whether…".
- Every rung-3+ mission links its dataset, group or decision channel.

---

## 8. Safety gates (evaluated per window)

| Condition | Gate |
|---|---|
| Dark (before sunrise / after sunset) | No cliff, shoreline-rock or water-edge missions. Solo street missions allowed. |
| Gusts over `needs.maxGustKmh` (default 40 for cliff paths) | No cliff missions. |
| ≥ 10 mm rain in the last 24 h | No water-contact missions. *Offer* burn-watch from banks and bridges. |
| Rocky shore, tide data says above half and rising | Block. No tide data → mission includes "check tide times first" and runs only in daylight. |
| Under-16 (when we have age) | Group-event missions need an adult with them (MCS events require a guardian's consent for under-16s). |

---

## 9. Explanations

Each suggestion carries up to three short reasons, taken from the factors that
contributed most to its score:

- *Impact:* "Your counts go into MCS's national Beachwatch data."
- *Urgency:* "Closes in 6 days." / "It rained 14 mm overnight, which is when overflows run."
- *Growth:* "One step up from what you've done so far."
- *Coordination:* "Nobody has surveyed this stretch since October."
- *Fit:* "Fits Saturday's daylight window (08:20–15:35)."
- *Role:* "Only someone running a business here can do this one."

---

## 10. Render

The LLM receives `{mission, facts[], person-safe context, reasons[]}` and
returns Jane's framing plus the task text. It is instructed to use only the facts
given, keep the safety line verbatim, and keep the task under 60 words. Output
is checked: no numbers or proper nouns that don't appear in the input (a cheap
hallucination guard). If the check fails, fall back to the template text.

---

## 11. Metrics (tune weights against these)

- Plan acceptance: share of suggested missions started within 7 days.
- Completion rate by rung, and median rung climb per 30 days.
- Real outputs: surveys submitted, kg removed, reports filed (with reference
  numbers), consultation responses, people recruited.
- Skip reasons by mission (a mission that's often "couldn't find it" has bad
  Atlas data; often "not safe" has a missing gate).
- Retention for sojourners at day 14 / 30 / 60.

---

## 12. Build plan

1. **Fix sensing** (small, ships first). Replace the Overpass call or add a
   fallback and cache (it returns HTTP 406 today). Real air quality from
   Open-Meteo. Fix the two grammar bugs. Unit-test `buildContext` on fixtures.
2. **Person model + history.** Ask stay, role and windows once per place. Persist
   mission history (Firestore when the team is shared). Home reads a weekly plan
   instead of a one-day pack.
3. **Catalogue + Gate/Score/Compose** as pure functions in `src/lib/engine/`,
   with fixture tests (Arbroath, Dundee, a 320 m-from-anything inland point).
   Universal programmes for Scotland first.
4. **Atlas.** Schema, the Arbroath seed (§13), and a `/api/atlas` research job
   that drafts entries with sources for review. Then the 33 cities.
5. **Community state + learning.** Coverage, teammate complementarity, Beta
   affinities, skip reasons.

---

## 13. Worked example: Arbroath, business sojourner, late November

**Inputs.** Stay `sojourn` (months). Role `business`. Windows: weekdays before
08:30 and after 18:00, weekends free. Weekly budget 180 min ("A few hours").
Comfort 5. `maxRung` 1 (has only done Notice missions). Daylight about
08:20–15:35, so every weekday window is dark. Season: winter storms.

**Atlas seed (verified 26 Nov 2026).**

| Issue | Key facts | Channel |
|---|---|---|
| Coastal litter | ACE (Angus Clean Environments) launched a project to stop land litter reaching the sea at the harbour. MCS lists Arbroath East (Victoria Park) beach as a survey stretch. The big organised cleans (Great Angus / Great East Coast Beach Clean, MCS community clean-ups at West Links) run in spring. | MCS Beachwatch, local groups |
| Bathing water & the Brothock | West Links: Excellent for 2026, up from Good. SEPA investigated pollution in the Brothock Burn and said its source may never be known. Scottish Water publishes a live overflow map. | SEPA report form, Scottish Water map |
| Seaton Cliffs | Scottish Wildlife Trust reserve: red sandstone cliffs, caves, arches, seabird colonies, dolphins offshore. SWT's Angus & Dundee group runs guided walks. | BTO BirdTrack / iRecord, SWT group |
| Town regeneration | Arbroath gets £20m over ten years from the UK Plan for Neighbourhoods. A Neighbourhood Board prepares a 10-year Regeneration Plan and a 3-year Investment Plan from community input. Separately, "A Place for Everyone", a £13m town-centre scheme. | Neighbourhood Board, Engage Angus |
| Business | Bonnie Arbroath: volunteers, local organisations and Arbroath Rotary Club on green spaces and the town centre. The Angus Innovation and Growth Business Grant (2025/26, UKSPF) listed net-zero and waste reduction among its aims; that round's processing date has passed. Business Gateway has an Angus office. | Business Gateway Angus, Invest in Angus |

**Gate results.** Cliff walk: weekend daylight only. Beach survey: weekend
daylight, needs tide check. Burn-watch: triggers after ≥ 10 mm rain. Seabird
nest counts: locked until April (breeding season). Influence submission: locked
behind "Learn: Neighbourhood Board" (prereq).

**Composed plan (this week, 160 of 180 min).**

| # | Mission | Rung | Min | When | Top reasons |
|---|---|---|---|---|---|
| 1 | Check Scottish Water's live overflow map and SEPA's West Links profile | 2 | 5 | tonight | next rung · fits a dark window · unlocks the burn-watch |
| 2 | Read the Plan for Neighbourhoods page; find when the Board meets and whether the plan has a coast or greenspace strand | 2 | 20 | weekday evening | role match · unlocks Influence |
| 3 | One-week bin audit at your premises: what goes in general waste | 3 | 30 | spread over the week | only you can do it · feeds a grant conversation |
| 4 | MCS 100 m survey, Victoria Park beach (check tides) | 3 | 45 | Saturday | storm season · no organised cleans until spring · starts a series |
| 5 | Seaton Cliffs trail: log every species to BirdTrack (keep back from edges) | 3 | 60 | Sunday, gusts < 40 km/h | new domain · real dataset |

**Arc (the shape of the stay).** Adopt the Victoria Park stretch, one survey a
month to March, so four surveys make a winter series. Burn-watch after every heavy rain.
Then, with that data and business standing: join Bonnie Arbroath or an existing
pick, bring staff to the spring clean, and make one written submission to the
Neighbourhood Board.

### Sources (Atlas seed)

- SEPA, bathing waters for 2026: https://beta.sepa.scot/news/2025/bathing-waters-continue-to-perform-well-across-scotland-for-2026/
- The Courier, Tayside & Fife bathing water 2024/25: https://thecourier.co.uk/fp/news/dundee/5127909/latest-tayside-fife-bathing-water-quality-revealed-2024-25
- The Courier, SEPA probe into Arbroath burn pollution: https://thecourier.co.uk/fp/news/angus-mearns/868263/sepa-probe-admits-arbroath-burn-pollution-source-may-never-be-known
- Scottish Water, live overflow map: https://scottishwater.co.uk/Your-Home/Your-Waste-Water/Overflows/Live-Overflow-Map
- Scottish Wildlife Trust, Seaton Cliffs: https://scottishwildlifetrust.org.uk/?p=2287
- SWT, guided wildlife walk along Arbroath Cliffs: https://scottishwildlifetrust.org.uk/?p=1588644
- MCS, Arbroath East (Victoria Park) beach stretch: https://www.mcsuk.org/what-you-can-do/beach-clean/find-beach-clean/beach-stretches/arbroath-east-victoria-park-beach/
- The Courier, litter project at Arbroath harbour: https://www.thecourier.co.uk/fp/news/angus-mearns/820594/litter-concerns-sees-new-project-launched-at-arbroath-harbour/
- Keep Scotland Beautiful, Bonnie Arbroath: https://www.keepscotlandbeautiful.org/climate-and-nature-friendly-communities-network/find-out-about-each-community-group/bonnie-arbroath/
- Angus Council, Arbroath Plan for Neighbourhoods: https://www.angus.gov.uk/communities_and_people/arbroath_plan_for_neighbourhoods_programme
- MCS, West Links community clean-up (4 Apr 2026): https://mcsuk-production.herokuapp.com/beach-cleans/community-clean-up-west-links-04-04-2026
- The Courier, Great East Coast Beach Clean begins: https://thecourier.co.uk/fp/news/angus-mearns/4729816/great-east-coast-beach-clean-begins
- Invest in Angus, Innovation and Growth Business Grant guidance: https://investinangus.com/wp-content/uploads/2025/08/Angus-Innovation-and-Growth-Business-Grant-guidance-1.docx
- Business Gateway, Angus: https://www.bgateway.com/local-offices/angus
