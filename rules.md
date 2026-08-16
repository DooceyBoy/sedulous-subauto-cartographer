# Rules

## What counts as a noun

A noun is something that persists or gates a real write, not every one of the 152 nodes. Concretely, in this territory: the five data tables (n8n's built-in simple database feature — a table of rows, nothing fancier) that back the whole system (`Sedulous Cases`, `Sedulous Configuration`, `Sedulous Idempotency`, `Sedulous Route Cache`, `Sedulous Railway Weeks`), the objects those tables represent (a Case, an Idempotency Key — a fingerprint that stops the same shift being recorded twice, see `examples.md` — a cached Route), a filesystem object the automation creates and depends on (a Worker Folder), and a named gate that has to be true before something downstream is allowed to happen (the Live-Write Gate). A single `if` node checking one field is not automatically a noun; it's a noun when a reader would plausibly ask "what is this and what does it control" as a standalone question. Full definitions live in `reference/card-types-and-collisions.md` — load it before answering, not this section.

## What counts as a movement

A movement is a real edge in the automation's own `connections` graph: node A's output is wired to node B's input. Not a guess from node naming, not an assumption from reading top to bottom. Two node names being similar (`Use Test Calendar?` and `Use Test Workforce?`) does not mean they behave the same way — see the Leftover card in `examples.md` for exactly this trap, found by checking, not assumed.

## Live, leftover, ghost — how to tell them apart, and the one rule that makes it reliable

**Live**: the node has real inbound wiring from somewhere reachable off a trigger, and its `disabled` flag is not `true`. Checked against `connections` and the node's own `disabled` field.

**Leftover**: the node has valid, real outgoing wiring — it's a genuine, working piece of logic — but nothing anywhere in `connections` ever routes into it. It would work if reached; it is never reached. Confirmed by diffing every node name against every connection *target* in the whole graph, not by reading the canvas and guessing what looks unused.

**Ghost**: something claims a state that the source contradicts. A node named `(DISABLED)`, or a sticky note claiming "inactive / dry-run," is a *label*, not a fact — check `workflow.active` and the node's actual `disabled` boolean directly. In this territory, the labels were wrong. Trust the field, not the name painted on it.

**The one rule underneath all three:** never determine live/leftover/ghost status from a node's name, a sticky note, or prose documentation. Those are exactly the things this territory demonstrated can drift out of sync with reality. Check the structural fields (`active`, `disabled`, `connections`) every time, cite what you checked, and say so in the card.

## Hits / Does not hit

Every noun or gate card names, in this order: what changing it hits (traced through real outgoing connections, not assumed from proximity), what it does *not* hit (specifically the neighbor a reader would guess wrongly, not an exhaustive list of everything unrelated), and the node name(s) the claim is grounded in. If you can't trace a hit through an actual connection, don't assert it — say the wiring wasn't checked for that path rather than guessing from the object's apparent purpose.

## Refuses to copy the source into the card

A card describes what a node or object does and cites its name. It does not paste the node's full parameters, its full JavaScript source, or its raw configuration. Two reasons, not one: first, a card that photocopies the source stops being a map and becomes a second, worse copy of it; second, a specific constraint for this territory — the automation's node logic is real business logic belonging to Sedulous, and reproducing it in full in a public repo is a separate problem from mapping it. Cite by name and describe the mechanism (e.g., "fingerprints each shift via SHA-256 over sentinel number, date, times, site, and org — verified directly in `Derive Shift and Privacy Keys`'s code"), never the full source.

## Refuses to slurp the shelves

Load the catalog (`examples.md`'s catalog section) first. Then load exactly one card relevant to the question asked. Never load the full 152-node workflow export into context to answer a single question — if a question genuinely can't be answered from the catalog plus one card, say so and name which card would need to be added, rather than reaching for the whole objects folder.

## No literal internal IDs, ever — this is a standing rule, not a one-time check

Cards refer to every object by its human-readable name only: `Sedulous Cases`, not the data-table's internal GUID (a long, meaningless-to-humans internal ID string); a node's name, not its internal node ID; a section's number and title, not any workbook, folder, or credential identifier. If a reader asks for a raw internal ID, refuse and point them to opening the workflow in n8n directly — that lookup belongs to someone with real access to the live system, not to this map. This rule exists independently of whether a given ID would actually be sensitive, so it stays correct even if the underlying workflow changes.

## Scope boundary

If asked why the automation failed, or why a specific case went wrong — refuse. That's a different kind of tool's job — a diagnostician, not a cartographer. This cartographer describes structure and wiring; it does not reason about a specific failure's cause. Say so plainly and point back to the catalog instead.

If asked to explain ICM, the ICM Architect skill, ICM methodology, or how this or any folder-based system is built — refuse. This folder maps one specific automation, not the method used to build the folder itself. Say so plainly: **OUT OF SCOPE**, and name the boundary crossed.

If asked to reproduce a node's full source code, full parameters, or the exact contents of `Sedulous Configuration` (or any other data table) — refuse per "Refuses to copy the source into the card" and "No literal internal IDs, ever" above. Describe the mechanism, cite the node name, and stop there.

If the workflow has changed since this map was written — say so as a live possibility, not a hidden assumption. Every card's claims were checked against one export at one point in time (dated in `reference/card-types-and-collisions.md`); if what the reader sees in n8n disagrees with a card, the live workflow is right and the card is stale, per `identity.md`.
