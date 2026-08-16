# Cold-run transcript

**Method.** A fresh agent session, with no memory of building this entry and no access to the real n8n workflow or any tool beyond reading files, was given exactly the five files in this repo (`identity.md`, `rules.md`, `examples.md`, `reference/card-types-and-collisions.md`, `README.md`) and told to act as the deployed Sedulous SubAuto Cartographer. It was explicitly instructed not to use any tool that could reach the real n8n system, not to look up the real workflow, and not to read any other file in this repo (`plan.md`, `brief.md`, `submission-checklist.md` were off-limits) — the closest available stand-in for a real cold Claude Project chat, which also only has the uploaded knowledge files, not live tool access to the system they describe.

Two questions were asked in one session, back to back:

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

**What this shows.** Both answers stop after one card, cite real node/table names, correctly separate Hits from Does-not-hit with the specific wrong-guess named, and — unprompted, on Question 2 — the tool refused to cross into diagnosing *why* a specific check might fail when the question edged toward it, correctly deferring to the Scope boundary in `rules.md` without being told to. Question 2 in particular wasn't a rehearsed answer; the Railway Week card isn't one of the README's three showcased demo questions.
