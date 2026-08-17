# Examples

One worked map of one real, live territory: the `Sedulous SubAuto` n8n automation, 152 nodes, pulled directly from the live system and checked field-by-field rather than read from its own labels. Every claim below cites the exact node name(s) it's grounded in and how it was checked. Verified against a live export dated 2026-08-16 — see `reference/card-types-and-collisions.md` for what that means if the workflow has since changed.

---

## The catalog

Five sections, matching the workflow's own top-level grouping. This is the front door — start here, pick one door, then open at most one card from it.

Seven noun/gate cards follow. Kept deliberately, not padded: each covers a different section's real mechanism (one per section, no card restates another), and every one is graph-verified rather than asserted. If that's still more than a reader wants, the catalog table above is enough on its own to answer most section-level questions without opening any card at all.

| Section | What lives here |
|---|---|
| **00 – Safety and Status** | The manual self-test entry point and the config/gate checks everything else depends on. See the **Safe-Test Entry Point** card. |
| **01 – Sent Case Tracking** | Polls Sedulous's own sent mail to open `Awaiting forms` cases before a reply ever arrives — the record exists before the paperwork does. See the **Case** card. |
| **02 – Returned Forms** | Matches an inbound email's attachments against the two expected form types, stages the originals, converts them to PDF, and extracts labelled text. See the **Form Match** card. |
| **03 – Deterministic Checks** | Cross-checks the parsed forms against the workforce register, postcode/date/time validity, and a cached or freshly-computed route — everything that has to be true before a write is trusted. A calendar-coverage check is wired here too, but it's currently unreachable — see the **Leftover** card. See also the **Idempotency Key** and **Railway Week** cards. |
| **04 – Controlled Writes** | The only section allowed to touch real Excel/OneDrive data, and only if every gate is open. See the **Live-Write Gate** and **Worker Folder** cards. |

---

## Card: Case (Object)

**What it is.** The central record, backed by the `Sedulous Cases` data table. A Case is opened before the paperwork exists (Section 01, `Insert Awaiting Forms Cases`) and moves through a status lifecycle as evidence arrives: awaiting forms → matched to an open case (`Match Returned Email to Open Case`) → validated (Section 03) → either `Mark Case Processed` (real write path) or routed to `Insert Review Case` / `Send Review Notification` when a live-write gate isn't open.

**Hits.** Creating, matching, or updating a Case touches every node that reads `Sedulous Cases`: `Load Open Cases`, `Load Cases for Sent Poll`, `Load Open Cases for Attachment Inspection`, `Load Cases for Inbox Catch-up` — a schema change here is felt in four separate places, not one.

**Does not hit.** The Idempotency table (`Sedulous Idempotency`) is a separate object keyed by shift fingerprint, not by Case — the obvious wrong guess is that marking a Case processed and recording a shift as done are the same write. They're two different tables, written by two different nodes (`Mark Case Processed` vs. `Insert Shift Idempotency`), and a Case can exist without a shift ever being recorded if it never clears validation.

---

## Card: Form Match (Gate)

**In plain terms.** Before anything gets read or filed, the automation checks: did this email actually bring back exactly one of each expected form — not zero, not two, not the wrong one?

**What it is.** `Exactly One of Each Form?`, fed by `Select Form Attachments`. Verified in `connections`: the `true` branch leads to `OneDrive Staging Ready?`, which itself gates whether `Create OneDrive Staging Folder` runs; the `false` branch goes straight to `Prepare Review Record` — the same human-review path a closed Live-Write Gate uses, not a live write. A second, independent recheck happens later, after the forms are actually read: `Exactly One Form of Each by Content?` catches a case where the file *name* looked right but the scanned *content* didn't match, and cleans up anything staged that doesn't belong (`Unrelated Staged Candidates?` → `Delete Unrelated Staged Candidate`, or `Remove Unrecognised Case Staging Folder` if nothing recognisable was found at all).

**Hits.** Everything downstream in Section 02–03 depends on this passing: staging, PDF conversion, text extraction, and validation only run if both the name-level and content-level checks pass.

**Does not hit.** It does not touch `Sedulous Cases` directly — the obvious wrong guess is that matching the forms also updates the case's status. It doesn't; matching an email to its case (`Match Returned Email to Open Case`) and marking a case processed (`Mark Case Processed`) are separate, later writes that only happen after both form-match checks and the rest of Section 03's validation have already passed.

---

## Card: Live-Write Gate (Gate)

**What it is.** `All Live Write Gates Open?` — a single choke point, fed by exactly one upstream node (`Prepare Site and Shift Actions`), that decides whether Section 04 is allowed to touch real data at all.

**Hits.** Verified directly in `connections`: the `true` branch leads to `Existing Case Row?` and everything downstream of it — `Update Case Ready` / `Insert New Case Ready`, the Working Hours append-and-read-back sequence, the worker-folder filing sequence, and the completion email. The `false` branch leads to exactly one place: `Dry Run Complete`, and stops.

**Does not hit.** Sections 01–03 — Sent Case Tracking, Returned Forms intake, and Deterministic Checks all run to completion regardless of this gate's state. The obvious wrong guess is that a closed gate stops form parsing or validation from happening; it doesn't. The gate only decides what happens *after* validation has already produced a result — closing it changes nothing about whether a case gets correctly evaluated, only whether the evaluation gets written anywhere real.

---

## Card: Idempotency Key (Object)

**In plain terms.** This is what stops the same shift from being logged, or paid, twice.

**What it is.** A SHA-256 fingerprint (a one-way scramble of the shift's details — the same details always scramble to the same short code, so two identical shifts produce a matching fingerprint without the automation needing to store or compare the original details directly), one per shift, computed in `Derive Shift and Privacy Keys` from sentinel number (a rail worker's unique ID under the UK rail industry's Sentinel safety-training scheme), work date, start/finish time, site postcode, and sub-sponsor organisation (the company vouching for that worker's access to the site, under the main contractor) — verified directly in that node's own code, not assumed from its name. A batch-level fingerprint is derived the same way across a full shift set. Postcodes feeding the route cache are hashed too before being used as a cache key, a real privacy-preserving design choice, not just a documentation claim.

**Hits.** `Check Shift Duplicate` reads existing fingerprints from `Sedulous Idempotency` before any write happens; a match sets `isDuplicate: true` and the case is treated as already processed. `Insert Shift Idempotency` writes the fingerprint only after a case is confirmed complete (`completionVerified: true`).

**Does not hit.** The Route Cache (`Sedulous Route Cache`) is a separate, independently-keyed table — the obvious wrong guess is that a duplicate shift also implies a duplicate route lookup. It doesn't: a route is cached by origin/destination postcode hash, not by shift, so the same route can legitimately be reused across many distinct, non-duplicate shifts.

---

## Card: Railway Week (Object)

**In plain terms.** The rail industry runs its own week-numbering calendar, separate from ordinary calendar weeks. Before a shift goes any further, the automation checks that its date actually falls inside one of these recognized weeks.

**What it is.** `Load Verified Railway Weeks` reads the `Sedulous Railway Weeks` table, `Attach Verified Railway Week` matches it to the shift, and `Railway Week Found?` gates on whether a match exists — verified directly in `connections`.

**Hits.** The `true` branch leads to `Load Route Cache` and everything after it — route lookup, idempotency checking, and (if every other gate is also open) a real write. The `false` branch leads to `Prepare Review Record`, the same human-review path every other failed gate in this automation uses.

**Does not hit.** It does not decide whether the Live-Write Gate is open — the obvious wrong guess, since both are gates in the same general area of the pipeline. They're independent: this check runs earlier, in Section 03, before the Live-Write Gate in Section 04 is ever reached.

---

## Card: Worker Folder (Object)

**What it is.** A canonical OneDrive folder per worker, resolved by `Find Canonical Worker Folder` and created via `Create Canonical Worker Folder` only if it doesn't already exist (`Worker Folder Exists?` / `Use Existing Worker Folder`). Original form attachments are moved into it (`Move Original Forms to Worker Folder`) and the move is read back and verified (`Read Back Filed Worker Folder`, `Verify Filed Original Forms`) rather than assumed to have succeeded.

**Hits.** A successful file-move triggers staging-folder cleanup: `Continue After File Moves` → `Read Back Filed Worker Folder` → `Verify Filed Original Forms` → `Remove Empty Case Staging Folder`. That last node also has a second way in — `Read Back Case Staging Folder` → `Verify Case Staging Folder Empty` — but nothing ever triggers that entry point; see the Leftover card. A separate duplicate-staging-root cleanup pass is wired nearby too, and it's also unreachable end to end, not a second live safeguard — same card.

**Does not hit.** Worker Folder resolution does not touch `Sedulous Cases` directly — the obvious wrong guess is that filing a form also marks the case processed in the same step. It doesn't; `Mark Case Processed` is a separate, later write in the sequence, reached only after the folder filing is read-back-verified.

---

## Card: Safe-Test Entry Point (Object)

**What it is.** `Manual End-to-End Test` (a trigger — the node that starts a run; this one starts by hand instead of automatically) feeding `Create Full Safe Test Case`, which builds a synthetic case and rejoins the exact same pipeline real email uses, at `Load Intake Configuration`. Initially assumed this might be dead dev scaffolding — checked the wiring instead of guessing, and it isn't: `Source Is Safe Test?` branches synthetic cases straight to `Canonical Forms Payload` (skipping OCR entirely — OCR is reading text out of a scanned image or PDF automatically, and there's no real attachment here to read) while genuine email continues through `Final Forms Approved?` into the real PDF/OCR path.

**Hits.** A safe test case runs through Sections 02–04 exactly like a real one, including the Live-Write Gate — so a test run genuinely exercises the write path if the gate is open, which is presumably why it exists.

**Does not hit.** It does not touch the OCR/PDF conversion nodes (`Convert Staged Forms to PDF`, `Extract Text from PDF`, `Aggregate PDF Text`, `Parse Labelled Forms`) — the obvious wrong guess, since those look like "the real work" of Section 02. A safe test deliberately routes around them.

---

## Ghost card: the "(DISABLED)" label

**What the source claims.** The workflow's own top-level sticky note: *"Current state: INACTIVE + DRY RUN. Operational triggers are disabled."* Two trigger node names: `Outlook - Returned Forms (DISABLED)` and `Sent Items Poll (DISABLED)`.

**What checking the actual fields showed.** The automation's real on/off switches — `workflow.active` and each node's own `disabled` property, not a label someone typed — say otherwise: `workflow.active = true`, and both trigger nodes' actual `disabled` property = `false`. Confirmed independently by Jude directly: the automation has been live and processing real inbound email for a couple of weeks. Nothing is actually broken here — the trigger names and the sticky note are just an old label nobody renamed once it went live, not a sign of any problem with the automation itself.

**Why this matters as a ghost, specifically.** `(DISABLED)` is a name — it's load-bearing text baked into two node names and a sticky note. And there is no wiring behind it: no `disabled: true` on either node, no gate anywhere in `connections` that actually enforces an off state. The name asserts something the graph does not build. Not a hypothetical constructed for a demo, and not a malfunction either — just proof that a name can quietly go stale while the real thing underneath keeps working fine. A reader who trusted the sticky note or the node names would still believe the automation was off, two weeks after it wasn't. This is exactly why `rules.md`'s live/leftover/ghost rule forbids checking names or notes: this territory is proof of why.

---

## Leftover card: fourteen wired, unreachable nodes across four dead branches

**What was checked, and why the first pass undercounted.** The first check diffed every node name against every node named as a connection *target* anywhere in `connections` — that catches a node with *zero* inbound wiring, but it misses a node that has inbound wiring *only from another dead node*. Re-checked properly with a full reachability trace, starting from the automation's three real triggers and walking every outgoing edge: 133 of 147 non-sticky nodes are reachable. **14 are not** — four true orphans, plus ten more nodes that only exist downstream of them.

**The four dead branches, each rooted at one orphan with no inbound wiring at all:**
1. **Calendar coverage** (5 nodes) — `Use Test Calendar?` → `Read Outlook Calendar Window` / `Use Safe Test Calendar` → `Validate Calendar Coverage` → `Calendar Coverage Passed?`. This one matters beyond itself: `Calendar Coverage Passed?`'s own outputs point at `Derive Shift and Privacy Keys` and `Prepare Review Record` — both real, live nodes — but the only way those are actually reached in practice is through `Unique Workforce Match?`, a completely different path. The calendar check the catalog used to describe as active is wired correctly and would work if triggered; it just never is.
2. **Case staging read-back** (2 nodes) — `Read Back Case Staging Folder` → `Verify Case Staging Folder Empty`. Rejoins the live graph at `Remove Empty Case Staging Folder`, which the real Worker Folder cleanup path also reaches — just never by this route.
3. **Duplicate staging root** (5 nodes) — `Remove Duplicate Case Staging Folder` → `Continue After Duplicate Staging Removal` → `Read Back Staging Root After Duplicate` → `Verify Duplicate Staging Removed` → `Stop - Already Processed`. This branch doesn't rejoin anything — `Stop - Already Processed` has no outgoing wiring at all. A genuine dead end, not a detour.
4. **Working hours blank row** (2 nodes) — `Expand Working Hours Slot Updates` → `Write Working Hours Blank Row`, rejoining live at `Continue After Working Hours Slot Updates`.

**The sharpest, most specific claim, still the lead example.** `Use Test Calendar?` has two structural siblings doing the identical job for other lookups: `Use Test Workforce?` and `Use Test Site Register?`. Both of those have live, real inbound wiring. `Use Test Calendar?` alone does not — so "does the test/live toggle work the same way for every lookup" is genuinely no, not a vague "some things look unused."

**One naming collision this surfaced.** Branch 3 dead-ends at a node called `Stop - Already Processed` — easy to confuse with `Shift Already Processed?`, a completely different, live node in the real idempotency check (fed by `Check Shift Duplicate`, see the Idempotency Key card). Same words, unrelated nodes; one is real, one never runs.

---

## One more Hits / Does not hit, standalone

**Change:** the Live-Write Gate's config (make it easier or harder to open).
**Hits:** every write in Section 04 — Case status updates, Working Hours rows, worker-folder filing, the completion email.
**Does not hit:** anything in Sections 01–03. The obvious wrong guess is that tightening the gate also makes form parsing or validation more conservative. It doesn't — parsing and validation run exactly the same either way; only what happens with a validated result changes.
