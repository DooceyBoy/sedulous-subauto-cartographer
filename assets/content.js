window.CARTOGRAPHER_CONTENT = {
  "sections": [
    {
      "id": "00",
      "title": "Safety and Status",
      "description": "The manual self-test entry point and the config/gate checks everything else depends on. See the **Safe-Test Entry Point** card.",
      "cardNames": [
        "Safe-Test Entry Point"
      ],
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#the-catalog"
    },
    {
      "id": "01",
      "title": "Sent Case Tracking",
      "description": "Polls Sedulous's own sent mail to open `Awaiting forms` cases before a reply ever arrives — the record exists before the paperwork does. See the **Case** card.",
      "cardNames": [
        "Case"
      ],
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#the-catalog"
    },
    {
      "id": "02",
      "title": "Returned Forms",
      "description": "Matches an inbound email's attachments against the two expected form types, stages the originals, converts them to PDF, and extracts labelled text. See the **Form Match** card.",
      "cardNames": [
        "Form Match"
      ],
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#the-catalog"
    },
    {
      "id": "03",
      "title": "Deterministic Checks",
      "description": "Cross-checks the parsed forms against the workforce register, calendar, postcode/date/time validity, and a cached or freshly-computed route — everything that has to be true before a write is trusted. See the **Idempotency Key** and **Railway Week** cards.",
      "cardNames": [
        "Idempotency Key",
        "Railway Week"
      ],
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#the-catalog"
    },
    {
      "id": "04",
      "title": "Controlled Writes",
      "description": "The only section allowed to touch real Excel/OneDrive data, and only if every gate is open. See the **Live-Write Gate** and **Worker Folder** cards.",
      "cardNames": [
        "Live-Write Gate",
        "Worker Folder"
      ],
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#the-catalog"
    }
  ],
  "cards": [
    {
      "name": "Case",
      "type": "Object",
      "section": "01",
      "plainTerms": null,
      "whatItIs": "The central record, backed by the `Sedulous Cases` data table. A Case is opened before the paperwork exists (Section 01, `Insert Awaiting Forms Cases`) and moves through a status lifecycle as evidence arrives: awaiting forms → matched to an open case (`Match Returned Email to Open Case`) → validated (Section 03) → either `Mark Case Processed` (real write path) or routed to `Insert Review Case` / `Send Review Notification` when a live-write gate isn't open.",
      "hits": "Creating, matching, or updating a Case touches every node that reads `Sedulous Cases`: `Load Open Cases`, `Load Cases for Sent Poll`, `Load Open Cases for Attachment Inspection`, `Load Cases for Inbox Catch-up` — a schema change here is felt in four separate places, not one.",
      "doesNotHit": "The Idempotency table (`Sedulous Idempotency`) is a separate object keyed by shift fingerprint, not by Case — the obvious wrong guess is that marking a Case processed and recording a shift as done are the same write. They're two different tables, written by two different nodes (`Mark Case Processed` vs. `Insert Shift Idempotency`), and a Case can exist without a shift ever being recorded if it never clears validation.",
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#card-case-object"
    },
    {
      "name": "Form Match",
      "type": "Gate",
      "section": "02",
      "plainTerms": "Before anything gets read or filed, the automation checks: did this email actually bring back exactly one of each expected form — not zero, not two, not the wrong one?",
      "whatItIs": "`Exactly One of Each Form?`, fed by `Select Form Attachments`. Verified in `connections`: the `true` branch leads to `OneDrive Staging Ready?`, which itself gates whether `Create OneDrive Staging Folder` runs; the `false` branch goes straight to `Prepare Review Record` — the same human-review path a closed Live-Write Gate uses, not a live write. A second, independent recheck happens later, after the forms are actually read: `Exactly One Form of Each by Content?` catches a case where the file *name* looked right but the scanned *content* didn't match, and cleans up anything staged that doesn't belong (`Unrelated Staged Candidates?` → `Delete Unrelated Staged Candidate`, or `Remove Unrecognised Case Staging Folder` if nothing recognisable was found at all).",
      "hits": "Everything downstream in Section 02–03 depends on this passing: staging, PDF conversion, text extraction, and validation only run if both the name-level and content-level checks pass.",
      "doesNotHit": "It does not touch `Sedulous Cases` directly — the obvious wrong guess is that matching the forms also updates the case's status. It doesn't; matching an email to its case (`Match Returned Email to Open Case`) and marking a case processed (`Mark Case Processed`) are separate, later writes that only happen after both form-match checks and the rest of Section 03's validation have already passed.",
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#card-form-match-gate"
    },
    {
      "name": "Live-Write Gate",
      "type": "Gate",
      "section": "04",
      "plainTerms": null,
      "whatItIs": "`All Live Write Gates Open?` — a single choke point, fed by exactly one upstream node (`Prepare Site and Shift Actions`), that decides whether Section 04 is allowed to touch real data at all.",
      "hits": "Verified directly in `connections`: the `true` branch leads to `Existing Case Row?` and everything downstream of it — `Update Case Ready` / `Insert New Case Ready`, the Working Hours append-and-read-back sequence, the worker-folder filing sequence, and the completion email. The `false` branch leads to exactly one place: `Dry Run Complete`, and stops.",
      "doesNotHit": "Sections 01–03 — Sent Case Tracking, Returned Forms intake, and Deterministic Checks all run to completion regardless of this gate's state. The obvious wrong guess is that a closed gate stops form parsing or validation from happening; it doesn't. The gate only decides what happens *after* validation has already produced a result — closing it changes nothing about whether a case gets correctly evaluated, only whether the evaluation gets written anywhere real.",
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#card-live-write-gate-gate"
    },
    {
      "name": "Idempotency Key",
      "type": "Object",
      "section": "03",
      "plainTerms": "This is what stops the same shift from being logged, or paid, twice.",
      "whatItIs": "A SHA-256 fingerprint (a one-way scramble of the shift's details — the same details always scramble to the same short code, so two identical shifts produce a matching fingerprint without the automation needing to store or compare the original details directly), one per shift, computed in `Derive Shift and Privacy Keys` from sentinel number (a rail worker's unique ID under the UK rail industry's Sentinel safety-training scheme), work date, start/finish time, site postcode, and sub-sponsor organisation (the company vouching for that worker's access to the site, under the main contractor) — verified directly in that node's own code, not assumed from its name. A batch-level fingerprint is derived the same way across a full shift set. Postcodes feeding the route cache are hashed too before being used as a cache key, a real privacy-preserving design choice, not just a documentation claim.",
      "hits": "`Check Shift Duplicate` reads existing fingerprints from `Sedulous Idempotency` before any write happens; a match sets `isDuplicate: true` and the case is treated as already processed. `Insert Shift Idempotency` writes the fingerprint only after a case is confirmed complete (`completionVerified: true`).",
      "doesNotHit": "The Route Cache (`Sedulous Route Cache`) is a separate, independently-keyed table — the obvious wrong guess is that a duplicate shift also implies a duplicate route lookup. It doesn't: a route is cached by origin/destination postcode hash, not by shift, so the same route can legitimately be reused across many distinct, non-duplicate shifts.",
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#card-idempotency-key-object"
    },
    {
      "name": "Railway Week",
      "type": "Object",
      "section": "03",
      "plainTerms": "The rail industry runs its own week-numbering calendar, separate from ordinary calendar weeks. Before a shift goes any further, the automation checks that its date actually falls inside one of these recognized weeks.",
      "whatItIs": "`Load Verified Railway Weeks` reads the `Sedulous Railway Weeks` table, `Attach Verified Railway Week` matches it to the shift, and `Railway Week Found?` gates on whether a match exists — verified directly in `connections`.",
      "hits": "The `true` branch leads to `Load Route Cache` and everything after it — route lookup, idempotency checking, and (if every other gate is also open) a real write. The `false` branch leads to `Prepare Review Record`, the same human-review path every other failed gate in this automation uses.",
      "doesNotHit": "It does not decide whether the Live-Write Gate is open — the obvious wrong guess, since both are gates in the same general area of the pipeline. They're independent: this check runs earlier, in Section 03, before the Live-Write Gate in Section 04 is ever reached.",
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#card-railway-week-object"
    },
    {
      "name": "Worker Folder",
      "type": "Object",
      "section": "04",
      "plainTerms": null,
      "whatItIs": "A canonical OneDrive folder per worker, resolved by `Find Canonical Worker Folder` and created via `Create Canonical Worker Folder` only if it doesn't already exist (`Worker Folder Exists?` / `Use Existing Worker Folder`). Original form attachments are moved into it (`Move Original Forms to Worker Folder`) and the move is read back and verified (`Read Back Filed Worker Folder`, `Verify Filed Original Forms`) rather than assumed to have succeeded.",
      "hits": "A successful file-move triggers staging-folder cleanup: `Read Back Case Staging Folder` → `Verify Case Staging Folder Empty` → `Remove Empty Case Staging Folder`, plus a second, separately-verified duplicate-staging-root cleanup pass.",
      "doesNotHit": "Worker Folder resolution does not touch `Sedulous Cases` directly — the obvious wrong guess is that filing a form also marks the case processed in the same step. It doesn't; `Mark Case Processed` is a separate, later write in the sequence, reached only after the folder filing is read-back-verified.",
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#card-worker-folder-object"
    },
    {
      "name": "Safe-Test Entry Point",
      "type": "Object",
      "section": "00",
      "plainTerms": null,
      "whatItIs": "`Manual End-to-End Test` (a trigger — the node that starts a run; this one starts by hand instead of automatically) feeding `Create Full Safe Test Case`, which builds a synthetic case and rejoins the exact same pipeline real email uses, at `Load Intake Configuration`. Initially assumed this might be dead dev scaffolding — checked the wiring instead of guessing, and it isn't: `Source Is Safe Test?` branches synthetic cases straight to `Canonical Forms Payload` (skipping OCR entirely — OCR is reading text out of a scanned image or PDF automatically, and there's no real attachment here to read) while genuine email continues through `Final Forms Approved?` into the real PDF/OCR path.",
      "hits": "A safe test case runs through Sections 02–04 exactly like a real one, including the Live-Write Gate — so a test run genuinely exercises the write path if the gate is open, which is presumably why it exists.",
      "doesNotHit": "It does not touch the OCR/PDF conversion nodes (`Convert Staged Forms to PDF`, `Extract Text from PDF`, `Aggregate PDF Text`, `Parse Labelled Forms`) — the obvious wrong guess, since those look like \"the real work\" of Section 02. A safe test deliberately routes around them.",
      "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#card-safe-test-entry-point-object"
    }
  ],
  "ghost": {
    "name": "the \"(DISABLED)\" label",
    "sourceClaim": "The workflow's own top-level sticky note: *\"Current state: INACTIVE + DRY RUN. Operational triggers are disabled.\"* Two trigger node names: `Outlook - Returned Forms (DISABLED)` and `Sent Items Poll (DISABLED)`.",
    "checkedReality": "The automation's real on/off switches — `workflow.active` and each node's own `disabled` property, not a label someone typed — say otherwise: `workflow.active = true`, and both trigger nodes' actual `disabled` property = `false`. Confirmed independently by Jude directly: the automation has been live and processing real inbound email for a couple of weeks. Nothing is actually broken here — the trigger names and the sticky note are just an old label nobody renamed once it went live, not a sign of any problem with the automation itself.",
    "whyItMatters": "`(DISABLED)` is a name — it's load-bearing text baked into two node names and a sticky note. And there is no wiring behind it: no `disabled: true` on either node, no gate anywhere in `connections` that actually enforces an off state. The name asserts something the graph does not build. Not a hypothetical constructed for a demo, and not a malfunction either — just proof that a name can quietly go stale while the real thing underneath keeps working fine. A reader who trusted the sticky note or the node names would still believe the automation was off, two weeks after it wasn't. This is exactly why `rules.md`'s live/leftover/ghost rule forbids checking names or notes: this territory is proof of why.",
    "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/examples.md#ghost-card-the-disabled-label"
  },
  "transcript": {
    "question": "\"Is the automation actually live right now?\"",
    "answer": "That's the **Ghost card** in the catalog — a \"ghost\" is something the automation's own labels claim that the underlying structural settings contradict.\n\n**What the source claims.** The workflow's own top-level sticky note (a text note left on the canvas, not something that runs) says: *\"Current state: INACTIVE + DRY RUN. Operational triggers are disabled.\"* Two of the trigger nodes (the nodes that start a run) are literally named `Outlook - Returned Forms (DISABLED)` and `Sent Items Poll (DISABLED)`.\n\n**What checking the actual fields showed.** The real on/off switches — `workflow.active` and each node's own `disabled` property, not the name painted on it — say otherwise: `workflow.active = true`, and both trigger nodes' actual `disabled` property is `false`. This was confirmed independently by a person with real access to the system: the automation has been live and processing real inbound email for a couple of weeks.\n\n**Answer: yes, it's actually live right now.** Nothing is broken here — the sticky note and the two trigger names are just an old label nobody renamed once the automation went live. That's the whole point of this being a ghost: a label can go stale while the real thing underneath keeps working fine. If you ever see the live workflow disagree with this, trust the workflow — this map was checked on 2026-08-16, and I'd be going stale myself if it's since changed.\n\nGrounded in: `workflow.active`, `Outlook - Returned Forms (DISABLED)`.`disabled`, `Sent Items Poll (DISABLED)`.`disabled`.\n\nThat's the full answer this card has. Stopping there.",
    "sourceUrl": "https://github.com/DooceyBoy/sedulous-subauto-cartographer/blob/master/receipts/cold-run-transcript.md#question-1-is-the-automation-actually-live-right-now"
  }
};
