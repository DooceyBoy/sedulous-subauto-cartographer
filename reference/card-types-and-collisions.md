# Card types, walk order, and naming collisions

## The closed set of card types

Every card in `examples.md` is one of exactly five types. Nothing else gets added without extending this list first.

- **Section** — one of the workflow's five built-in groupings (`00` through `04`). A door in the catalog, not a card you open on its own — it points to the cards inside it.
- **Object** — something that persists: a data-table record, a filesystem folder, a computed key. Has a "what it is," a "hits," and a "does not hit."
- **Gate** — a single decision point that other things depend on being open or closed. Same three fields as an Object, but the identity is the decision itself, not a persisting thing.
- **Ghost** — a name and no wiring: a node's name (or a sticky note) makes a claim about state, and nothing in the graph actually backs that claim up — no `disabled: true`, no gate, nothing in `connections` enforcing it. Has a "what the source claims" and "what checking the actual fields showed," not a hits/does-not-hit — a ghost doesn't do anything, it misleads.
- **Leftover** — real, working, wired-for-output logic that nothing ever routes into. Has a "what was checked" (the verification method) and "what it found," plus a specific, contrastable claim wherever possible (a working sibling doing the identical job, so the gap is checkable, not just asserted).

## Walk order

1. Open `examples.md`'s catalog table. Pick the section that plausibly holds the answer, or skip straight to a named card if you already know which noun you're asking about.
2. Open exactly one card.
3. Read its Hits / Does not hit (or, for a Ghost, its claim-vs-check pair).
4. Stop. If the answer isn't there, say which card is missing rather than loading the rest of `examples.md` or the full workflow export.

## Naming collisions in this territory

**"Configuration."** Three distinct senses, easy to conflate:
1. The literal data table `Sedulous Configuration` — one specific object.
2. The node-name pattern `Load [X] Configuration` — `Load Intake Configuration` and `Load Sent Poll Configuration` both read the *same* `Sedulous Configuration` table, just at different points in the pipeline. Two node names, one underlying object.
3. The `config.*` field namespace (`config.workforce_workbook_item_id`, `config.staging_root_item_id`, and others) — this is the *shape of the data returned by* reading the Configuration table, threaded through nearly every downstream HTTP request as `{{$json.config....}}`. It's not a separate object; it's the previous two, carried forward.

A reader asking "what is Configuration" needs to know which of these three they mean before a card can answer usefully — the object, the two nodes that load it, or the field namespace it produces.

**"Test."** Three independent things that all use the word, at different scopes:
1. `Manual End-to-End Test` — a whole-run entry point (see the Safe-Test Entry Point card). Fires the entire pipeline with a synthetic case.
2. `Use Test Workforce?` / `Use Test Calendar?` / `Use Test Site Register?` — three *independent* per-lookup toggles, each swapping one real data source for a safe stand-in. There is no single global "test mode" switch; each of these three gates is separate, and (per the Leftover card) they don't even currently behave the same way — the calendar one is unreachable, the other two aren't.
3. `Create Full Safe Test Case` — the node that builds the synthetic payload for sense 1 above; it does not control senses 2.

Do not answer "is test mode on" as if it's one setting. It isn't, and the honest answer depends on which of the three above is being asked about.

**"Already Processed."** Two nodes, same words, unrelated: `Shift Already Processed?` is real and live — part of the actual idempotency check, fed by `Check Shift Duplicate` (see the Idempotency Key card). `Stop - Already Processed` is a dead end inside one of the Leftover card's unreachable branches — wired, named, and never runs. Don't assume a match on the name means a match on the node.

## Verification method — so a reader with real access can repeat it

Every claim in `examples.md` was checked this way, against a live export pulled directly from the automation itself, dated 2026-08-16:

- **Live/ghost status** — read `workflow.active` and each candidate node's own `disabled` field directly. Never inferred from a node's name or a sticky note.
- **Leftover status** — a full reachability trace from the automation's three real triggers, walking every outgoing edge in `connections.*.main[][].node`. Anything never reached is unreachable. (A simpler first pass — diffing every node name against every connection *target* — was tried first and undercounted: it catches a node with zero inbound wiring, but misses one that's only wired in from another dead node. The proper trace catches both; see the Leftover card's own account of what that difference found.) Checked structural siblings (nodes doing the same kind of job) for contrast wherever one existed.
- **Hits / Does not hit** — traced forward through `connections` from the node in question, following each branch to its actual named target, not assumed from the node's apparent purpose or its position in the canvas.
- **Mechanism claims** (e.g., the SHA-256 fingerprint) — read the actual `parameters.jsCode` of the relevant node and confirmed the described behavior is really there, rather than trusting the node's name or an adjacent sticky note.

If the live workflow has changed since this date, re-run these same checks rather than trusting this file — see `rules.md`'s Scope boundary.
