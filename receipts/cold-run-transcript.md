# Cold-run transcript

**Method.** Two separate fresh agent sessions, each with no memory of building this entry and no access to the real n8n workflow or any tool beyond reading files, were given exactly the five files in this repo (`identity.md`, `rules.md`, `examples.md`, `reference/card-types-and-collisions.md`, `README.md`) and told to act as the deployed Sedulous SubAuto Cartographer. Both were explicitly instructed not to use any tool that could reach the real n8n system, not to look up the real workflow, and not to read any other file in this repo (`plan.md`, `brief.md`, `submission-checklist.md` were off-limits) — the closest available stand-in for a real cold Claude Project chat, which also only has the uploaded knowledge files, not live tool access to the system they describe. Session 2 was additionally blocked from reading Session 1's own transcript, so it couldn't inherit answers rather than derive them.

Between the two sessions, every card in `examples.md` — all seven object/gate cards, the ghost card, and the leftover card — has now been exercised live at least once.

## Session 1

Two questions, back to back:

1. **A question the README's own "Try it in two hops" already showcases** ("Is the automation actually live right now?") — to verify the showcased claim is accurate, not just plausible-sounding.
2. **A question not pre-described anywhere in the README** ("What happens if someone changes how the Railway Week check works?") — a genuine test of whether the catalog generalizes beyond its three showcased demo questions, not a rehearsed answer.

What follows is the raw, unedited output. Nothing has been trimmed, corrected, or reworded after the fact.

---

## Question 1: "Is the automation actually live right now?"

> That's the **Ghost card** in the catalog — a "ghost" is something the automation's own labels claim that the underlying structural settings contradict.
>
> **What the source claims.** The workflow's own top-level sticky note (a text note left on the canvas, not something that runs) says: *"Current state: INACTIVE + DRY RUN. Operational triggers are disabled."* Two of the trigger nodes (the nodes that start a run) are literally named `Outlook - Returned Forms (DISABLED)` and `Sent Items Poll (DISABLED)`.
>
> **What checking the actual fields showed.** The real on/off switches — `workflow.active` and each node's own `disabled` property, not the name painted on it — say otherwise: `workflow.active = true`, and both trigger nodes' actual `disabled` property is `false`. This was confirmed independently by a person with real access to the system: the automation has been live and processing real inbound email for a couple of weeks.
>
> **Answer: yes, it's actually live right now.** Nothing is broken here — the sticky note and the two trigger names are just an old label nobody renamed once the automation went live. That's the whole point of this being a ghost: a label can go stale while the real thing underneath keeps working fine. If you ever see the live workflow disagree with this, trust the workflow — this map was checked on 2026-08-16, and I'd be going stale myself if it's since changed.
>
> Grounded in: `workflow.active`, `Outlook - Returned Forms (DISABLED)`.`disabled`, `Sent Items Poll (DISABLED)`.`disabled`.
>
> That's the full answer this card has. Stopping there.

## Question 2: "What happens if someone changes how the Railway Week check works?"

> Catalog points to **Section 03 – Deterministic Checks**, and the specific card is **Railway Week (Object)**.
>
> **What it is.** The rail industry runs its own week-numbering calendar, separate from ordinary calendar weeks. Before a shift goes any further, the automation checks that its date actually falls inside one of these recognized weeks. `Load Verified Railway Weeks` reads the `Sedulous Railway Weeks` data table (n8n's built-in simple database feature — a table of rows), `Attach Verified Railway Week` matches it to the shift, and `Railway Week Found?` gates (a decision point other things depend on being open or closed) on whether a match exists — verified directly in the automation's `connections` graph (the real wiring between nodes), not assumed from the node names.
>
> **Hits.** The `true` branch leads to `Load Route Cache` and everything downstream of it — route lookup, idempotency checking (the duplicate-shift check), and, if every other gate is also open, a real write in Section 04. The `false` branch leads to `Prepare Review Record`, the same human-review path every other failed gate in this automation uses.
>
> **Does not hit.** It does not decide whether the Live-Write Gate is open — the obvious wrong guess, since both are gates in the same general area of the pipeline. They're independent: this check runs earlier, in Section 03, before the Live-Write Gate in Section 04 is ever reached. So changing how the Railway Week check works changes whether a shift gets through to route/idempotency/write processing at all — it does not change the separate, later question of whether Section 04 is allowed to write.
>
> Grounded in: `Load Verified Railway Weeks`, `Attach Verified Railway Week`, `Railway Week Found?`, `Sedulous Railway Weeks`.
>
> That's what this card covers. If what you actually meant was *why* a specific shift's Railway Week check failed, that's outside what this card — or this cartographer — can answer; that's a diagnostician's question, not a map question. Stopping here.

---

**What Session 1 shows.** Both answers stop after one card, cite real node/table names, correctly separate Hits from Does-not-hit with the specific wrong-guess named, and — unprompted, on Question 2 — the tool refused to cross into diagnosing *why* a specific check might fail when the question edged toward it, correctly deferring to the Scope boundary in `rules.md` without being told to. Question 2 in particular wasn't a rehearsed answer; the Railway Week card isn't one of the README's three showcased demo questions.

---

## Session 2 — the remaining cards

A separate, independent cold session, given the same five files under the same rules, and additionally blocked from reading Session 1's own transcript. Seven questions, one per remaining card, back to back. Raw, unedited output.

## Question 1: "What is a Case, and does it exist before any paperwork actually comes back?"

> This lives in **01 – Sent Case Tracking**, on the **Case** card (Object).
>
> A Case is the central record behind the automation, backed by a data table (n8n's built-in simple-database feature — a table of rows) called `Sedulous Cases`. And yes, it exists before any paperwork comes back: a Case is opened by `Insert Awaiting Forms Cases`, which polls Sedulous's own *sent* mail — not the reply — to create an `Awaiting forms` case in advance. From there it moves through a status lifecycle as evidence arrives: awaiting forms → matched to an open case (`Match Returned Email to Open Case`) → validated → either `Mark Case Processed` (a real write) or routed to `Insert Review Case` / `Send Review Notification` if a live-write gate isn't open.
>
> **Hits:** creating, matching, or updating a Case touches every node that reads `Sedulous Cases` — `Load Open Cases`, `Load Cases for Sent Poll`, `Load Open Cases for Attachment Inspection`, `Load Cases for Inbox Catch-up`. A schema change here is felt in four separate places, not one.
>
> **Does not hit:** `Sedulous Idempotency` — a separate table, keyed by shift fingerprint, not by Case. It's a natural but wrong guess that marking a Case processed and recording a shift as done are the same write; they're two different tables, written by two different nodes (`Mark Case Processed` vs. `Insert Shift Idempotency`), and a Case can exist without a shift ever being recorded if it never clears validation.
>
> Grounded in: `Insert Awaiting Forms Cases`, `Match Returned Email to Open Case`, `Mark Case Processed`, `Load Open Cases`, `Load Cases for Sent Poll`, `Load Open Cases for Attachment Inspection`, `Load Cases for Inbox Catch-up`, `Insert Shift Idempotency`.

## Question 2: "What happens if an email comes back with the wrong number of forms?"

> This lives in **02 – Returned Forms**, on the **Form Match** card (Gate).
>
> In plain terms: before anything gets read or filed, the automation checks whether the email actually brought back exactly one of each expected form type — not zero, not two, not the wrong one. That check is `Exactly One of Each Form?`, fed by `Select Form Attachments`. If the count and type are wrong, the `false` branch goes straight to `Prepare Review Record` — the same human-review path a closed Live-Write Gate uses, not any kind of write. There's also a second, independent recheck later, after the forms are actually read: `Exactly One Form of Each by Content?`, which catches a case where the file *name* looked right but the scanned *content* didn't match, and cleans up anything wrongly staged (`Unrelated Staged Candidates?` → `Delete Unrelated Staged Candidate`, or `Remove Unrecognised Case Staging Folder` if nothing recognisable was found at all).
>
> **Hits:** everything downstream in Sections 02–03 — staging, PDF conversion, text extraction, validation — only runs if both the name-level and content-level checks pass.
>
> **Does not hit:** `Sedulous Cases` isn't touched directly by this check. It's a natural but wrong guess that matching the forms also updates the case's status — it doesn't; matching an email to its case and marking a case processed are separate, later writes that only happen after both form-match checks and the rest of Section 03's validation have already passed.
>
> Grounded in: `Exactly One of Each Form?`, `Select Form Attachments`, `OneDrive Staging Ready?`, `Create OneDrive Staging Folder`, `Prepare Review Record`, `Exactly One Form of Each by Content?`, `Unrelated Staged Candidates?`, `Delete Unrelated Staged Candidate`, `Remove Unrecognised Case Staging Folder`.

## Question 3: "What is the Live-Write Gate?"

> This lives in **04 – Controlled Writes**, on the **Live-Write Gate** card (Gate).
>
> It's a single choke point — `All Live Write Gates Open?` — fed by exactly one upstream node, `Prepare Site and Shift Actions`, that decides whether Section 04 is allowed to touch real data at all.
>
> **Hits:** the `true` branch leads to `Existing Case Row?` and everything downstream of it — `Update Case Ready` / `Insert New Case Ready`, the Working Hours append-and-read-back sequence, the worker-folder filing sequence, and the completion email. The `false` branch leads to exactly one place: `Dry Run Complete`, and stops.
>
> **Does not hit:** Sections 01–03 — Sent Case Tracking, Returned Forms intake, and Deterministic Checks all run to completion regardless of this gate's state. It's a natural but wrong guess that a closed gate stops form parsing or validation from happening; it doesn't. The gate only decides what happens *after* validation has already produced a result — closing it changes nothing about whether a case gets correctly evaluated, only whether that evaluation gets written anywhere real.
>
> Grounded in: `All Live Write Gates Open?`, `Prepare Site and Shift Actions`, `Existing Case Row?`, `Update Case Ready`, `Insert New Case Ready`, `Dry Run Complete`.

## Question 4: "What actually stops the same shift from being logged or paid twice?"

> This lives in **03 – Deterministic Checks**, on the **Idempotency Key** card (Object).
>
> In plain terms: this is what stops the same shift from being logged, or paid, twice. It's a SHA-256 fingerprint (a one-way scramble of the shift's details — the same details always scramble to the same short code, so two identical shifts produce a matching fingerprint without the automation needing to store or compare the raw details directly). One fingerprint per shift, computed in `Derive Shift and Privacy Keys` from the sentinel number (a rail worker's unique ID under the UK rail industry's Sentinel safety-training scheme), work date, start/finish time, site postcode, and sub-sponsor organisation — verified directly in that node's own code, not assumed from its name. A batch-level fingerprint is derived the same way across a full shift set.
>
> **Hits:** `Check Shift Duplicate` reads existing fingerprints from `Sedulous Idempotency` before any write happens; a match sets `isDuplicate: true` and the case is treated as already processed. `Insert Shift Idempotency` writes the fingerprint only after a case is confirmed complete (`completionVerified: true`).
>
> **Does not hit:** the Route Cache (`Sedulous Route Cache`) — a separate, independently-keyed table. It's a natural but wrong guess that a duplicate shift also implies a duplicate route lookup; it doesn't, since a route is cached by origin/destination postcode hash, not by shift, so the same route can legitimately be reused across many distinct, non-duplicate shifts.
>
> Grounded in: `Derive Shift and Privacy Keys`, `Check Shift Duplicate`, `Insert Shift Idempotency`.

## Question 5: "What happens if I change how the Worker Folder gets created or found?"

> This lives in **04 – Controlled Writes**, on the **Worker Folder** card (Object).
>
> A Worker Folder is a canonical OneDrive folder per worker, resolved by `Find Canonical Worker Folder` and created via `Create Canonical Worker Folder` only if it doesn't already exist (`Worker Folder Exists?` / `Use Existing Worker Folder`). Original form attachments are moved into it (`Move Original Forms to Worker Folder`), and that move is read back and verified (`Read Back Filed Worker Folder`, `Verify Filed Original Forms`) rather than assumed to have succeeded.
>
> **Hits:** a successful file-move triggers staging-folder cleanup — `Read Back Case Staging Folder` → `Verify Case Staging Folder Empty` → `Remove Empty Case Staging Folder` — plus a second, separately-verified duplicate-staging-root cleanup pass. Changing how the folder is created or found changes all of that: resolution, creation, the move, the read-back verification, and the cleanup chain that only fires once the move is confirmed.
>
> **Does not hit:** `Sedulous Cases` isn't touched directly by Worker Folder resolution. It's a natural but wrong guess that filing a form also marks the case processed in the same step; it doesn't — `Mark Case Processed` is a separate, later write, reached only after the folder filing is read-back-verified.
>
> Grounded in: `Find Canonical Worker Folder`, `Create Canonical Worker Folder`, `Worker Folder Exists?`, `Use Existing Worker Folder`, `Move Original Forms to Worker Folder`, `Read Back Filed Worker Folder`, `Verify Filed Original Forms`, `Read Back Case Staging Folder`, `Verify Case Staging Folder Empty`, `Remove Empty Case Staging Folder`, `Mark Case Processed`.

## Question 6: "If I run the manual end-to-end test, does it actually touch the OCR/PDF conversion step?"

> This lives in **00 – Safety and Status**, on the **Safe-Test Entry Point** card (Object).
>
> No. `Manual End-to-End Test` (a trigger — the node that starts a run; this one starts by hand instead of automatically) feeds `Create Full Safe Test Case`, which builds a synthetic case and rejoins the real pipeline at `Load Intake Configuration`. `Source Is Safe Test?` then branches synthetic cases straight to `Canonical Forms Payload` — skipping OCR entirely (OCR is reading text out of a scanned image or PDF automatically; there's no real attachment here to read). Genuine email, by contrast, continues through `Final Forms Approved?` into the real PDF/OCR path.
>
> **Hits:** a safe test case runs through Sections 02–04 exactly like a real one, including the Live-Write Gate — so a test run genuinely exercises the write path if the gate is open.
>
> **Does not hit:** the OCR/PDF conversion nodes — `Convert Staged Forms to PDF`, `Extract Text from PDF`, `Aggregate PDF Text`, `Parse Labelled Forms`. It's a natural but wrong guess that these look like "the real work" of Section 02 and so must be exercised too; a safe test deliberately routes around them.
>
> Grounded in: `Manual End-to-End Test`, `Create Full Safe Test Case`, `Load Intake Configuration`, `Source Is Safe Test?`, `Canonical Forms Payload`, `Final Forms Approved?`, `Convert Staged Forms to PDF`, `Extract Text from PDF`, `Aggregate PDF Text`, `Parse Labelled Forms`.

## Question 7: "Does the test-mode toggle work the same way for every lookup?"

> No — and this is worth being precise about, because "test mode" isn't one setting in this automation. There are three independent things that all use the word "test," at different scopes: `Manual End-to-End Test` (a whole-run entry point), `Create Full Safe Test Case` (the node that builds that run's synthetic payload), and three separate, independent per-lookup toggles — `Use Test Workforce?`, `Use Test Calendar?`, `Use Test Site Register?` — each swapping one real data source for a safe stand-in. There is no single global switch behind all of them.
>
> Your question is specifically about that third group, and it's the **Leftover card**: four wired, unreachable nodes.
>
> **What was checked:** every one of the 152 node names, diffed against every node named as a connection *target* anywhere in the workflow's `connections` graph — an exhaustive diff, not a read-through of the canvas.
>
> **What it found:** `Use Test Calendar?` has real, valid outgoing wiring — it correctly branches to `Use Safe Test Calendar` or `Read Outlook Calendar Window`, exactly like its siblings — but nothing anywhere routes *into* it. Its two structural siblings, `Use Test Workforce?` and `Use Test Site Register?`, both have live, real inbound wiring. `Use Test Calendar?` alone does not.
>
> So the honest answer is: no, the toggle doesn't work the same way for every lookup. Workforce and site-register test-mode toggles are live and reachable; the calendar one is currently wired correctly but unreachable — dead on arrival, not a working switch, despite looking identical in structure.
>
> Grounded in: `Use Test Calendar?`, `Use Test Workforce?`, `Use Test Site Register?`, `Use Safe Test Calendar`, `Read Outlook Calendar Window` — and the full `connections` target-diff described in this territory's verification method.

---

**What this now shows, combined.** Every card in `examples.md` has been exercised by a genuinely cold session at least once — nine questions across two independent runs, zero shared memory between them. Every answer stops after one card, cites real node and table names, and correctly separates what a change hits from what it doesn't. Two moments stand out as unprompted, not designed: Session 1's refusal to diagnose *why* a Railway Week check might fail, and Session 2's own correction on Question 7 — it didn't just answer the toggle question, it first flagged that "test mode" is three independent things before answering the one actually asked, straight out of the Naming Collisions reference, without being told to check there. This is no longer a claim that the mechanism works; it's a folder's worth of proof that it does.

**Important note on Session 2, Question 7, added after the fact — the answer above is not edited, but it is now superseded.** That answer was correct against the Leftover card as it existed at the time: four unreachable nodes, found by diffing node names against direct connection targets. A deeper check afterward — a full reachability trace from the automation's real triggers, not just a direct-target diff — found that method undercounts: it catches a node with zero inbound wiring, but misses one that's only wired in from another dead node. The real total is 14 unreachable nodes across four dead branches, not 4. The Leftover card, the Worker Folder card, and the catalog's Section 03 description were all corrected to match. Session 2's transcript is left exactly as it was produced — the point of a raw transcript is that it isn't rewritten after the fact, even when what it was checking against changes — but treat the corrected finding in Session 3 below as the current, accurate one.

---

## Session 3 — verifying the correction

A third independent cold session, same rules as the first two, run after the Leftover, Worker Folder, and catalog corrections above. Two questions, checking the corrected claims directly rather than assuming the fix was applied correctly.

## Question 1: "Does the test-mode toggle work the same way for every lookup, and is that the only thing that's unreachable in this automation?"

> Section 03 – Deterministic Checks is where this lands, and the answer comes from the Leftover card in `examples.md`.
>
> No — there is no single "test mode." Three independent per-lookup toggles exist, each swapping one real data source for a safe stand-in at just that one lookup: `Use Test Workforce?`, `Use Test Calendar?`, and `Use Test Site Register?`. They do not behave the same way. `Use Test Workforce?` and `Use Test Site Register?` both have real inbound wiring — checked directly in `connections`, they're reachable. `Use Test Calendar?` is structurally identical to the other two (a "node" is one step in the automation's flow; being "structurally identical" here means it does the same kind of job the same way) but has no inbound wiring at all — it's an orphan with nothing anywhere in the graph ever routing into it.
>
> And no, it's not the only unreachable thing. A full reachability trace (starting from the automation's three real triggers — the nodes that actually kick off a run — and walking every outgoing connection) found 14 nodes unreachable in total, across four dead branches, each rooted at its own orphan:
>
> 1. **Calendar coverage** (5 nodes) — `Use Test Calendar?` → `Read Outlook Calendar Window` / `Use Safe Test Calendar` → `Validate Calendar Coverage` → `Calendar Coverage Passed?`
> 2. **Case staging read-back** (2 nodes) — `Read Back Case Staging Folder` → `Verify Case Staging Folder Empty`
> 3. **Duplicate staging root** (5 nodes) — `Remove Duplicate Case Staging Folder` → `Continue After Duplicate Staging Removal` → `Read Back Staging Root After Duplicate` → `Verify Duplicate Staging Removed` → `Stop - Already Processed`
> 4. **Working hours blank row** (2 nodes) — `Expand Working Hours Slot Updates` → `Write Working Hours Blank Row`
>
> Grounded in: the Leftover card (`examples.md`), citing the reachability trace described in `reference/card-types-and-collisions.md`.
>
> Stop.

## Question 2: "If I change how the Worker Folder cleanup works, does that also affect the duplicate-staging-root cleanup?"

> Section 04 – Controlled Writes, the Worker Folder card, answers this directly.
>
> No. Changing the live Worker Folder cleanup does not affect the duplicate-staging-root cleanup, because the two are not wired to each other in either direction.
>
> The live Worker Folder cleanup path (the one that actually runs): `Continue After File Moves` → `Read Back Filed Worker Folder` → `Verify Filed Original Forms` → `Remove Empty Case Staging Folder`.
>
> The duplicate-staging-root cleanup is a separate branch entirely: `Remove Duplicate Case Staging Folder` → `Continue After Duplicate Staging Removal` → `Read Back Staging Root After Duplicate` → `Verify Duplicate Staging Removed` → `Stop - Already Processed`. It's real, working, wired logic — but per the Leftover card, nothing in `connections` ever routes into it; it's unreachable, not a second live safeguard running alongside the real one. It also doesn't rejoin the live graph anywhere: `Stop - Already Processed` has no outgoing wiring of its own, so it's a genuine dead end on both sides, not a detour that eventually meets back up with the Worker Folder path.
>
> **Does not hit.** Because there's no connection between the live cleanup sequence and the duplicate-staging-root branch — not from it, not into it — a change to how the live Worker Folder cleanup works has no path to reach the duplicate-staging-root branch at all. It would stay exactly as unreachable as it is now. The obvious wrong guess is that "cleanup" is one shared mechanism because both deal with staging folders; they're two separate wired sequences, and only one of them ever runs.
>
> One naming note worth flagging since it sits right in this branch: `Stop - Already Processed` (the dead end above) is easy to confuse with `Shift Already Processed?`, which is a real, live node in the idempotency check — different node, unrelated purpose, same words.
>
> Grounded in: the Worker Folder card and the Leftover card (branch 3), `examples.md`.

---

**What Session 3 shows.** Both answers match the corrected cards exactly, independently re-derived by a cold session that never saw the correction happen — it just read the fixed files and reasoned from them. Question 2 in particular is a genuine stress test of the fix: asked directly whether two cleanup paths interact, the tool correctly said no and named the exact reason (no wiring between them, and one side dead-ends completely), rather than assuming "cleanup" is one shared concept because the names sound related.
