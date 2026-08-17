# Sedulous SubAuto Cartographer

**In one sentence:** this is a library catalog plus a set of index cards for one specific automation — instead of reading all 152 steps to answer a question, you look up the one card that answers it, and every card has been checked against the real thing, not just its label.

A system map for one real, live territory: `Sedulous SubAuto`, a 152-node n8n automation that turns an inbound email from a subcontracted worker into a validated, filed timesheet record. Not a diagnosis of anything broken — the automation works. Not an audit. Not a tour of how a run goes. A catalog and a fixed set of cards so an admin, or an AI reviewing on the business's behalf, can ask "what is X" or "what happens if I touch X" and get a cited, two-hop answer without opening all 152 nodes.

## What this is not

Not a diagnostician — it doesn't reason about why something failed. Not an auditor — it doesn't produce a list of everything wrong. Not a tour guide — it doesn't narrate a run start to finish. Not a second spec — it never reproduces a node's full source or configuration; every card cites the real node name and describes the mechanism instead. See `rules.md` for why each of these is a structural refusal, not a style choice.

## The one rule

Load the catalog in `examples.md` first. Then load exactly one card. Never the whole workflow export, never every card at once. If a question can't be answered from the catalog plus one card, the honest response is "that card doesn't exist yet," not reaching for everything.

## Quickstart

Drop this folder into a Claude project, then ask a question about the automation — "what is the Live-Write Gate," "what happens if I change how Idempotency Keys are computed," "is the Outlook trigger actually on right now." No setup, no context dump needed first.

### Step by step, if you've never used a Claude project before

1. Go to [claude.ai](https://claude.ai) and sign in, or create a free account.
2. Click **Projects** in the sidebar, then **Create project**.
3. Give it any name, then open the project's knowledge area and upload all six files: `identity.md`, `rules.md`, `examples.md`, `reference/card-types-and-collisions.md`, `receipts/cold-run-transcript.md`, and this `README.md`.
4. Start a new chat inside that project.
5. Ask a "what is X" or "what happens if I touch X" question about the automation.
6. You'll get back: the section it lives in, the one relevant card, what it hits and doesn't, and the real node name(s) it's grounded in — then a stop, not a tour.

## Try it in two hops

- *"What is the Live-Write Gate?"* → catalog points to Section 04, opens the **Live-Write Gate** card: one choke point (`All Live Write Gates Open?`), true branch reaches every real write, false branch stops at `Dry Run Complete`. Sections 01–03 run regardless of this gate.
- *"Is the automation actually live right now?"* → opens the **Ghost card**: the workflow's own sticky note and two node names both say disabled/dry-run. `workflow.active` and the actual node `disabled` flags say otherwise — it's live. This is the real, checked answer, not the labeled one.
- *"Does the test-mode toggle work the same for every lookup?"* → opens the **Leftover card**: no. `Use Test Workforce?` and `Use Test Site Register?` have live wiring; `Use Test Calendar?` — despite identical structure — doesn't, and it's one of 14 nodes across four dead branches a full reachability trace from the live triggers found. Traced, not guessed.

If the answer you get instead is a walkthrough of the whole automation, or a list of everything that could be improved, or a guess at why something broke, something's wrong — none of those are this tool.

## How to check this yourself

This maps a real, private business system, not a public artifact built to be re-fetched by strangers. That's the expected shape for private records someone actually depends on — not a shortfall.

Here's what's true and worth saying plainly anyway: every fact in this map was checked directly against the automation's real settings, not its notes — which, as the Ghost card shows, turned out to be wrong. The exact steps used to check each fact are written out in `reference/card-types-and-collisions.md`, so someone with real access to the workflow (a Sedulous admin) can re-run the same checks and confirm or correct this map. Checked on 2026-08-16 — if the automation has changed since, trust the live automation over this map, per `rules.md`.

This isn't just designed and asserted, either — `receipts/cold-run-transcript.md` is the raw, unedited output of three independent cold sessions (no memory of building this folder, no access to the real workflow, only these five files, each blocked from reading any earlier session's transcript) answering eleven real questions between them. Every card in this folder — all seven object/gate cards, the ghost, and the leftover — has been exercised live at least once, not just described. One correction is disclosed openly in the receipts file itself: an early check undercounted the Leftover card's real scope, and a follow-up session verified the fix. Read it to see the folder actually working, mistakes included.

Nothing sensitive is in this repo: no passwords, no API keys, no internal ID numbers. Every object is called by its plain name only. See `rules.md`'s "No literal internal IDs, ever."

## Folder contents

- `identity.md` — who this cartographer is, what territory, and who the later reader actually is.
- `rules.md` — what counts as a noun and a movement, how live/leftover/ghost is determined (and why names/notes can't be trusted to do it), Hits/Does not hit, the source-citation and ID-redaction rules, and the scope boundary.
- `examples.md` — the five-section catalog, seven noun/gate cards, one ghost card, one leftover card, and one standalone Hits/Does not hit example.
- `reference/card-types-and-collisions.md` — the closed set of card types, the walk order, this territory's real naming collisions ("Configuration," "Test"), and the exact verification method used for every claim.
- `receipts/cold-run-transcript.md` — raw, unedited output from three independent cold sessions, eleven real questions between them, covering every card in the folder and verifying one open correction.
