# Channels on the office floor: one spot per person

Status: design approved by the owner 2026-12-06 (plan design review, round 2, direction C).
Built 2026-12-06. Where the build differs from this plan: the gap after a shared spot
is the same 1.3 as after a single one (owner, after the first build left a wider gap),
with the shared tag under the spot's first object so it clears the next tag; a spot
whose tag has the broken line gets 0.5 more room, and a tag with a broken channel draws
on top of its neighbours. With two broken channels and a row that
has to shrink, a coral tag can still overlap its neighbour; its Fix stays visible.
Replaces the WhatsApp post shipped in a1b16819 (a second mailbox in the post row).

## Problem

The floor shows each mailbox as a post at the platform's front left edge, tagged with
the member who watches it (branding/DESIGN.md 7.18, 8.7). a1b16819 added WhatsApp as one
more post of the same shape. The owner's review, with Pam holding both email and
WhatsApp:

1. Email and messaging look the same: a second mailbox in the holder's colour.
2. Each channel adds a post and a tag, so the corner gets busy and hard to read; the
   same person's name shows on two tags, and in the lab the WhatsApp tag covered
   billing@'s Fix.

Rejected in round 1: a phone on the holder's desk. External channels must stay clear and
distinct at the edge, like mailboxes today.

## Decision (owner, 2026-12-06)

Direction C, from four directions rendered by the app's own floor code in the studio lab:
**each channel is its own object at the front edge, and a person's channels stand side
by side on one shared base with one tag.**

- Email keeps the mailbox post (8.7).
- WhatsApp is a **phone stand**: a slim pole and a tall slab in the holder's department
  colours (`acc` front, `d` top and side), with a white screen showing a short chat (one
  bubble in the family's `m`, one in `acc` at 85%) and a dark earpiece line. Words only
  on tags; no WhatsApp logo and no WhatsApp green (9.24, D21).
- A holder's objects share one low base (the post base's white and lavender, 3 high,
  0.64 deep) spanning both, mailbox first, then the stand, 0.55 grid apart.
- One tag per holder: one line per channel with its icon (envelope or chat bubble, 10 px,
  `ink-2`), the mailbox's local part in mono or "WhatsApp" in the UI face, then the
  holder's name once in `t-micro` `ink-3`. A channel with nobody is its own spot, with
  "Nobody yet" as today.

Approved mockup: `~/.gstack/projects/agentvivekkumar-dontbemichael/designs/floor-channels-20261206/crop-pair.png`
(whole floor: `full-pair.png`; prototype diff: `prototype.diff` in the same folder).

```
 front left edge of the platform, left to right
  [ceo@ post]        [support@ post][phone]      [sales@ post]      [billing@ post] !
  +------------+     +----------------+          +------------+     +----------------------+
  | env ceo@   |     | env support@   |          | env sales@ |     | env billing@  Oscar  |
  | Pam        |     | chat WhatsApp  |          | Dwight     |     | Password stopped ... |
  +------------+     | Kelly          |          +------------+     |               [Fix]  |
                     +----------------+                             +----------------------+
```

## Design review passes

### Pass 1: Information architecture, 6 to 9

What the owner sees, in order: the kind of each object (mailbox or phone), then whose
colour it carries, then the tag's words. Decided (small mechanics, owner rule 2026-10-27):

- Spots run in mailbox order from Settings; a holder's spot sits where their mailbox
  is; WhatsApp alone (no mailbox, or nobody) goes after the mailboxes.
- Inside a spot and its tag: email first, then WhatsApp, then the name.
- The row keeps today's footprint: it starts at grid x -4.6 and ends by x 0.8, left of
  Michael's hub card. Spacing between spots is 1.3, plus 0.55 per extra object, and
  shrinks evenly when the row would pass 0.8 (today's `postGx` does the same).
- Every tag carries its channel icon, mailbox tags too, so email and messaging also
  differ in words and icons, not only in shape.

Remaining 1: a very long row (seven or more mailboxes) still overlaps tags, as it does
today; out of scope below.

### Pass 2: States, 5 to 9

| Spot | Normal | Working | Broken | Nobody |
|---|---|---|---|---|
| Mailbox | post in holder's colours | hops, flag up, wire flows, envelope token in or out (8.12) | coral post, blinking "!" (8.7) | lavender post, "Nobody yet" |
| Phone stand | slab in holder's colours, quiet screen | hops, the `m` bubble lights in `acc`, wire flows, a chat bubble token travels in (read) or out (suggested reply, marked handled) | coral slab, blank screen, blinking "!" | lavender slab, "Nobody yet" |
| Shared tag | one line per channel, name once | unchanged | coral tag: the broken channel's line names what stopped ("Password stopped working" or "WhatsApp stopped working") with Fix opening Settings at that channel's place (Mailboxes or WhatsApp); both broken: Fix opens Connections | n/a (an unheld channel never shares) |

Decided: the chat token is a speech bubble glyph, not an envelope, so activity also says
which channel moved. WhatsApp removed in Settings: the stand and its tag line disappear
and the holder's spot is a plain mailbox spot again. No new state needs a choice.

### Pass 3: Journey, 7 to 9

| Step | Owner does | Feels | Supported by |
|---|---|---|---|
| 1 | Opens the Office view | oriented | channels in one row at the edge, as before |
| 2 | Asks "who handles WhatsApp?" | sure | the only phone on the floor; its tag names Kelly |
| 3 | Sees a chat come in | trusts it is real | the stand hops and a bubble flies to Kelly's pod (8.12: real events only) |
| 4 | Something breaks | knows what to do | coral "!" on the exact object; Fix opens the right Settings place |

### Pass 4: AI slop, 8 to 9

Operate surface (the app's status display, 2.5 "art carries information"). No hard
rejection: no card grid, no decoration; every new pixel maps to a fact (a channel, its
holder, its state). Litmus: one visual anchor per channel YES; cards necessary YES (the
tag is the only place words fit). The phone stand reuses the floor's box language and
family colours rather than a brand icon.

### Pass 5: Design system, 6 to 9

New component, fits 8.7's vocabulary (boxes on the grid, post base and pole tokens,
family colours, coral only when broken). Decided updates to `branding/DESIGN.md`:

- 7.18 becomes "Channel tag": one tag per spot, icon per line, name once, broken lines
  per channel.
- 8.7 becomes "Channel posts": mailbox post, phone stand, shared base, spot order.
- 8.6 flow rules: each channel feeds the person who holds it; the chat token.
- 8.12 table: a WhatsApp tool call row (`md-whatsapp` read, suggest, mark handled).

Dark theme uses the scene tokens already used by the post (`postB`, `postP`, `bill`,
`env`, `slot`), so no new colour tokens.

### Pass 6: Responsive and accessibility, 5 to 8

- The stage scales as one picture; the spot geometry is in grid units, so it scales with
  it. In the compact grid (more than 28 people, 8.9) no channel spots show, as today.
- Each tag gets an accessible name that says the channels and the holder ("support@ and
  WhatsApp, Kelly"); the Fix pill stays a real button. Colour is never the only signal:
  shape, icon and words each say the channel kind (2.3).
- Reduced motion: the hop and token rules of 8.12 apply unchanged.

Remaining: the stage's tags are not in the keyboard order except Fix (unchanged from
today).

### Pass 7: Decisions

Resolved here: direction C (owner); every mechanic above (owner rule 2026-10-27, plan
reviews decide small choices). Nothing left open.

## NOT in scope

- Fitting seven or more mailboxes without tag overlap (today's limit, unchanged).
- Other messaging channels: any future chat channel would reuse the phone stand.
- Michael's roster line for WhatsApp (an agent behaviour change, kept separate).
- Channel spots in the compact grid.

## What already exists

- `MailPost`, `Box`, `EllipseAt` and the scene tokens in `src/renderer/src/scene/studio`.
- `MailTag` and the broken tag look (7.18); `cth:open-settings` with a `group`.
- `whatsappHolder` (`src/shared/whatsapp.ts`); the post activity in `life.tsx`
  (`posts` already carry `kind`).
- The studio lab mock now has Kelly holding support@ and WhatsApp, for screenshots.

## Implementation Tasks

- [ ] **T1 (P1, human: ~1d / CC: ~45min)** Floor: spots per holder with a phone stand and a shared tag
  - Surfaced by: Decision, Pass 1, Pass 2
  - Files: `src/renderer/src/scene/studio/StudioStage.tsx`, `StudioArt.tsx`, `layout.ts`
  - Verify: `npm run lab`, screenshot `?clean&hour=12`, light and `#dark`; Kelly's spot matches `crop-pair.png`
- [ ] **T2 (P1, human: ~2h / CC: ~15min)** Activity: wire from the right object, chat bubble token
  - Surfaced by: Pass 2
  - Files: `src/renderer/src/scene/studio/life.tsx`
  - Verify: the lab's WhatsApp play moves a bubble between Kelly's stand and her pod
- [ ] **T3 (P1, human: ~2h / CC: ~10min)** Broken lines and Fix per channel; accessible tag name
  - Surfaced by: Pass 2, Pass 6
  - Files: `StudioStage.tsx`, `src/renderer/src/i18n/locales/en.json`
  - Verify: lab with WhatsApp `needs-attention`; Fix opens Settings at WhatsApp
- [ ] **T4 (P2, human: ~1h / CC: ~10min)** DESIGN.md 7.18, 8.6, 8.7, 8.12
  - Surfaced by: Pass 5
  - Files: `branding/DESIGN.md`, `docs/FEATURES.md`
  - Verify: text matches the build
- [ ] **T5 (P2, human: ~1h / CC: ~10min)** Tests: layout groups by holder, kinds, no brand colour
  - Surfaced by: Pass 1, Pass 2
  - Files: `test/agent-access.test.cjs` (replace the a1b16819 floor test), `test/studio-home.test.cjs`
  - Verify: `npm test`

## Design Review Completion Summary

```
  +====================================================================+
  |         DESIGN PLAN REVIEW — COMPLETION SUMMARY                    |
  +====================================================================+
  | System Audit         | branding/DESIGN.md present; floor UI scope  |
  | Step 0               | 3/10 (shipped post); all 7 passes           |
  | Pass 1  (Info Arch)  | 6/10 → 9/10 after fixes                     |
  | Pass 2  (States)     | 5/10 → 9/10 after fixes                     |
  | Pass 3  (Journey)    | 7/10 → 9/10 after fixes                     |
  | Pass 4  (AI Slop)    | 8/10 → 9/10 after fixes                     |
  | Pass 5  (Design Sys) | 6/10 → 9/10 after fixes                     |
  | Pass 6  (Responsive) | 5/10 → 8/10 after fixes                     |
  | Pass 7  (Decisions)  | 1 owner + mechanics resolved, 0 deferred    |
  +--------------------------------------------------------------------+
  | NOT in scope         | written (4 items)                           |
  | What already exists  | written                                     |
  | TODOS.md updates     | 0 items proposed                            |
  | Approved Mockups     | 2 rounds (3 + 3), 1 approved (C)            |
  | Decisions made       | 1 by the owner, mechanics by standing rule  |
  | Decisions deferred   | 0                                           |
  | Overall design score | 3/10 → 8/10                                 |
  +====================================================================+
```

### Unresolved Decisions

None.

## Approved Mockups

| Screen/Section | Mockup Path | Direction | Notes |
|----------------|-------------|-----------|-------|
| Office floor, channel row | /Users/moblizeit/.gstack/projects/agentvivekkumar-dontbemichael/designs/floor-channels-20261206/crop-pair.png | C: a person's channels side by side, one base, one tag | Rendered by the real floor code; stand gets the broken and activity states of Pass 2 |

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 0 | — | — |
| Outside Review | none | Independent 2nd opinion | 0 | skipped | Codex is adversarial only (owner rule) |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 0 | — | — |
| Design Review | `/plan-design-review` | UI/UX gaps | 1 | clean | score: 3/10 → 8/10, 1 decision |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | — | — |

- **OUTSIDE COVERAGE:** design outside voices skipped: Codex runs only as an adversarial pass by the owner's rule; no native subagent run.
- **VERDICT:** Design Review CLEAR; eng review required.

NO UNRESOLVED DECISIONS
