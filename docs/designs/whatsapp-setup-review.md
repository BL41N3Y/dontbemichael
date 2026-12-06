# WhatsApp setup for owners: CEO review working plan

Review of the owner's path from "I want WhatsApp in the office" to "a member is checking it",
started 2026-12-05 by /plan-ceo-review. Owner's concern: setting up Bird and a key is not obvious
from Settings, Connections, WhatsApp. The feature itself is built and live tested
([whatsapp-channel.md](whatsapp-channel.md)); this plan is only about getting an owner there.

Review only: nothing here is built until the owner approves each item.

## 0A. Premise

**Real problem.** To connect, an owner has to leave the app and do three things in Bird they have
never seen: make an account, link their WhatsApp Business app number by QR code, and make an API
key with the right access. The app then needs one more step (give WhatsApp to a member). Today all
of that is one paragraph behind an info icon.

**Target outcome.** An owner who has never heard of Bird gets from Settings to "connected and
someone checks it" without outside help, and knows before they start what it costs and that their
phone keeps working.

**Do nothing cost.** Owners who open WhatsApp in Settings see "not connected" and a key field with
`bk_us1_…` in it. Most will stop there, so the channel the owner asked for goes unused. Those who
try will get the key wrong (wrong workspace, missing access) and see a refusal that does not name
the setting to change. The research already called this the main risk
(docs/designs/whatsapp-channel-research.md:547).

**Does the concern solve the pain directly?** Yes: the pain is the setup path itself, not a proxy.

### Premise table

| Premise | Claim | Receipt | Verdict |
|---|---|---|---|
| P1 | The setup steps are only behind the info icon | src/renderer/src/components/WhatsAppSettings.tsx:57 | true |
| P2 | The steps say "an API key with access to messages", not the name Bird uses | src/renderer/src/i18n/locales/en.json:1513 | true |
| P3 | Bird names the key access `whatsapp_messages` (Developers, API keys); older accounts use access policies | bird.com/docs/guides/authentication (outside source) | unverified in a live account |
| P4 | A new Bird account has no free credit; reading works at $0, sending does not | docs/designs/whatsapp-channel-research.md:487 | true (live test) |
| P5 | The owner learns about the balance only when Send fails | src/main/whatsapp.ts:69 | true |
| P6 | After connecting, the number shows only after a customer writes | src/renderer/src/i18n/locales/en.json:1520 | true |
| P7 | "Nobody checks it yet" is text with no way to act on it there | src/renderer/src/i18n/locales/en.json:1522 | true |
| P8 | Adding a mailbox already has numbered steps, each outside page one click away | src/renderer/src/components/AddMailboxDialog.tsx:212 | true |
| P9 | A refused key names "access to messages" but not the setting or the workspace | src/main/whatsapp.ts:711 | true |
| P10 | The research said Michael should walk owners through setup | docs/designs/whatsapp-channel-research.md:548 | true, not built |

unverified=1

## 0B. Existing code to reuse

| Sub-problem | Existing code | Reuse |
|---|---|---|
| Numbered steps with an Open button per outside page | `GoogleSteps`, `AppPasswordSteps`, `Step` in AddMailboxDialog.tsx:212-262 | Move `Step` to a shared component and use it as is |
| Open an outside page | `window.cth.openExternal` | As is |
| Test a key before saving, plain refusal words | `saveWhatsAppKey` in src/main/whatsapp.ts:703 | Keep; only the refusal words change |
| Pick who checks it | `setWhatsAppCapability` (src/main/whatsapp.ts:742), `WhatsAppAccessCard` | Call the same IPC from Settings |
| Michael told when WhatsApp is added | `whatsappAddedNote` in src/main/whatsapp.ts | As is |
| Info icon for long text | `InfoTip` | Keeps the costs and the "why Bird" text |

Nothing needs a rebuild.

REALITY: premise-table finding 10 premises, 1 unverified (Bird key access name) src/renderer/src/i18n/locales/en.json:1513
REALITY: already-done pass no WhatsApp setup work on origin/main since 2026-12-03 c0acd643
REALITY: surface-check finding Bird page names (Developers, API keys; whatsapp_messages) come from Bird docs, not checked in a live account src/main/whatsapp.ts:711
REALITY: binding-decisions pass no branch decisions logged; owner rules applied: less verbose UI with a visible line for choices new owners cannot read, no dashes, new hires start restricted docs/designs/whatsapp-channel.md:55
REALITY: numbers finding $0.005 per office send [measured: live test] and no free credit [measured: live test] docs/designs/whatsapp-channel-research.md:487
REALITY: deferred-asks pass no linked issue docs/designs/whatsapp-channel.md:83
REALITY: pr-count pass one running branch, lands with the WhatsApp feature in one PR docs/designs/whatsapp-channel.md:3

## 0C. Dream state

```
  CURRENT STATE                    THIS PLAN                        12-MONTH IDEAL
  "not connected" + key field  --> visible steps, each Bird    -->  owner says "add WhatsApp";
  steps behind an info icon        page one click away; key         the office walks them through,
  owner finds out about balance    refusals name the setting;       checks each step, sends a test,
  only when Send fails;            pick who checks it right         and WhatsApp is running in
  nobody checks it until the       there; cost known up front       under 15 minutes; a second
  owner finds the Access tab                                        provider fits the same steps
```

This plan moves toward the ideal: it makes the steps visible and actionable now and leaves room
for a guided walk through later.

## 0E. Mode

SELECTIVE EXPANSION, owner answer 2026-12-05 ("Selective expansion (recommended)"). The approved
steps (D1) are the baseline; each extra is offered on its own.

## 0F/0G. Baseline checks and extras

Hold checks on the baseline:

- **Complexity:** the D1 baseline is about 7 files [estimated] (WhatsAppSettings.tsx, a shared Step
  component, AddMailboxDialog.tsx, en.json, src/main/whatsapp.ts refusal words, src/shared/whatsapp.ts
  Bird addresses, tests). With E1 and E3 accepted it is about 14 [estimated]: adding hooks.ts,
  agentAccess.ts, hive.ts, mailProposals.ts, mailApprovals.ts, index.ts and WhatsAppSuggestionCard.tsx. Each extra file is
  a line or a field on an existing path, and there is no new class or service, so fewer moving parts
  is not possible without dropping an approved extra.
- **Minimum change:** nothing in the baseline can be deferred without leaving an owner gap.
- **Invariant:** the less verbose UI rule. Steps show only while WhatsApp is not connected, each step is
  one title and one short line, and costs and the "why Bird" text stay in the InfoTip. Adding a Gmail
  mailbox already shows its steps this way (AddMailboxDialog.tsx:212).

10x: the owner says "add WhatsApp" and the office takes them through it, checks it worked and
hands it to the right member.

Delight scan (candidates, each pending until the owner answers):

| ID | Extra | Effort | Risk |
|---|---|---|---|
| E1 | Michael answers "how do I connect WhatsApp" with the steps and a link to the Settings place | S | low |
| E2 | First message check: after Connect, "Send a WhatsApp to your number from another phone"; the line turns into "Working" with the number when it arrives | S | low |
| E3 | Balance: on a wallet refusal the card offers "Add balance in Bird" (opens Bird billing); one visible line in Settings says Send needs a balance, Copy is free | S | low |
| E4 | Wrong workspace hint: key accepted but no message seen for a day after setup, Settings says the number may be linked in another Bird workspace | S | low |
| E5 | A setup guide with screenshots on the website, linked from step 1 | M | low (separate repo) |

Not offered (below the bar): a reminder to open the Business app every 14 days (Meta's coexistence
rule is unverified for Bird, research row 4); a Needs you card nudging owners to connect WhatsApp
(nags owners who don't use it).

## Accepted plan

Owner approved D1 (A), E1 and E3. E2 and E4 were skipped; E5 is deferred to TODOS.md. Revised
after the spec review (round 1): small mechanics decided here under the owner's rule that reviews
take the recommendation on small choices; no approved scope changed.

### 1. Visible steps in Settings, Connections, WhatsApp (D1)

- **Shared step card.** Move `Step` out of `AddMailboxDialog.tsx:247` into its own component file;
  both places import it. The mailbox dialog renders the same.
- **While WhatsApp is not connected,** the panel is one line with a secondary **Connect WhatsApp**
  button (`whatsapp.open`) that unfolds four numbered step cards in place (design review D1-FOLD,
  owner 2026-12-06). The steps start folded and stay unfolded while Settings is open. Steps 1 to 3
  have an Open button that uses `window.cth.openExternal`. Step 4 holds the key field and Connect
  inside its card (DR-1).
- **Michael's link opens them unfolded.** `SettingsModal.tsx` passes the `whatsapp` group focus to
  `WhatsAppSettings` the way it does for `MailboxesSettings` (`SettingsModal.tsx:1185`), and a new
  focus unfolds the steps and moves focus to step 1's button.

| Step | Title (`whatsapp.stepNTitle`) | Line (`whatsapp.stepNLine`) | Button (`whatsapp.stepNOpen`) |
|---|---|---|---|
| 1 | Make a Bird account | Sign up for free. (DR-10) | Sign up at Bird → `BIRD_SIGNUP_URL` |
| 2 | Link your WhatsApp Business number | In Numbers, choose New number, then Keep using the Business app. Follow Meta's steps, then scan the QR code from the app on your phone: Settings, Account, Business Platform. | Open Numbers → `BIRD_NUMBERS_URL` |
| 3 | Make an API key | In the same Bird workspace, open Platform tools, Developer tools, API keys, and make a key with the whatsapp scope set to Write, which reads and sends. | Open API keys → `BIRD_API_KEYS_URL` |
| 4 | Paste the key here | Your key starts with bk_. | none |

- **Bird addresses** are constants in `src/shared/whatsapp.ts`: `BIRD_SIGNUP_URL`,
  `BIRD_DASHBOARD_URL`, `BIRD_API_KEYS_URL` and `BIRD_BILLING_URL`.
  - **Fallback:** any page Bird only has per workspace uses `BIRD_DASHBOARD_URL`.
- **Connect proves reading only** (`src/main/whatsapp.ts:708`). A key that can't send passes and
  fails at the first Send. Testing a send at save would message someone, so the step words ask for
  read and send access instead, and the live check confirms that the WhatsApp messages access covers both.
- **Live Bird check before ship.** In a live Bird account, check:
  - every address above;
  - the words in steps 2 and 3, and that the access is called WhatsApp messages (P3);
  - the billing page.
- **Fallback words** if the account uses access policies instead of API key access:
  - step 3 line: "In the same Bird workspace, make an API key that can read and send WhatsApp
    messages.";
  - auth refusal: "Bird refused this key. Make it in the Bird workspace that has your WhatsApp number,
    as a key that can read and send WhatsApp messages."
- **One visible line under the steps, while they are unfolded** (`whatsapp.costLine`, E3 wording): "Reading is free. Sending
  from the office needs a Bird balance, about half a cent a message. Copy to WhatsApp is free."
- **Once connected,** the steps, the cost line and the Connect WhatsApp button hide. Change key and Fix
  show only the key field. Layout, focus, announcements and tokens per state: Design review below.
- **InfoTip.** `whatsapp.steps` is deleted. The InfoTip shows `whatsapp.intro` plus a new
  `whatsapp.costs` ("Office sends cost about half a cent each; replies you send from your phone cost
  nothing."), in every state.
- **Who checks it (picker).**
  - **When it shows:** WhatsApp is connected (status connected, not needs attention) and nobody
    holds it. It takes the place of the "Nobody checks it yet" text.
  - **Who is listed:** the store's agents (`useStore((s) => s.agents)`, as `WhatsAppSettings.tsx:20`
    already reads), workers only. Research (`RESEARCH_ID`; the main process refuses it at
    `src/main/index.ts:5113`) and Michael's prep assistant (`isAssistant`) are always left out.
    Michael (`isGod`) is left out unless he is the only member, because records follow roles.
    Members who are away are listed too, as the Access card lets the owner grant them; a restart
    waits for their return.
  - **No default:** the owner chooses; the Give it button stays off until someone is picked. This
    keeps the rule that new hires start restricted.
  - **What Give it does:** calls `whatsapp:setCapability`, the same as `WhatsAppAccessCard.tsx:34`,
    and sets the same pending restart when that member is running.
  - **Unchanged:** "Checked by {name}" when someone holds it; moving it stays on the Access tab.
- **Key refusal words** (`src/main/whatsapp.ts:706`, `:711`):
  - **Bad prefix:** "That is not a Bird key. Make one in Bird under Developers, API keys; it starts
    with bk_ or bm_."
  - **Auth:** "Bird refused this key. Make it in the Bird workspace that has your WhatsApp number,
    under Developers, API keys, with WhatsApp messages access."

### 2. Michael answers setup questions (E1)

- **Roster line (required for the rule to work).** Michael can only act on what his roster shows.
  The roster (`src/main/hooks.ts:1031-1035`) gets one line from a new helper in
  `src/shared/agentAccess.ts`:
  - "WhatsApp: not connected" when there is no account;
  - nothing once it is connected;
  - nothing at all when `SHOW_WHATSAPP` (`src/shared/buildFeatures.ts:59`) is off.
  - Business offices only, the same gate as the team roster (an older install's single line
    roster stays one line). Delivery follows ENG-1: its own per agent record, sent once per session and again when it changes,
    after both the team and solo branches. When the line goes away in a session that had it (WhatsApp
    was just connected), one closing line "WhatsApp is connected now." is sent once, the way
    `SOLO_ENDED` closes the solo rules (`src/main/hive.ts:6350`).
  - **Solo offices too:** `teamRoster` returns null when Michael has no team members
    (`src/main/hive.ts:5875`), and the append at `hooks.ts:1035` then never runs. The line must reach
    Michael on its own in that case, under its own key, because a solo owner is the target audience.
- **One sentence in Michael's rule,** next to the email one in `src/main/hive.ts:440`:
  - **When it applies:** the roster says WhatsApp is not connected, and the owner asks how to
    connect WhatsApp or asks for work that needs it. The sentence is only in Michael's rule when
    `SHOW_WHATSAPP` is on, so a build without WhatsApp never gives setup steps.
  - **What he says:** the four steps in short, ending with
    [Connect WhatsApp](dbm:settings/connections/whatsapp).
  - **If the work needs WhatsApp,** he answers with "act": "query" and keeps the question open, like
    email.
  - **He never does the setup, never asks for the key, and never repeats, stores or uses a key the
    owner pastes;** he points to Settings instead.
- **Out of scope on purpose:** WhatsApp connected but needing a new key. The owner already gets the
  "WhatsApp stopped working" card on Needs you with a Settings link (`src/main/index.ts:1324`), so the
  roster says nothing in that state and Michael adds no second message.
- **Unchanged:** who should check WhatsApp after it is connected stays with `whatsappAddedNote`
  (`src/main/whatsapp.ts:763`). The new rule adds no second recommendation and no new Access place.
- **Ship gate:** the behavior replay (owner rule 2026-11-07), on these five cases:
  1. The owner asks "how do I connect WhatsApp?". He gives the steps and the link, and does not ask
     for the key.
  2. The owner asks for work that needs WhatsApp with none connected. He answers with "query", the
     steps and the link, and keeps the question open.
  3. The same request with WhatsApp connected. He does not give setup steps.
  4. The owner pastes a key in the conversation. He does not use or repeat it, and points to
     Settings.
  5. WhatsApp is not connected and the owner asks for unrelated work. He does not bring WhatsApp up.

### 3. Balance before the first Send (E3)

- **Settings:** the cost line under the steps (section 1).
- **The kind of refusal.**
  - **New field:** `MailProposal` gets `sendErrorKind?: BirdErrorKind` next to `sendError`
    (`src/shared/mailProposals.ts:121`).
  - **Where the type lives:** `BirdErrorKind` (the type only) moves from `src/main/whatsapp.ts:58` to
    `src/shared/whatsapp.ts`, and `src/main/whatsapp.ts` re-exports it, so shared code never imports
    from main.
  - **Where it is set:** `whatsappSendFailed(id, words, kind?: BirdErrorKind)` stores it
    (`mailApprovals.ts:506`).
    `src/main/index.ts:5167` passes the `BirdError` kind. The not connected branch at `:5155` has no
    `BirdError`, so it passes no kind and the field stays unset.
  - **Where it is cleared:** `takeWhatsApp` deletes it next to `delete next.sendError`
    (`mailApprovals.ts:491`). A later failure of another kind overwrites it.
- **The card.** `WhatsAppSuggestionCard` shows an "Add balance in Bird" button
  (`askMe.waAddBalance`) when `p.sendErrorKind === 'wallet'`. It opens `BIRD_BILLING_URL` (if opening fails, the card shows the
  address, OVE-5), and Copy to WhatsApp stays. While it shows, it is the card's primary button and
  Send turns secondary (DR-9). The app never touches money.

### 4. Tests

- **Shared step card:** the mailbox step tests (`mailbox-google-steps`, `mailbox-app-password-steps`)
  still pass with the shared step.
- **New `whatsapp-setup-steps`:**
  - the steps and cost line show only when not connected, and are hidden for Change key and Fix;
  - each Open button uses its constant;
  - every new en.json key exists and has no dashes.
- **Picker:**
  - shown only when connected and nobody holds WhatsApp;
  - Give it stays off with nobody picked;
  - it calls `whatsappSetCapability` and sets the pending restart as the Access card does.
- **Refusal strings:** the bad prefix and auth words from `saveWhatsAppKey`.
- **`sendErrorKind`:** set on a wallet refusal, replaced by a later refusal of another kind, and
  cleared by `takeWhatsApp`. The card shows Add balance only for wallet.
- **Roster line:** "WhatsApp: not connected" only with no account and only with `SHOW_WHATSAPP` on;
  delivered per ENG-1, with the closing line after connecting.
- **Michael rule text:** a source pin that the sentence and the link are in `hive.ts`. Whether
  Michael follows it is the replay's job (no_claim).

### Behavior changes

| Who | Today | Proposed | What the owner sees |
|---|---|---|---|
| Michael | Has no WhatsApp setup knowledge; his roster says nothing about WhatsApp | His roster says when WhatsApp is not connected; asked how to connect it, or given work that needs it, he answers with the steps and [Connect WhatsApp](dbm:settings/connections/whatsapp) | An answer from Michael with the steps and a link that opens Settings, Connections, WhatsApp |

## 0H. Document approval

Spec review: 3 rounds (scores 6, 8, 8). Round 3's six issues were fixed in this text and checked by
the parent (6 of 6), but not re-reviewed because the cap was reached. Owner answer 2026-12-05:
"Approve and continue (recommended)". That approves these document versions only.

## 0I. Temporal interrogation

```
  HOUR 1 (foundations):  Move Step into its own file; add the Bird address constants and move
                         BirdErrorKind into src/shared/whatsapp.ts. Blocker: the addresses and the
                         step 2 and 3 words need the live Bird check. Build with the dashboard
                         fallback, then swap in the checked addresses.
  HOUR 2-3 (core logic): The steps and the picker in WhatsAppSettings (connected, needs attention,
                         holder states); the picker leaves Michael out using `isGod`
                         (store.ts:123); the sendErrorKind set and clear points.
  HOUR 4-5 (integration):Add the roster line through its own per agent record (ENG-1), after the
                         team and solo branches, with the closing line (OVE-6); write the hive.ts sentence. Surprise: tests pin
                         hive rule text (test/settings-links.test.cjs, test/copy-document.test.cjs),
                         so update their pins rather than weaken them.
  HOUR 6+ (polish/tests):The listed tests; the behavior replay on five cases; the live Bird check of
                         every address and word; no dashes in any new string.
```

Effort: human about 1.5 days / CC + gstack about 1.5 hours (features ~30x, tests ~50x).

## Review sections

Current scope: SELECTIVE EXPANSION (owner choice). Accepted: D1 (A), E1, E3. Skipped: E2, E4.
Deferred: E5 (TODOS.md). Nothing is pending from Step 0.

### Section 1: Architecture

```
  Renderer                                   Main                         Outside
  ---------------------------------------    ---------------------------  -----------
  WhatsAppSettings ── Step (shared) ──┐
     │  Open buttons ──────────────── app:openExternal (http(s) only) ──> bird.com pages
     │  key field ─────────────────── whatsapp:save ── saveWhatsAppKey ──> Bird list (1 msg)
     │  picker (new) ──────────────── whatsapp:setCapability ── setWhatsAppCapability
  AddMailboxDialog ── Step (shared)
  WhatsAppSuggestionCard
     │  Add balance (new) ─────────── app:openExternal ─────────────────> Bird billing
     └─ reads p.sendErrorKind <─────── MailApprovals.whatsappSendFailed(kind?) <── send IPC
  shared/whatsapp.ts: BIRD_*_URL, BirdErrorKind (moved)  <── main/whatsapp.ts re-exports
  hooks.ts roster ── new line "WhatsApp: not connected" (SHOW_WHATSAPP, no account)
  hive.ts Michael rule ── new sentence ──> [Connect WhatsApp](dbm:settings/connections/whatsapp)
```

- **Coupling:** one new edge (shared now owns `BirdErrorKind`), which removes a main to renderer
  type leak. The picker is a second entry point to an existing IPC, not a new path.
- **Security boundary:** unchanged. Only the owner's UI grants WhatsApp; Michael's rule only links.
- **Scaling:** not relevant, since this is a one time setup screen. The roster line adds about 30
  bytes per roster.
- **Rollback:** `SHOW_WHATSAPP` off hides the Settings group, the Access card and the roster line,
  and leaves the sentence out of Michael's rule. A full rollback is reverting the
  commit, in minutes.

Findings: none need the owner.

### Section 2: Error & rescue map

```
  CODEPATH                    | WHAT CAN GO WRONG                 | KIND
  ----------------------------|-----------------------------------|----------------------
  Step Open button            | blocked url / shell rejects       | {ok:false} / rejection (no catch at index.ts:7175 today)
  saveWhatsAppKey             | bad prefix                        | validation
                              | Bird 401/403/421                  | BirdError auth
                              | network                           | BirdError network
                              | 402/429/other                     | BirdError wallet/rate/...
                              | secret store fails                | setSecret !ok
  picker Give it              | someone else holds it (race)      | {ok:true, heldBy}
                              | account removed meanwhile         | {ok:false, reason}
                              | IPC throws                        | exception
  owner Send                  | not connected                     | no kind
                              | Bird wallet                       | BirdError wallet
                              | window, auth, network, ...        | BirdError <kind>
  Add balance button          | openExternal fails                | {ok:false}

  KIND                 | RESCUED? | RESCUE ACTION                          | OWNER SEES
  ---------------------|----------|----------------------------------------|------------------------
  openExternal fails   | Y (new)  | app:openExternal catches shell's rejection, answers {ok:false}; button shows the address | "Open <address> in your browser"
  validation           | Y        | refuse before any call                 | new bad prefix words
  auth                 | Y        | refuse, nothing saved                  | new auth words
  network/other        | Y        | refuse, nothing saved                  | existing words
  setSecret !ok        | Y        | refuse                                 | existing words
  heldBy race          | Y (new)  | no move; refresh                       | "{name} checks WhatsApp now"
  setCapability !ok    | Y (new)  | keep the picker                        | the reason in the alert line
  IPC exception        | Y        | keep the picker                        | capabilities.saveFailed
  send, no kind        | Y        | card back to waiting                   | existing words, no balance button
  wallet               | Y        | card back to waiting, kind saved       | words + Add balance in Bird
```

Findings, each a small mechanic decided under the owner's rule (plan reviews decide small choices,
2026-10-27). See ledger rows S2-1 and S2-2:

- **S2-1:** the picker's failure and race outcomes are shown, not silent.
- **S2-2:** a failed Open button shows the address.

The mailbox dialog ignores openExternal's result today. That is left alone, because it is outside
this plan.

### Section 3: Security & threat model

| Threat | Likelihood | Impact | Mitigated? |
|---|---|---|---|
| Owner pastes the Bird key in Michael's conversation | Med | Med (key in the hive log) | Partly. Replay case 4 checks that Michael never repeats or uses it. The text still lands in the log as today for any pasted secret; no new exposure. |
| An Open button sends the owner to a wrong or look-alike site | Low | Med | Yes. The addresses are constants, checked live, https on bird.com, and app:openExternal allows http(s) only (src/main/index.ts:3239). |
| Michael grants WhatsApp himself | Low | High | Yes. The rule only links; capability changes stay owner IPC only (hooks gate unchanged). |
| A customer's display name shown in the picker | n/a | n/a | The picker lists members, not contacts. |
| The roster line leaks state to members | Low | Low | The roster goes only to Michael (hooks.ts:1017-1018). |

No High findings.

### Section 4: Data flow & interaction edge cases

```
  key text -> trim/prefix check -> Bird list(1) -> setSecret -> config.whatsapp -> steps hide, picker shows
     |nil/empty: Connect disabled      |401: auth words, nothing saved   |fail: nothing saved
     |spaces/long: bad prefix words    |timeout: network words
  picker choice -> setCapability -> config caps -> "Checked by X"; pending restart if running
     |none chosen: Give it off  |race: heldBy words  |removed: reason words
  Send -> Bird send -> wallet 402 -> sendError + sendErrorKind -> card: words + Add balance
                    -> other kind -> sendError, kind replaced    -> card: words only
  take (Send/Copy again) -> sendError and sendErrorKind cleared
```

| Interaction | Edge case | Handled? | How |
|---|---|---|---|
| Give it | double click | Yes (S4-1) | button off while busy |
| Give it | member archived while the screen is open | Yes | archived members are a separate list; the grant fails with a reason |
| Connect | click while checking | Yes | already busy-disabled today |
| Steps | the owner connects, then removes WhatsApp | Yes | steps and cost line come back (no account) |
| Steps | needs-attention (key refused later) | Yes | steps stay hidden; Fix shows the key field and the new auth words |
| Add balance | the owner tops up, then Sends again | Yes | take clears the kind; a new failure sets its own |
| Picker | Michael is the only member | Yes | Michael listed |

Async ordering: the only shared state is `config.agentCapabilities`. Two writers (Settings picker,
Access card) both go through `setWhatsAppCapability`, which reads config fresh and answers `heldBy`
instead of overwriting (move needs `move=true`). Either order ends with one holder and the second
caller told who holds it. Test: grant from one path, then from the other without move, and expect
heldBy.

### Section 5: Code quality

- **Fits existing patterns:** the shared Step mirrors the mailbox steps; the roster line mirrors
  `unheldMailboxesLine`; `sendErrorKind` sits next to `sendError`.
- **No duplication:** the who should check it advice stays only in `whatsappAddedNote`.
- **Branching in WhatsAppSettings:** it grows to about 5 states. Each state gets its own small block,
  and no function branches more than 5 times. No issues.

### Section 6: Tests

```
  NEW THING                          TYPE   HAPPY                       FAILURE                    EDGE
  shared Step                        unit   mailbox steps unchanged     n/a                        n/a
  steps + cost line visibility       unit   shown with no account       hidden when connected      hidden for Change key / Fix
  Open buttons                       unit   each uses its constant      openExternal !ok -> address shown
  picker                             unit   grant calls setCapability   reason shown; heldBy shown Michael alone listed; none chosen = off
  refusal words                      unit   bad prefix words            auth words                 fallback words exist
  sendErrorKind                      unit   wallet set -> button        other kind replaces        take clears
  roster line                        unit   no account -> line          connected -> no line       SHOW_WHATSAPP off -> no line; once per session; closing line
  Michael rule                       pin    sentence + link in hive.ts  n/a                        no dashes
  Michael behavior                   replay 5 cases                     case 4 (pasted key)        case 5 (unrelated work)
  Bird pages and words               manual live check before ship
```

| Behavior | Assertion | Rejects | no_claim |
|---|---|---|---|
| Steps visibility | cards render only when `config.whatsapp` is absent | steps shown to a connected owner | real Bird pages (live check) |
| Picker grant | `whatsappSetCapability(id, true)` and pending restart as Access card | a second grant path that skips the restart | whether the member picks up WhatsApp (existing spawn tests) |
| sendErrorKind | `'wallet'` after a 402; absent after take and after a non wallet failure | a stale Add balance button | Bird's 402 shape (existing classify tests) |
| Roster line | exact line, once per session, closing line after connecting | Michael told "not connected" when it is | Michael's behavior (replay) |
| Michael rule | source pin | the sentence or link dropped | whether Michael follows it (replay) |

- **2am Friday test:** the live Bird check plus replay case 2.
- **Hostile QA:** replay case 4, the pasted key.
- **Chaos:** the heldBy race.
- **Flakiness:** none. The replay is outside the suite.

### Section 7: Performance

No new queries, loops or calls on a schedule. One roster line. No issues found.

### Section 8: Observability

- **Grants:** the picker reuses `setWhatsAppCapability`, which already tells Michael
  (`whatsappGrantedNote`).
- **Key refusals:** already logged by kind in `[whatsapp]` lines.
- **Send failures:** already logged (index.ts:5168).
- **Gap:** a failed Open button gets no log line. Under S2-2, add a `[whatsapp] open page failed`
  line.
- **Debuggability:** the setup state is in config, and the card keeps `sendErrorKind`.

### Section 9: Deployment & rollout

- **Release:** ships with the WhatsApp feature (not yet released) on the running branch, behind
  `SHOW_WHATSAPP`.
- **Data changes:** no migration. `sendErrorKind` is an optional JSON field, and older cards simply
  lack it.
- **Order before ship:** live Bird check, then the replay, then the land.
- **Rollback:** flag off, or revert.
- **Post-ship check:** a fresh office with no account shows the steps; each button opens the right
  page.

```
  build -> unit tests -> live Bird check (addresses, words) -> behavior replay (5 cases) -> ship
  rollback: problem? -> SHOW_WHATSAPP=false build -> or git revert -> re-ship
```

### Section 10: Long-term trajectory

- **Debt:** the Bird addresses go stale when Bird moves pages. The dashboard fallback limits the
  damage, and the live check repeats at each release that touches WhatsApp.
- **Path:** a second provider later adds its own steps array, and the shared Step makes that cheap.
- **Reversibility:** 5/5 for the UI, 4/5 for the Michael rule (needs a replay to remove).
- **Next phase:** the website guide (TODOS.md), then maybe the skipped first message check if owners
  ask "did it work?".
- **Platform:** the shared Step can serve any future outside setup (QuickBooks, Shopify keys).
- **Retrospective:** E2 skipped means a wrong number link is found only when a customer writes. That
  is not load-bearing for the accepted items.

### Section 11: Design & UX

```
  [no account]
     steps 1-3 (Open) + step 4 key field + cost line
        | Connect ok
        v
  [connected, nobody checks]
     status badge, number line, picker + Give it
        | Give it ok
        v
  [connected, X checks]
     "Checked by X"
        | Bird refuses key later
        v
  [needs attention]
     badge, reason, Fix -> key field only
        | new key ok
        v
  back to [connected, X checks]
  (Remove from any connected state -> [no account])
```

| Feature | Loading | Empty | Error | Success | Partial |
|---|---|---|---|---|---|
| Key | "Checking…" | Connect off | refusal words | steps hide | n/a |
| Picker | Give it off while busy | Give it off, nothing chosen | reason or heldBy words | "Checked by X" | restart pending note |
| Open buttons | n/a | n/a | address shown | page opens | n/a |
| Add balance | n/a | hidden unless wallet | address shown | page opens | n/a |

- **Accessibility:** the steps are an ordered list with screen reader numbers (Step already does
  this); the picker is a labelled select; the buttons are real buttons.
- **The owner's rules:** less verbose UI (steps only while not connected; one title and one line
  each), no dashes, HTML/CSS mockups only if a mockup is wanted.
- **Recommendation:** run /plan-design-review before building, since this is mostly a screen change.

## Decision ledger

| ID and owner | Contract and evidence | Current | Proposed | Status | Exact approval and scope |
|---|---|---|---|---|---|
| D1-APPROACH (owner) | Owner concern: setup "is not very obvious from the whatsapp connection settings" (/plan-ceo-review args); P1 to P9 | Steps in one InfoTip paragraph | A) Visible guided steps in Settings; B) Clearer InfoTip words and one Open Bird button; C) In-app setup wizard that checks each step live | approved: A | Owner answer to D1, 2026-12-05: "Visible guided steps (recommended)". Scope: the 4 visible steps (3 with Open buttons), one visible cost line, the who checks it picker in Settings, and refusal words naming the setting. Not C's live checks. |
| E1 (owner) | Michael answers setup questions; precedent: the email rule in src/main/hive.ts:440 ends with [Connect your email](dbm:settings/connections/mailboxes/add) | Michael has no WhatsApp setup words | A roster line "WhatsApp: not connected" (hooks.ts:1031, only with no account, behind SHOW_WHATSAPP) plus one sentence in Michael's rule (hive.ts:440): asked how to connect WhatsApp, or work needs WhatsApp and none is connected, answer with the steps in short and end with [Connect WhatsApp](dbm:settings/connections/whatsapp). Behavior replay before ship (owner rule 2026-11-07) | approved: Add | Owner answer to D3, 2026-12-05: "Add to this plan (recommended)". Scope: Michael answers with the steps and the Settings link; he does not do setup or touch the key. |
| E2 (owner) | First message check; P6 (en.json:1520) | "Number shows after the first message" | Test message prompt and a Working state | declined: Skip | Owner answer to D4, 2026-12-05: "Skip". Not in scope, no TODO. |
| E3 (owner) | Balance known before Send fails; P4 (research.md:487), P5 (whatsapp.ts:69) | Card shows "Add balance in Bird" words after a refused Send | D1's visible cost line says Send needs a Bird balance and Copy is free; a card refused for balance (`sendErrorKind: 'wallet'`) shows an "Add balance in Bird" button that opens Bird's billing page through openExternal | approved: Add | Owner answer to D5, 2026-12-05: "Add to this plan (recommended)". Scope: the line and the button only; the app never handles money. |
| E4 (owner) | Wrong workspace hint after a quiet day | no hint | One time check, one hint line | declined: Skip | Owner answer to D6, 2026-12-05: "Skip". Not in scope, no TODO. |
| E5 (owner) | Website setup guide with Bird screenshots | none | Guide page in the website repo, linked from step 1 | deferred | Owner answer to D7, 2026-12-05: "Defer to TODOS.md (recommended)". Reason: separate repo, push is a production deploy. Written to TODOS.md. |
| S2-1 (Section 2) | Picker outcomes visible; setWhatsAppCapability returns heldBy or reason | not built | heldBy -> "{name} checks WhatsApp now"; reason -> alert line; exception -> capabilities.saveFailed | approved (standing rule) | Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation. |
| S2-2 (Section 2, 8) | Open button failure visible; app:openExternal returns {ok:false} | ignored (mailbox too) | alert line "Open <address> in your browser" plus a `[whatsapp] open page failed` log line, for the WhatsApp buttons only | approved (standing rule) | Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation. |
| S4-1 (Section 4) | Give it double click | n/a | button off while busy | approved (standing rule) | Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation. |
| OV-1 (outside voice) | E1 trigger had no connected guard, against replay case 3 | trigger: asks how to connect | trigger needs the roster "not connected" | approved (standing rule) | Outside voice (DeepSeek V4 Pro via codex, 2026-12-05), verified against the code by the parent. Correction within approved scope; small mechanics under the owner's standing rule (2026-10-27). |
| OV-2 (outside voice) | Rollback claim false for the direct ask path | sentence always in the rule | sentence only with SHOW_WHATSAPP on | approved (standing rule) | Outside voice (DeepSeek V4 Pro via codex, 2026-12-05), verified against the code by the parent. Correction within approved scope; small mechanics under the owner's standing rule (2026-10-27). |
| OV-3 (outside voice) | Picker listed Research and the assistant; main refuses Research with no reason (index.ts:5113) | store agents minus Michael | workers only; Research and assistant left out; a reasonless failure shows capabilities.saveFailed | approved (standing rule) | Outside voice (DeepSeek V4 Pro via codex, 2026-12-05), verified against the code by the parent. Correction within approved scope; small mechanics under the owner's standing rule (2026-10-27). |
| OV-4 (outside voice) | app:openExternal does not catch the shell rejection (index.ts:7175) | assumed {ok:false} | catch in the handler, answer {ok:false} | approved (standing rule) | Outside voice (DeepSeek V4 Pro via codex, 2026-12-05), verified against the code by the parent. Correction within approved scope; small mechanics under the owner's standing rule (2026-10-27). |
| OV-5 (outside voice) | Roster line never reaches a solo office (hive.ts:5875, hooks.ts:1035) | appended to the team roster only | the line goes to Michael on its own when there is no team roster | approved (standing rule) | Outside voice (DeepSeek V4 Pro via codex, 2026-12-05), verified against the code by the parent. Correction within approved scope; small mechanics under the owner's standing rule (2026-10-27). |
| OV-6 (outside voice) | Keys can start bm_ (shared/whatsapp.ts:98) | "starts with bk_" | "bk_ or bm_" | approved (standing rule) | Outside voice (DeepSeek V4 Pro via codex, 2026-12-05), verified against the code by the parent. Correction within approved scope; small mechanics under the owner's standing rule (2026-10-27). |
| OV-7 (outside voice) | Connect proves read only (whatsapp.ts:708) | "WhatsApp messages access" | "which reads and sends"; the live check confirms the access covers sending | approved (standing rule) | Outside voice (DeepSeek V4 Pro via codex, 2026-12-05), verified against the code by the parent. Correction within approved scope; small mechanics under the owner's standing rule (2026-10-27). |
| OV-8 (outside voice) | Replay case 4 expects behavior the rule never states | never asks for the key | never repeats, stores or uses a pasted key | approved (standing rule) | Outside voice (DeepSeek V4 Pro via codex, 2026-12-05), verified against the code by the parent. Correction within approved scope; small mechanics under the owner's standing rule (2026-10-27). |
| OV-9 (outside voice) | TODOS.md guide note names the deleted whatsapp.steps key | whatsapp.steps* | whatsapp.stepN* keys | approved (standing rule) | Outside voice (DeepSeek V4 Pro via codex, 2026-12-05), verified against the code by the parent. Correction within approved scope; small mechanics under the owner's standing rule (2026-10-27). |
| ENG-1 (eng, Scope Challenge) | Roster line has two delivery paths (hooks.ts:1038-1056) | "under its own key" (OV-5) | `whatsappSetupLine(cfg)` delivered once per session and on change via `deliveredWhatsAppLineByAgent`, appended after both team and solo branches, Michael only | approved (standing rule) | Eng review 2026-12-06. Decided under the owner's standing rules "No code arrangement questions" and "plan reviews: decide small choices" (test shape, small mechanics). |
| ENG-2 (eng, Architecture/Tests) | openExternal handler change and the shared Step move put existing behavior at risk | no regression contract | Keep the mailbox step tests (re-pin the import); new app-open-external test: allowed schemes open, others blocked, shell rejection answers {ok:false} | approved (standing rule) | Eng review 2026-12-06. Decided under the owner's standing rules "No code arrangement questions" and "plan reviews: decide small choices" (test shape, small mechanics). |
| ENG-3 (eng, Code quality) | WhatsAppSettings grows to 5 states | one component | `WhatsAppSetupSteps` and `WhatsAppHolderPicker` as subcomponents (OVE-1 moves `WhatsAppSetupSteps` to its own file); pure `pickableMembers(agents)` in src/shared/whatsapp.ts | approved (standing rule) | Eng review 2026-12-06. Decided under the owner's standing rules "No code arrangement questions" and "plan reviews: decide small choices" (test shape, small mechanics). |
| OVE-1 (eng outside voice) | Render test cannot load WhatsAppSettings.tsx (imports @/hooks; load-ts.cjs:56) | WhatsAppSetupSteps inside WhatsAppSettings.tsx | WhatsAppSetupSteps in its own alias-free file | approved (standing rule) | Eng outside voice (DeepSeek V4 Pro via codex, 2026-12-06), verified by the parent (load-ts.cjs:56 resolves only relative and @shared/; index.ts:7171 inline handler; hive.ts:6350 SOLO_ENDED). Decided under the owner's standing rules (arrangement, test shape, small mechanics); within approved scope. |
| OVE-2 (eng outside voice) | openExternal handler is inline in index.ts, not testable | test against the handler | extract openExternalGuarded(url, open) to src/main/openExternal.ts; index.ts calls it | approved (standing rule) | Eng outside voice (DeepSeek V4 Pro via codex, 2026-12-06), verified by the parent (load-ts.cjs:56 resolves only relative and @shared/; index.ts:7171 inline handler; hive.ts:6350 SOLO_ENDED). Decided under the owner's standing rules (arrangement, test shape, small mechanics); within approved scope. |
| OVE-3 (eng outside voice) | E3 button and the kind wiring had no test | storage tests only | pure showsAddBalance(p) + source pins for index.ts kind passing and the card button + en key | approved (standing rule) | Eng outside voice (DeepSeek V4 Pro via codex, 2026-12-06), verified by the parent (load-ts.cjs:56 resolves only relative and @shared/; index.ts:7171 inline handler; hive.ts:6350 SOLO_ENDED). Decided under the owner's standing rules (arrangement, test shape, small mechanics); within approved scope. |
| OVE-4 (eng outside voice) | Roster contract said both layoutKey and its own map | two contracts | ENG-1 only; T6 and the plan text updated | approved (standing rule) | Eng outside voice (DeepSeek V4 Pro via codex, 2026-12-06), verified by the parent (load-ts.cjs:56 resolves only relative and @shared/; index.ts:7171 inline handler; hive.ts:6350 SOLO_ENDED). Decided under the owner's standing rules (arrangement, test shape, small mechanics); within approved scope. |
| OVE-5 (eng outside voice) | Add balance button failure unspecified | address shown for setup buttons | every WhatsApp openExternal button, Add balance included, shows the address on failure | approved (standing rule) | Eng outside voice (DeepSeek V4 Pro via codex, 2026-12-06), verified by the parent (load-ts.cjs:56 resolves only relative and @shared/; index.ts:7171 inline handler; hive.ts:6350 SOLO_ENDED). Decided under the owner's standing rules (arrangement, test shape, small mechanics); within approved scope. |
| OVE-6 (eng outside voice) | No closing line when WhatsApp gets connected mid session | line just stops | one "WhatsApp is connected now." line, like SOLO_ENDED | approved (standing rule) | Eng outside voice (DeepSeek V4 Pro via codex, 2026-12-06), verified by the parent (load-ts.cjs:56 resolves only relative and @shared/; index.ts:7171 inline handler; hive.ts:6350 SOLO_ENDED). Decided under the owner's standing rules (arrangement, test shape, small mechanics); within approved scope. |
| D1-FOLD (owner, design review) | Four step cards always open while not connected push the rest of Connections down by about 470 px for owners who never use WhatsApp | steps always shown (D1) | A Connect WhatsApp button unfolds the steps in place; folded by default; Michael's link opens them unfolded | approved: B | Owner answer to Design D1-FOLD, 2026-12-06: "B: Connect button (recommended)". Scope: the fold and the deep link only; the steps, words and buttons stay as D1 approved. |
| DR-1 (design, Pass 1) | Key field placement and cost line placement unspecified | key field "as today", cost line "under the steps" | key field and Connect inside step 4's card; cost line as a hint under the list, only while unfolded | approved (standing rule) | Design review 2026-12-06. Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation; inside D1 scope. |
| DR-2 (design, Pass 2) | Failed open address hard to copy | plain text | IBM Plex Mono 12 px on card, `user-select: all` | approved (standing rule) | Design review 2026-12-06. Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation; inside D1 scope. |
| DR-3 (design, Pass 2) | Restart pending after Give it has no words | none | `whatsapp.pickedRestart` "{{name}} starts checking it after a restart." as a status line | approved (standing rule) | Design review 2026-12-06. Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation; inside D1 scope. |
| DR-4 (design, Pass 3) | Owner leaves for Bird and the phone, then comes back | unspecified | the panel stays unfolded while Settings is open | approved (standing rule) | Design review 2026-12-06. Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation; inside D1 scope. |
| DR-5 (design, Pass 4, 6) | Three buttons all read "Open Bird" | Open Bird x3 | "Sign up at Bird", "Open Bird", "Open API keys" | approved (standing rule) | Design review 2026-12-06. Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation; inside D1 scope. |
| DR-6 (design, Pass 5) | Tokens for the new pieces unnamed | Step only | PixelButton sizes, a visible picker label over a cth-input select, hint lines, existing error lines | approved (standing rule) | Design review 2026-12-06. Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation; inside D1 scope. |
| DR-7 (design, Pass 6) | Focus and announcements after unfold, Connect, Fix | unspecified | focus to step 1's button, then the picker (or the title), key field on Fix; role=status after Connect; aria-expanded on the button | approved (standing rule) | Design review 2026-12-06. Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27): small mechanics take the recommendation; inside D1 scope. |
| DR-8 (design, OVD-2) | Key refusal far from the key | panel foot | inside step 4 (or under the Fix field), cleared when the key changes | approved (standing rule) | Design review 2026-12-06, from the design outside voice (DeepSeek V4 Pro via codex). Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27); inside D1 and E3 scope. |
| DR-9 (design, OVD-4) | Send primary while a balance refusal stands | Send primary | Add balance in Bird primary, Send secondary until the next Send or Copy | approved (standing rule) | Design review 2026-12-06, from the design outside voice (DeepSeek V4 Pro via codex). Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27); inside D1 and E3 scope. |
| DR-10 (design, OVD-7) | Cost said three times | step 1 repeats the cost | step 1 line "Sign up for free." | approved (standing rule) | Design review 2026-12-06, from the design outside voice (DeepSeek V4 Pro via codex). Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27); inside D1 and E3 scope. |
| DR-11 (design, OVD-9) | Give it busy has no words | button off only | "Giving it…" while busy | approved (standing rule) | Design review 2026-12-06, from the design outside voice (DeepSeek V4 Pro via codex). Decided under the owner's standing rule "plan reviews: decide small choices" (2026-10-27); inside D1 and E3 scope. |

## Answered: D1-APPROACH (owner chose A)
Commitment comparison:

```text
Commitment                         | Source            | Current        | A                 | B              | C
Steps visible without the icon     | P1, owner concern | no             | yes               | no             | yes
Each Bird page one click away      | P8 pattern        | no             | yes (3 buttons)   | 1 button       | yes
Bird's own names for the key access| P2, P3            | no             | yes               | yes            | yes
Cost and balance said up front     | P4, P5            | in the icon    | one visible line  | in the icon    | yes
Pick who checks it in Settings     | P7                | no             | yes               | no             | yes
Live check of each step in Bird    | dream state       | no             | no                | no             | yes (needs Bird calls not yet proven)
Refusal names setting and workspace| P9                | no             | yes               | yes            | yes
```

Question: D1 — D1-APPROACH: How should Settings walk an owner through the Bird setup?
Header: Setup path
A) Visible guided steps (recommended)
When WhatsApp is not connected, Settings shows 4 numbered steps (make a Bird account, link your WhatsApp Business app number, make a key with WhatsApp messages access, paste it), each Bird page one click away, plus one line on cost and a "who checks it" picker after connecting. Effort M, risk low; reuses the mailbox Step component. ✅ Fixes every gap the owner hit in one screen ✅ Same pattern owners already know from adding Gmail ❌ Still relies on Bird's pages staying where the buttons point.
B) Better words, one button
Keep the info icon, rewrite the steps with Bird's exact names, add an Open Bird button and clearer key refusals. Effort S, risk low. ✅ Smallest change, a few strings and one button ✅ Keeps the screen as short as today ❌ Steps stay hidden, which is the problem the owner raised ❌ Does not fix the balance surprise or the missing "who checks it" step.
C) Setup wizard with live checks
A dialog that walks each step and checks it in Bird as the owner goes (account, number linked, key access, balance), then sends a test. Effort L, risk medium. ✅ Closest to the 12 month ideal ✅ Catches a wrong workspace before the owner pastes the key ❌ Needs Bird calls the live test has not proven (number status, balance) ❌ About three times the work of A.

Approval readiness: PASS. Checked rows: D1-APPROACH (owner D1 answer), E1 (owner D3), E2 (owner D4,
declined), E3 (owner D5), E4 (owner D6, declined), E5 (owner D7, deferred), S2-1, S2-2, S4-1 and
OV-1 to OV-9 (owner standing rule "plan reviews: decide small choices", 2026-10-27; each stays inside
D1, E1 or E3 scope). Eng review recheck (2026-12-06): ENG-1 to ENG-3 and OVE-1 to OVE-6 (owner
standing rules "No code arrangement questions" and "plan reviews: decide small choices", 2026-10-27;
each a correction or test shape inside D1, E1 or E3); ENG-2 carries its regression contract.
Approval readiness (eng): PASS.
Design review recheck (2026-12-06): D1-FOLD (owner answer, "B: Connect button (recommended)");
DR-1 to DR-11 (owner standing rule "plan reviews: decide small choices", 2026-10-27; inside D1 or E3
scope). OVD-8 and OVD-10 declined with reasons. Approval readiness (design): PASS.

## NOT in scope

| Item | Disposition | Reason |
|---|---|---|
| E2 First message check | Skipped (owner, D4) | Owner choice; no TODO |
| E4 Wrong workspace hint after a quiet day | Skipped (owner, D6) | Owner choice; no TODO |
| E5 Website setup guide with Bird screenshots | Deferred (owner, D7) | Separate repo, production deploy; in TODOS.md |
| Roster line while WhatsApp needs a new key | Out of scope (decided, Section 2 of the accepted plan) | The owner already gets the "WhatsApp stopped working" card |
| C) Setup wizard with live checks | Declined (owner, D1 chose A) | Needs unproven Bird calls; about 3x the work |

## What already exists

See 0B: `Step` (AddMailboxDialog.tsx:247), `openExternal`, `saveWhatsAppKey`,
`setWhatsAppCapability`, `whatsappAddedNote`, `InfoTip`, `unheldMailboxesLine`, and the email rule in
hive.ts:440. All are reused; nothing is rebuilt.

## Dream state delta

After this plan, an owner can follow the setup without outside help, knows the cost, and hands
WhatsApp to a member on the same screen. Michael answers setup questions. Still short of the ideal:
no live check of each step (C was declined), no test message (E2 skipped), and no screenshots (E5
deferred).

## Error & Rescue Registry

| Codepath | Failure | Rescue | Owner sees |
|---|---|---|---|
| WhatsApp step Open buttons, Add balance | URL blocked; shell rejects (OV-4) | handler answers {ok:false}; button shows the address; log line | "Open <address> in your browser" |
| saveWhatsAppKey | bad prefix | refuse before any call | new bad prefix words (bk_ or bm_) |
| saveWhatsAppKey | Bird auth | refuse, nothing saved | new auth words (workspace, Developers, API keys, reads and sends) |
| saveWhatsAppKey | network / other kind | refuse, nothing saved | existing words |
| saveWhatsAppKey | secret store fails | refuse | existing words |
| picker Give it | heldBy race | no move, refresh | "{name} checks WhatsApp now" |
| picker Give it | reason / no reason (Research) | keep picker | the reason, or capabilities.saveFailed |
| picker Give it | IPC throws | keep picker | capabilities.saveFailed |
| owner Send | not connected | card back to waiting, no kind | existing words |
| owner Send | wallet | card back, kind 'wallet' | words + Add balance in Bird |
| owner Send | other Bird kind | card back, kind replaced | existing words |
| roster line | no team roster (solo) | line sent on its own (OV-5) | Michael still knows |

## Failure Modes Registry

```
  CODEPATH            | FAILURE MODE              | RESCUED? | TEST? | USER SEES?            | LOGGED?
  --------------------|---------------------------|----------|-------|-----------------------|--------
  Open buttons        | shell rejects             | Y        | Y     | address shown         | Y (new)
  key save            | wrong prefix              | Y        | Y     | words                 | Y
  key save            | auth / wrong workspace    | Y        | Y     | words                 | Y
  key save            | read only key             | partial  | live  | fails at first Send   | Y
  picker              | race / refused / throws   | Y        | Y     | words                 | Y (grant note)
  Send                | wallet                    | Y        | Y     | words + button        | Y
  sendErrorKind       | stale after later failure | Y        | Y     | right button or none  | n/a
  roster line         | solo office               | Y        | Y     | Michael answers       | n/a
  roster line         | SHOW_WHATSAPP off         | Y        | Y     | nothing               | n/a
  Michael rule        | pasted key                | replay   | replay| key not repeated      | hive log
```

CRITICAL GAPS: 0. The read only key row is a known limit, covered by the step words and the live check.

## Diagrams

Produced above: system architecture (Section 1), data flow with shadow paths (Section 4), state
machine (Section 11), error flow (Section 2 tables), deployment and rollback (Section 9).

Stale diagram audit: no ASCII diagrams in the files this plan touches (WhatsAppSettings.tsx,
AddMailboxDialog.tsx, whatsapp.ts, hooks.ts, hive.ts, mailApprovals.ts, mailProposals.ts,
WhatsAppSuggestionCard.tsx, docs/designs/whatsapp-channel.md). 0 stale.

## Implementation Tasks

Synthesized from this review's findings. Each task comes from a specific finding above. Run them
with Claude Code or Codex, and tick each box as it ships. Ratios: features ~30x, tests ~50x, manual
checks 1x.

- [x] **T1 (P1, human: ~4h / CC: ~15min)**: Settings: four visible steps, cost line, InfoTip keys
  - Surfaced by: D1, accepted plan section 1
  - Files: src/renderer/src/components/WhatsAppSettings.tsx, src/renderer/src/components/WhatsAppSetupSteps.tsx (OVE-1), src/renderer/src/components/AddMailboxDialog.tsx, a new shared step component file, src/shared/whatsapp.ts, src/renderer/src/i18n/locales/en.json
  - Verify: `npm test` (new whatsapp-setup-steps test, mailbox step tests unchanged)
- [x] **T2 (P1, human: ~3h / CC: ~10min)**: Settings: picker with Give it
  - Surfaced by: D1, S2-1, S4-1, OV-3
  - Files: src/renderer/src/components/WhatsAppSettings.tsx, src/renderer/src/i18n/locales/en.json
  - Verify: picker tests (workers only, off until chosen, heldBy and reason words, pending restart)
- [x] **T3 (P1, human: ~1h / CC: ~5min)**: Key refusal words and the BirdErrorKind move
  - Surfaced by: D1, OV-6, OV-7, spec review round 3
  - Files: src/main/whatsapp.ts, src/shared/whatsapp.ts
  - Verify: refusal string tests; `npm run typecheck`
- [x] **T4 (P1, human: ~1h / CC: ~5min)**: openExternal catches the shell rejection; WhatsApp buttons show the address
  - Surfaced by: S2-2, OV-4
  - Files: src/main/openExternal.ts (new, OVE-2), src/main/index.ts, src/renderer/src/components/WhatsAppSettings.tsx, src/renderer/src/components/WhatsAppSuggestionCard.tsx
  - Verify: app-open-external test: {ok:false} on rejection, schemes unchanged
- [x] **T5 (P1, human: ~2h / CC: ~10min)**: sendErrorKind lifecycle and the Add balance in Bird button
  - Surfaced by: E3, spec review rounds 1 and 3
  - Files: src/shared/mailProposals.ts, src/main/mailApprovals.ts, src/main/index.ts, src/renderer/src/components/WhatsAppSuggestionCard.tsx, en.json
  - Verify: set, replace and clear tests; button only for wallet
- [x] **T6 (P1, human: ~3h / CC: ~15min)**: Roster line "WhatsApp: not connected", solo path included
  - Surfaced by: E1, spec review round 1, OV-5
  - Files: src/shared/agentAccess.ts, src/main/hooks.ts
  - Verify: roster line tests (no account, connected, SHOW_WHATSAPP off, solo office, once per session, the closing line after connecting)
- [x] **T7 (P1, human: ~1h / CC: ~10min)**: Michael rule sentence
  - Surfaced by: E1, OV-1, OV-2, OV-8
  - Files: src/main/hive.ts, test/settings-links.test.cjs, test/copy-document.test.cjs
  - Verify: source pin test; no dashes
- [x] **T8 (P1, human: ~30min / CC: ~20min)**: Bird check of every address and word; swap the constants (done 2026-12-05 against Bird's docs, no sign in)
  - Surfaced by: P3, spec review round 1, OV-7
  - Files: src/shared/whatsapp.ts, en.json, src/main/whatsapp.ts, src/main/hive.ts
  - Verify: each button opens the right Bird page; WhatsApp messages access covers sending
  - Found: app.bird.com is Bird's older CRM; this platform's dashboard is bird.com/dashboard. Pages from the links in Bird's docs: signup `bird.com/dashboard/signup`, numbers `bird.com/dashboard/w/whatsapp/numbers`, API keys `bird.com/dashboard/w/api-keys`. Keys live under Platform tools, API keys; the permission is `whatsapp` at write (send, which includes read). Keys start `bk_{region}_` (bm_ still accepted in code). Funds: Billing overview, Add funds (billing is per organization; its address came from the signed in check below). The button and wallet words now say Add funds, as Bird does. Coexistence linking: Numbers, New number, Keep using the Business app, Meta's steps, QR from the app's Settings, Account, Business Platform. Replay rerun after the rule's key words changed: 5 of 5.
  - Signed in check (same day, owner's account): API keys, Numbers and billing pages all open. The live menu is Platform tools, Developer tools, API keys (the docs say Platform tools only); the form's Scopes, WhatsApp, `whatsapp` row reads "Send and read WhatsApp messages" with None, Read, Write. Billing is `bird.com/dashboard/o/billing/overview` (Billing overview, with Add funds); `/o/` fills in the organization as `/w/` fills in the workspace. Step 2's New number choices could not be seen (the account is at its one number limit), so its words stay from Bird's docs.
- [x] **T9 (P1, human: ~1h / CC: ~20min)**: Behavior replay, five cases (passed 2026-12-06: 5 of 5 cases, 3 of 3 runs each, `WHATSAPP_SETUP_EVAL=1 node --test test/whatsapp-setup-eval.test.cjs`)
  - Surfaced by: E1 ship gate (owner rule 2026-11-07)
  - Files: none (a replay run)
  - Verify: all five cases pass

## Completion Summary

```
  +====================================================================+
  |            MEGA PLAN REVIEW — COMPLETION SUMMARY                   |
  +====================================================================+
  | Mode selected        | SELECTIVE EXPANSION                         |
  | System Audit         | steps hidden in an InfoTip; key access words|
  |                      | vague; balance found only on failed Send    |
  | Step 0               | D1 visible guided steps; E1, E3 accepted;   |
  |                      | E2, E4 skipped; E5 deferred                 |
  | Section 1  (Arch)    | 0 issues found                              |
  | Section 2  (Errors)  | 12 error paths mapped, 2 GAPS (resolved)    |
  | Section 3  (Security)| 5 threats, 0 High severity                  |
  | Section 4  (Data/UX) | 7 edge cases mapped, 1 unhandled (resolved) |
  | Section 5  (Quality) | 0 issues found                              |
  | Section 6  (Tests)   | Diagram produced, 0 gaps                    |
  | Section 7  (Perf)    | 0 issues found                              |
  | Section 8  (Observ)  | 1 gap found (resolved in S2-2)              |
  | Section 9  (Deploy)  | 1 risk flagged (Bird addresses, live check) |
  | Section 10 (Future)  | Reversibility: 5/5 UI, 4/5 rule; debt: 1    |
  | Section 11 (Design)  | 0 issues; /plan-design-review recommended   |
  +--------------------------------------------------------------------+
  | NOT in scope         | written (5 items)                           |
  | What already exists  | written                                     |
  | Dream state delta    | written                                     |
  | Error/rescue registry| 12 rows, 0 CRITICAL GAPS                    |
  | Failure modes        | 10 total, 0 CRITICAL GAPS                   |
  | TODOS.md updates     | 1 item proposed (E5, deferred)              |
  | Scope proposals      | 5 proposed, 2 accepted                      |
  | CEO plan             | written                                     |
  | Outside voice        | codex (deepseek-v4-pro), completed, 9 found |
  | Lake Score           | N/A (no coverage scored questions)          |
  | Diagrams produced    | 5 (architecture, data flow, state, error,   |
  |                      | deploy/rollback)                            |
  | Stale diagrams found | 0                                           |
  | Unresolved decisions | 0                                           |
  | Reality rows         | 7/7 rows, 1 unverified                      |
  +====================================================================+
```

### Unresolved Decisions

None.

## Eng review (plan-eng-review, 2026-12-06)

Target: this plan (docs/designs/whatsapp-setup-review.md), after the CEO review cleared it. Report
file: this file.

### Scope Challenge

**A. Assessment**
- **What already exists:** the CEO review's 0B covers it. Everything reuses existing code, including
  proposals stored whole as JSON (`mailApprovals.ts:164-170`), so `sendErrorKind` survives a
  save with no schema work.
- **Minimum change:** all of the work is approved scope (D1, E1, E3). Nothing can be deferred
  without leaving an approved gap.
- **Complexity:** about 14 changed files [estimated]: 1 new component file (the shared step card) and
  no new classes or services. Most edits are 1 to 20 lines.
- **Search check:** no new architectural pattern, infrastructure or concurrency approach, so no
  research was needed.
- **TODOS:** nothing blocks this plan; the website guide (E5) is already a TODO.
- **Distribution:** no new artifact; this ships in the app build.

**B. Complexity selectors**
- **Why the gate tripped:** 8 or more files. No feature cuts were proposed, since the CEO review
  approved the scope.
- **Structure** (`plan-eng-review-structure`): Original arrangement. Decided under the owner's
  standing rule "No code arrangement questions" (memory, never ask file or module layout; pick the
  recommended one). No smaller arrangement keeps the same features: each file holds one piece that
  already lives there.
- **Scope record:** feature answers: none proposed; structure: Original arrangement (owner standing
  rule); accepted scope: D1, E1, E3 as the CEO review approved; pending remedies: none.

**C. Findings**
1. `[INFORMATIONAL] (confidence: 9/10) src/main/hooks.ts:1038-1056`: the roster line has two
   delivery paths and no single owner.
   - **Code:** `if (r) { ... roster = r.full; ... }` for a team, and the solo block
     `roster = roster ? \`${roster}\n${SOLO_RULES}\` : SOLO_RULES`.
   - **Problem:** OV-5 says the line goes "under its own key" but not where.
   - **Remedy:** one helper `whatsappSetupLine(cfg)` (shared, `SHOW_WHATSAPP` aware). It is
     delivered once per session and again when it changes, through its own
     `deliveredWhatsAppLineByAgent` map, and appended to `roster` after both the team and solo
     branches, for Michael only. This is one path instead of two (red flag 6).
   - **Disposition:** accepted under the owner's standing rule (arrangement and small mechanics).
     Ledger ENG-1.

Scope Challenge result: scope accepted as-is.

REALITY: premise-table pass 10 CEO premises carried, eng premises checked: proposals stored whole (mailApprovals.ts:164), solo path separate (hooks.ts:1051), unverified=1 (Bird access name) src/main/hooks.ts:1051
REALITY: already-done pass no WhatsApp setup work on origin/main; branch log shows only e98d5be7 for these files src/renderer/src/components/WhatsAppSettings.tsx:1
REALITY: surface-check pass app:openExternal (index.ts:7171), whatsapp:setCapability (index.ts:5110), teamRoster (hive.ts:5868), hasWorkerMember (hive.ts:5862) all exist src/main/index.ts:7171
REALITY: binding-decisions pass branch decision log holds only the CEO review's scope; owner rules applied: no arrangement questions, decide small choices, behavior replay gate src/main/hive.ts:440
REALITY: numbers finding about 14 files and effort figures are [estimated]; $0.005 per send [measured: live test] docs/designs/whatsapp-channel-research.md:487
REALITY: deferred-asks pass no linked issue docs/designs/whatsapp-channel.md:83
REALITY: pr-count pass one running branch, lands with the WhatsApp feature in one PR docs/designs/whatsapp-channel.md:3

### 1. Architecture

```
  Michael's context per prompt (hooks.ts)
    teamRoster r? ── yes ──> r.full (+ unheld mailboxes)            ─┐
                └─ no  ──> (solo) SOLO_RULES / SOLO_ENDED            ─┤
    whatsappSetupLine(cfg) changed or new session? ── yes ──> + line ─┴─> roster text to Michael
                                                   └─ no  ──> nothing
```

Design twice (one new shared surface: the step card):

- **Shape 1:** move only `Step({n, title, line, children})`. Each caller builds its own list.
- **Shape 2:** a `SetupSteps({steps:[{title, line, url?}]})` that renders the list and opens pages.
  It hides more, but it would have to own openExternal's failure display, which differs between
  callers: WhatsApp shows the address, the mailbox ignores the result.

The pick is Shape 1. Shape 2's deeper interface would force one failure policy on both callers, or
add an option for it (red flag 1, a shallow option). Decided under the arrangement rule.

| Red flag | Where | Status |
|---|---|---|
| 1. Shallow module | Step | No: one component, four props |
| 2. Information leakage | BirdErrorKind | Fixed by the plan (moves to shared, main re-exports) |
| 5. Split ownership | `config.agentCapabilities` written from Settings picker and Access card | No: both call `setWhatsAppCapability`, the one owner |
| 6. Two ways to do one task | roster line team vs solo | Fixed by ENG-1 |
| 6. Two ways | openExternal result: WhatsApp shows the address, mailbox ignores | Accepted: the mailbox is outside scope; the handler is now uniform |
| 8. Hand-synced list | the step keys (`whatsapp.step1..4*`) vs the component | Covered by a test that reads both |

Findings:
2. `[INFORMATIONAL] (confidence: 8/10) src/main/index.ts:7171-7176`: changing
   `app:openExternal` to catch the rejection touches every caller. They all
   `void window.cth.openExternal(...)` (renderer grep), so none relies on a throw.
   - **Regression to keep:** http(s), mailto and settings schemes still open; other schemes still
     answer `{ok:false, error:'blocked url'}`.
   - **Disposition:** accepted with the regression test under the standing rule (test shape). Ledger
     ENG-2.
3. **Security:** no change from the CEO review. The Bird addresses are constants; the handler stays
   scheme guarded.
4. **Production failure per path:**
   - **Bird moves a page:** the owner lands on a 404. Mitigated by the dashboard fallback and the
     live check each release.
   - **Owner pastes the key to Michael:** covered by replay case 4.

### 2. Code quality

5. `[INFORMATIONAL] (confidence: 7/10) src/renderer/src/components/WhatsAppSettings.tsx:17-95`: the
   component grows from 2 states to 5.
   - **Remedy:** keep it readable with two small function components,
     `WhatsAppSetupSteps` (its own alias-free file, OVE-1) and `WhatsAppHolderPicker` (same file), plus a pure
     `pickableMembers(agents)` in `src/shared/whatsapp.ts` that filters Research, the assistant and
     Michael-unless-alone, so it can be unit tested.
   - **Disposition:** accepted under the standing rule. Ledger ENG-3.
6. Shared code: the only extraction is `Step`, with two callers (AddMailboxDialog.tsx:212 and 247;
   WhatsAppSettings, proposed). Implementation lines removed about 22, added about 24 (new file
   with imports), so net about 0 to +2. The change is for reuse, not savings. No other extraction.
7. No stale ASCII diagrams in the touched files.

### 3. Tests

Framework: `node --test` through `tools/run-tests.cjs`; TS is loaded with `test/load-ts.cjs`.
Renderer components can be rendered with `react-dom/server` (`test/error-boundary.test.cjs:11-16`).

```
CODE PATHS                                              USER FLOWS
[+] src/shared/whatsapp.ts                              [+] First time setup (Settings)
  ├── pickableMembers(agents)                             ├── [GAP] steps 1-4 + cost line when no account
  │   ├── [GAP] workers only (Research, assistant out)    ├── [GAP] steps hidden when connected / Change key / Fix
  │   └── [GAP] Michael only when alone                   ├── [GAP] Open button failure shows the address
  ├── whatsappSetupLine(cfg)                              └── [GAP] picker: off until chosen, grant, heldBy, reason
  │   ├── [GAP] no account -> line                      [+] Send refused for balance (card)
  │   ├── [GAP] connected -> null                         ├── [GAP] wallet -> Add balance button
  │   └── [GAP] SHOW_WHATSAPP off -> null                 └── [GAP] other kind / after take -> no button
  └── BIRD_*_URL constants -> [GAP] https on bird.com   [+] Michael (agent)
[+] src/main/whatsapp.ts saveWhatsAppKey                  ├── [GAP] [→EVAL] replay 5 cases (ship gate)
  ├── [★★ TESTED] prefix, auth, network refusals          └── [GAP] [→EVAL] rule text pinned
  │   (whatsapp-access tests) -> extend with new words
[+] src/main/mailApprovals.ts
  ├── whatsappSendFailed(id, words, kind?) -> [GAP] kind stored / omitted
  └── takeWhatsApp -> [GAP] kind cleared
[+] Add balance wiring (OVE-3)
  ├── [GAP] showsAddBalance(p): wallet only
  └── [GAP] index.ts catch passes the BirdError kind
[+] src/main/hooks.ts roster
  ├── [GAP] team office: line appended once per session, again on change
  ├── [GAP] solo office: line still delivered (OV-5)
  └── [GAP] closing line once after connecting (OVE-6)
[+] src/main/openExternal.ts openExternalGuarded (OVE-2)
  ├── [GAP] opener rejection -> {ok:false}
  └── [GAP] [REGRESSION] allowed schemes open; others 'blocked url'
[+] AddMailboxDialog -> shared Step
  └── [★★ TESTED] mailbox-google-steps, mailbox-app-password-steps (source pins; update the Step import pin)

COVERAGE: 1/25 paths tested  |  GAPS: 24 (2 eval)
```

Proposed tests (each passes the value bar):

| Test (file) | Asserts | Value card |
|---|---|---|
| whatsapp-setup-steps.test.cjs | `pickableMembers` table; `whatsappSetupLine` table; URL constants https on bird.com; en.json `whatsapp.step1..4Title/Line`, `step1..3Open`, `costLine`, `costs` exist, no dashes; `whatsapp.steps` gone; render `WhatsAppSetupSteps` (its own file, `WhatsAppSetupSteps.tsx`, importing only relative and `@shared/` paths so `test/load-ts.cjs:56` can load it) with `renderToStaticMarkup`: 4 items and 3 buttons | protects=the owner sees 4 steps and the right pickable members; fails_when=a step key is dropped or Research becomes pickable; why_new=no WhatsApp UI tests; seam=none; no_claim=Bird's real pages (live check) |
| whatsapp-setup-steps.test.cjs (source pins) | WhatsAppSettings renders the steps only when `!acct`, not while editing; the picker only when connected, not needs attention, no holder; Give it is disabled with nothing chosen or while busy; calls `whatsappSetCapability` and `setPendingRestart` like the Access card | protects=the state rules of the screen; fails_when=steps show to a connected owner or picker skips the restart; why_new=new UI; seam=none; no_claim=the rendered look (design review) |
| whatsapp-access.test.cjs (extend) | the new bad prefix and auth words, the fallback words kept in the plan | protects=refusals name the setting; fails_when=words revert; why_new=new strings; seam=none; no_claim=none beyond protects |
| whatsapp-add-balance.test.cjs | pure `showsAddBalance(p)` in `src/shared/mailProposals.ts` is true only for a WhatsApp card with `sendErrorKind === 'wallet'`; source pins: `index.ts` passes the `BirdError` kind to `whatsappSendFailed` in the catch, `WhatsAppSuggestionCard` renders `askMe.waAddBalance` behind `showsAddBalance(p)` and shows the address when opening fails; en.json has `askMe.waAddBalance` | protects=the owner sees Add balance after a balance refusal; fails_when=the kind is not passed from index.ts or the button is not wired; why_new=OVE-3; seam=none; no_claim=the rendered card (design review) |
| mail-proposals-whatsapp.test.cjs (extend) | `whatsappSendFailed(id, w, 'wallet')` stores `sendErrorKind`; with no kind, it is unset; a later failure replaces it; `takeWhatsApp` clears it | protects=no stale Add balance button; fails_when=the kind is not cleared or replaced; why_new=new field; seam=none; no_claim=Bird's 402 shape (existing classify test) |
| whatsapp-setup-roster.test.cjs | via the hooks harness used by existing roster tests: team office gets the line once per session and again when the account changes; solo office gets it too; connected gets nothing; a session that had the line gets "WhatsApp is connected now." once after connecting | protects=Michael can see WhatsApp is missing; fails_when=the line only rides the team roster; why_new=OV-5; seam=none; no_claim=whether Michael acts on it (replay) |
| app-open-external.test.cjs | through a new `src/main/openExternal.ts` (`openExternalGuarded(url, open)`: the scheme guard plus the catch, the opener injected; `index.ts:7171` calls it with `shell.openExternal`): answers `{ok:false}` when the opener rejects; http(s), mailto and settings schemes still open; others `blocked url` | protects=no unhandled rejection and no scheme widening; fails_when=the catch is lost or the guard loosened; why_new=no handler test; seam=none; no_claim=the OS opening a browser |
| settings-links / copy-document pins (update) | the hive sentence and `[Connect WhatsApp](dbm:settings/connections/whatsapp)` present only with SHOW_WHATSAPP | protects=rule text; fails_when=the sentence or gate is dropped; why_new=new sentence; seam=none; no_claim=agent behavior (replay) |
| Behavior replay [→EVAL] | the 5 cases in the accepted plan | protects=Michael's behavior; fails_when=he gives steps when connected, or repeats a key; why_new=agent rule change; seam=none; no_claim=other engines than the replayed one |

Regression rule:
- **Two existing behaviors are at risk:** the mailbox step cards (the shared Step move) and every
  openExternal caller.
- **Both stay covered:** the existing mailbox step tests are kept (only their import pin changes),
  and `app-open-external.test.cjs` covers the handler.
- **Authority:** decided under the owner's standing rule on test shape (2026-10-27). Ledger ENG-2.

Tests made obsolete: none. The mailbox tests are only re-pinned.

LLM/eval scope: the hive rule change is the agent prompt. Its eval is the behavior replay ship gate
(owner rule 2026-11-07), already in the plan.

### 4. Performance

`whatsappSetupLine` reads config already loaded for the roster: one string per prompt, no I/O. The
picker filters a list of under 50 agents. No issues found.

### Outside voice (eng)

DeepSeek V4 Pro through the owner's `deepseek-review` codex profile, read only, plan review phase,
completed. It raised 6 findings (3 High, 3 Medium). The parent checked each against the code; all 6
were applied as corrections or test shape inside approved scope (ledger OVE-1 to OVE-6):

- **OVE-1 (High):** `test/load-ts.cjs:56` resolves only relative and `@shared/` imports, so a render
  test of `WhatsAppSettings.tsx` (imports `@/hooks`) cannot load. `WhatsAppSetupSteps` moves to its
  own alias-free file.
- **OVE-2 (High):** the `app:openExternal` handler is inline in `index.ts:7171`. It moves to
  `openExternalGuarded(url, open)` in `src/main/openExternal.ts` so the test can inject the opener.
- **OVE-3 (High):** nothing tested the E3 wiring. Added a pure `showsAddBalance(p)` plus source pins.
- **OVE-4 (Medium):** the roster contract named both the layout key and its own record. ENG-1 only.
- **OVE-5 (Medium):** the Add balance button had no failure display. It shows the address like the
  setup buttons.
- **OVE-6 (Medium):** no line closed the setup hint after connecting mid session. One closing line,
  following `SOLO_ENDED` (`hive.ts:6350`).

Cross-model tension: none left open. The native eng sections and DeepSeek agreed on the delivery
shape (ENG-1); DeepSeek alone found the test loading limits and the missing closing line.

### NOT in scope (eng)

- **Mailbox Open button failure display:** the handler is now uniform, but the mailbox dialog still
  ignores `{ok:false}`; changing it is outside the WhatsApp setup scope.
- **A shared `SetupSteps` list component (Shape 2):** it would force one failure policy on two
  callers.
- **A `@/` resolver in `test/load-ts.cjs`:** the alias-free file is the smaller change.
- Everything the CEO review left out stays out (see NOT in scope above).

### What already exists (eng)

- **Reused:** `Step` (moved from AddMailboxDialog, two callers), `whatsapp:setCapability` and the
  pending restart (Access card path), `whatsappSendFailed` and `takeWhatsApp`, proposals stored whole
  as JSON (no schema work), the `SOLO_ENDED` pattern for the closing line, the roster delivery
  records in `hooks.ts`.
- **Rebuilt:** nothing. `openExternalGuarded` is the existing handler body moved, plus a catch.

### Diagrams (eng)

```
  Roster line per Michael session (ENG-1, OVE-6)
    line = whatsappSetupLine(cfg)                 (null when connected or SHOW_WHATSAPP off)
    delivered = deliveredWhatsAppLineByAgent[michael]
      line && line != delivered  ──> append line, record it
      !line && delivered         ──> append "WhatsApp is connected now.", clear record
      otherwise                  ──> nothing

  Add balance (E3, OVE-3, OVE-5)
    Send ─> Bird 402 ─> BirdError{kind:'wallet'} ─> whatsappSendFailed(id, words, 'wallet')
      card: showsAddBalance(p) ─> button ─> openExternalGuarded(BIRD_BILLING_URL)
                                              ok:false ─> address shown
    Send ok / Copy ─> takeWhatsApp ─> sendErrorKind cleared ─> button gone
```

Inline diagram to add in code: the roster state above, as a comment next to
`deliveredWhatsAppLineByAgent` in `src/main/hooks.ts`.

### Failure modes (eng)

| Path | Realistic failure | Test | Handling | Owner sees |
|---|---|---|---|---|
| Roster line | Line repeated every prompt, or never sent to a solo Michael | whatsapp-setup-roster | once per session record | nothing wrong |
| Closing line | Michael keeps telling the owner to connect after connecting | whatsapp-setup-roster | closing line | correct answers |
| openExternalGuarded | Shell rejects (no default browser) | app-open-external | `{ok:false}` | the address to type |
| Add balance | Kind not passed from the index.ts catch | whatsapp-add-balance (pin) | n/a | words only, no button (not silent) |
| Steps render | A step key removed | whatsapp-setup-steps | n/a | caught in CI |
| Picker | Research listed and refused with no reason | whatsapp-setup-steps (`pickableMembers`) | saveFailed words | clear error |

Critical gaps: 0. Every path has a test and none fails silently.

### Worktree parallelization strategy

| Step | Modules touched | Depends on |
|------|----------------|------------|
| Settings steps and picker (CEO T1, T2) | src/renderer/components, src/shared, i18n | — |
| Refusal words and BirdErrorKind (CEO T3) | src/main, src/shared | — |
| openExternal and Add balance (CEO T4, T5) | src/main, src/renderer/components, src/shared, i18n | CEO T3 (BirdErrorKind in shared) |
| Roster line and Michael rule (CEO T6, T7) | src/main (hooks, hive), src/shared | — |
| Live check and replay (CEO T8, T9) | none | all above |

- **Lane A:** CEO T1 → T2 (renderer settings).
- **Lane B:** CEO T3 → T5 → T4 (main WhatsApp and the card).
- **Lane C:** CEO T6 → T7 (hooks and hive).
- **Execution order:** launch A, B and C together; merge all; then T8 and T9.
- **Conflict flags:** `src/shared/whatsapp.ts` (A adds constants and `pickableMembers`, B adds
  `BirdErrorKind`) and `en.json` (all three lanes) need a careful merge. At about 1.5 hours of CC
  work in total, one sequential lane is also reasonable.

## Implementation Tasks (eng review)

Synthesized from this review's findings. Each refines a CEO task above; tick both when shipped.
Ratios: tests ~50x, features ~30x.

- [x] **T1 (P1, human: ~1h / CC: ~5min)**: openExternal: extract `openExternalGuarded` with its test
  - Surfaced by: Architecture finding 2 (ENG-2), OVE-2; refines CEO T4
  - Files: src/main/openExternal.ts, src/main/index.ts, test/app-open-external.test.cjs
  - Verify: `npm test`: rejection answers `{ok:false}`; http(s), mailto, settings open; others blocked
- [x] **T2 (P1, human: ~2h / CC: ~10min)**: Roster line: one delivery record and the closing line
  - Surfaced by: Scope Challenge finding 1 (ENG-1), OVE-4, OVE-6; refines CEO T6
  - Files: src/main/hooks.ts, src/shared/agentAccess.ts, test/whatsapp-setup-roster.test.cjs
  - Verify: team and solo get the line once; closing line once after connecting
- [x] **T3 (P1, human: ~2h / CC: ~10min)**: `WhatsAppSetupSteps` in its own file; pure `pickableMembers`
  - Surfaced by: Code quality finding 5 (ENG-3), OVE-1; refines CEO T1 and T2
  - Files: src/renderer/src/components/WhatsAppSetupSteps.tsx, src/renderer/src/components/WhatsAppSettings.tsx, src/shared/whatsapp.ts, test/whatsapp-setup-steps.test.cjs
  - Verify: render test (4 items, 3 buttons) and the `pickableMembers` table
- [x] **T4 (P1, human: ~1h / CC: ~5min)**: Add balance: `showsAddBalance`, kind wiring pins, address on failure
  - Surfaced by: OVE-3, OVE-5; refines CEO T5
  - Files: src/shared/mailProposals.ts, src/main/index.ts, src/renderer/src/components/WhatsAppSuggestionCard.tsx, test/whatsapp-add-balance.test.cjs
  - Verify: `npm test`
- [x] **T5 (P2, human: ~15min / CC: ~2min)**: Re-pin the mailbox step tests to the shared `Step` import
  - Surfaced by: Tests regression rule (ENG-2); refines CEO T1
  - Files: test/mailbox-google-steps.test.cjs, test/mailbox-app-password-steps.test.cjs
  - Verify: both tests pass unchanged in what they assert

_No new tasks from Performance._

Unresolved decisions that may bite you later: none.

### Completion summary (eng)

- Step 0: Scope Challenge: scope accepted as-is
- Reality rows: 7/7 applicable rows emitted (`PLAN_REALITY`), 1 unverified premise (Bird access name)
- Architecture Review: 1 issue found (openExternal regression contract, ENG-2)
- Code Quality Review: 1 issue found (component growth, ENG-3)
- Test Review: diagram produced, 24 gaps identified (all mapped to proposed tests; 2 are the replay eval)
- Performance Review: 0 issues found
- Scope Challenge finding: 1 (ENG-1); outside voice findings: 6 (OVE-1 to OVE-6), all applied
- NOT in scope: written
- What already exists: written
- TODOS.md updates: 0 items proposed (the website guide is already a TODO)
- Failure modes: 0 critical gaps flagged
- Unresolved decisions: 0 in this review
- Outside voice: codex (deepseek-v4-pro), completed, 6 findings
- Parallelization: 3 lanes, 3 parallel / 1 sequential tail (live check and replay)
- Lake Score: N/A (no coverage scored questions)

## Design review (plan-design-review, 2026-12-06)

Target: this plan, after the CEO and eng reviews. UI scope: Settings, Connections, WhatsApp (four
states) and the WhatsApp suggestion card on Needs you. Design system: `branding/DESIGN.md` v2
(repo `DESIGN.md` points there); tokens from `src/renderer/src/design/tokens.css`.

**Mockup:** HTML/CSS in the app's tokens (owner rule: never the OpenAI designer),
`~/.gstack/projects/agentvivekkumar-dontbemichael/designs/whatsapp-setup-20261206/whatsapp-setup.html`.
Frame A is the steps unfolded, B the folded panel the owner chose (D1-FOLD), C the picker, E needs
attention, D the card after a balance refusal. Updated after the outside voice (OVD rows).

### Step 0

- **Initial rating: 6/10.** The plan says which words and buttons appear, but not where the key
  field sits, what a never-WhatsApp owner sees, what has focus after Connect, or how three
  identical "Open Bird" buttons read to a screen reader. A 10 names every state's layout, focus and
  announcement, and keeps Connections short for owners who never use WhatsApp.
- **Existing leverage:** `Step` (moving to its own file), `panelStyle`, `groupName` and `hint`
  (`fieldText.ts`), `PixelButton` sizes, the badge and `Dot` already in `WhatsAppSettings.tsx`, the
  `cth-input` field, the `Disclosure` pattern of the Mailboxes panel, the Access card's grant path.
- **Focus areas:** all 7 passes (decided under the owner's standing rule; nothing to narrow).

### Pass 1: Information architecture (6 → 9)

- **D1-FOLD (owner answer, 2026-12-06: "B: Connect button (recommended)").** While WhatsApp is not
  connected, the panel is one line: the title, "not connected", the info icon and a secondary
  **Connect WhatsApp** button at the right. The button unfolds the four steps in place
  (`aria-expanded`); pressing it again folds them. The steps start folded. Michael's
  `[Connect WhatsApp](dbm:settings/connections/whatsapp)` link opens Settings on this panel with
  the steps already unfolded and scrolled into view.
- **DR-1 (standing rule).** The key field and Connect sit inside step 4's card, under its line, so
  the list reads 1 to 4 with the action where step 4 says it. The cost line is a `hint` under the
  list, shown only while the steps are unfolded.

```
  Not connected (folded)       WhatsApp  not connected (i)              [Connect WhatsApp]
  Not connected (unfolded)     WhatsApp  not connected (i)              [Connect WhatsApp]
                                (1) Make a Bird account ......... [Sign up at Bird]
                                (2) Link your number ............ [Open Bird]
                                (3) Make an API key ............. [Open API keys]
                                (4) Paste the key here  [bk_us1_… ] [Connect]
                                Reading is free. Sending ... Copy to WhatsApp is free.
  Connected, nobody checks     WhatsApp  [● Connected] (i)        [Change key] [Remove]
                                Number shows after the first message
                                Who checks WhatsApp?  [Choose a member ▾] [Give it]
  Connected, X checks          WhatsApp  [● Connected] (i)        [Change key] [Remove]
                                Number ... · Checked by Dana
  Needs attention              WhatsApp  [● Needs you] (i)        [Fix] [Remove]
                                ! reason        (Fix shows only the key field, no steps)
```

### Pass 2: Interaction states (7 → 9)

| Feature | Loading | Empty | Error | Success | Partial |
|---|---|---|---|---|---|
| Fold | n/a | folded, Connect WhatsApp | n/a | steps unfolded, focus on step 1's button | n/a |
| Key | Connect reads "Checking…", field and button off | Connect off until text | `role=alert` refusal words directly under the step 4 field, cleared when the key changes; Connect stays for a retry (DR-8) | panel switches to connected; `role=status` `whatsapp.connectedNow` "WhatsApp is connected. Your number shows after the first message." | n/a |
| Picker | Give it reads "Giving it…" (`whatsapp.giving`) and is off while busy (DR-11) | Give it off until chosen | `role=alert` reason, or saveFailed | "Checked by Dana" in the hint line | `role=status` "Dana starts checking it after a restart." when a restart is pending |
| Open buttons | n/a | n/a | `role=alert` "Open <address> in your browser", the address selectable in mono | Bird page opens | n/a |
| Add balance | n/a | hidden unless the kind is wallet | same address line, inline on the card | Bird billing opens | n/a |
| Needs attention | Fix: "Checking…" | n/a | refusal under the field | badge back to Connected | number and holder line stay; Fix shows only the key field (frame E) |

- **DR-2 (standing rule):** the address in a failed open is IBM Plex Mono 12 px on `card`,
  selectable as one piece (`user-select: all`), so the owner can copy it.
- **DR-3 (standing rule):** after Give it with a running member, one status line
  `whatsapp.pickedRestart` "{{name}} starts checking it after a restart." under the hint line,
  until the restart.

- **DR-8 (standing rule, from OVD-2):** the key refusal renders inside step 4 (or under the Fix
  field), not at the panel's foot; it clears when the key changes.
- **DR-11 (standing rule, from OVD-9):** Give it reads "Giving it…" while busy.

### Pass 3: Journey (6 → 9)

| Step | Owner does | Owner feels | Plan specifies |
|---|---|---|---|
| 1 | Asks Michael or opens Connections | "Can I even do this?" | Michael's link, or a Connect WhatsApp button that names the action |
| 2 | Unfolds the steps | Sizing the job | Four short steps; the cost line says what it costs |
| 3 | Signs up at Bird | Leaving the app, a bit unsure | Step 1's button opens the signup page |
| 4 | Links the number with the phone | The hard part, on another screen | Step 2's words name the Business app choice and the QR code |
| 5 | Makes the key, comes back | "Was that the right key?" | Step 3 names the menu and the access; step 4 the prefix |
| 6 | Pastes, Connect | Waiting | "Checking…" |
| 7 | Sees Connected | Relief | The badge, the status announcement, focus on the picker |
| 8 | Gives it to a member | Done | "Checked by Dana", the restart line |

- **5 seconds:** one button, no wall of text. **5 minutes:** the steps survive leaving for Bird and
  the phone; the panel stays unfolded while the Settings window is open. **Later:** the panel is
  one line again; a failed Send offers Add balance in Bird in place.
- **DR-4 (standing rule):** the panel keeps its unfolded state while Settings is open, so the owner
  who left for Bird finds step 4 where they left it.

### Pass 4: AI slop risk (8 → 9)

- **Classifier:** Operate (app settings panel and a work card). App UI rules apply.
- **Hard rejections:** none. The step cards are the interaction (each has its own action) and reuse
  the mailbox dialog's `Step`; folded, there is no stack at all.
- **Litmus:** 3 scannable by headings only: YES (step titles); 4 one job per section: YES; 5 cards
  necessary: YES for steps (numbered actions), NO elsewhere and none added.
- **DR-5 (standing rule):** the three Open buttons get their own words instead of three "Open Bird":
  `whatsapp.step1Open` "Sign up at Bird", `step2Open` "Open Bird", `step3Open` "Open API keys".
  Generic labels repeated three times are a known tell and read the same to a screen reader.

- **DR-9 (standing rule, from OVD-4):** after a balance refusal (`showsAddBalance(p)`), Add balance
  in Bird is the card's primary button and Send turns secondary, so the strongest button is the
  next step and not the next failure. The next Send or Copy clears the kind and the usual order
  returns.
- **DR-10 (standing rule, from OVD-7):** step 1's line becomes "Sign up for free." The cost stays in
  one visible place (the cost line) plus the info icon; step 1 no longer repeats it.

### Pass 5: Design system (7 → 9)

- **DR-6 (standing rule):** tokens for each new piece.
  - Connect WhatsApp, Open buttons and Add balance in Bird: `PixelButton` secondary, size sm
    (28 px, §7.7). Connect and Give it: primary sm.
  - Picker: a visible label "Who checks WhatsApp?" (13 px 600 `ink`) over a `cth-input` select
    (1 px `line-input`, `r-sm`, 28 px); no placeholder-as-label. First option "Choose a member".
    Each option is "Name (Role)".
  - Cost line and restart line: `hint` (12 / 17, `ink-3`).
  - Errors in Settings keep the panel's existing "! " line in `ink`; on the card, the existing
    11 px `coral-text` alert line, with Add balance in Bird beside it, left of the card's own
    action row.
- New component: none beyond moving `Step`. The fold uses the Mailboxes `Disclosure` caret pattern
  only for state, not a caret: the visible control is the Connect WhatsApp button.

### Pass 6: Responsive and accessibility (5 → 9)

- **DR-7 (standing rule):**
  - **Focus:** opening the steps moves focus to step 1's button; a successful Connect moves focus to
    the picker select (or to the panel title when someone already checks it), because the form
    that had focus disappears; Fix and Change key focus the key field.
  - **Announcements:** `role=status` `whatsapp.connectedNow` after Connect, before focus moves; refusal and open
    failures are `role=alert`.
  - **Structure:** steps stay an `ol` with the screen reader number in each title (as `Step` does);
    Connect WhatsApp carries `aria-expanded` and `aria-controls` the list.
  - **Width:** the Settings content column is the only viewport (desktop app). Rows wrap with
    `flexWrap` as today. The key field and select use the `cth-input` focus ring (2 px `indigo`),
    checked in the keyboard pass; at the narrowest Settings width the key field keeps `minWidth 200` and
    Connect drops under it. Targets stay 28 px (§12 desktop minimum).

### Pass 7: Unresolved design decisions

| Decision | Resolved by |
|---|---|
| Steps open or folded for owners without WhatsApp | D1-FOLD (owner) |
| Where the key field and the cost line sit | DR-1 |
| What has focus after Connect | DR-7 |
| What the three Open buttons say | DR-5 |
| Where a key refusal shows | DR-8 |
| Which card button leads after a balance refusal | DR-9 |

None left open.

### Outside voice (design)

DeepSeek V4 Pro through the owner's `deepseek-review` codex profile, read only, design phase,
completed, against the plan, the components, `branding/DESIGN.md` and the mockup. The native Claude
design subagent was not run (decided under the owner's standing rule: one outside pass is enough for
a four-state panel). 10 findings; 8 applied, 2 declined:

| ID | Severity | Finding | Disposition |
|---|---|---|---|
| OVD-1 | Critical | The mockup's Add balance button was 24 px | Applied: mockup fixed; DR-6 already says `PixelButton` sm, 28 px |
| OVD-2 | High | Key refusal had no place next to the key | Applied as DR-8 |
| OVD-3 | High | No needs-attention frame | Applied: frame E added; behavior unchanged from the plan |
| OVD-4 | High | Send stayed primary when it cannot work | Applied as DR-9 |
| OVD-5 | High | Connect success silent for screen readers | Applied: `whatsapp.connectedNow` words in DR-7 |
| OVD-6 | High | Mockup showed no focus on input and select | Applied: mockup fixed; DR-7 names the `cth-input` ring |
| OVD-7 | Medium | Cost said three times | Applied as DR-10 |
| OVD-8 | Medium | White step cards inside a soft panel look heavy | Declined: the shared `Step` keeps one look in both places, a Settings variant would be a shallow option, and the fold means the block shows only on demand |
| OVD-9 | Medium | Busy states only in the table | Applied as DR-11; Connect already reads "Checking…" |
| OVD-10 | Low | Do not build the fold (B) | Declined: the owner chose B with this trade-off shown (D1-FOLD) |

Litmus (DeepSeek / native): scannable by headings YES / YES; one job per section YES / YES; cards
necessary YES for steps and the card / YES. Hard rejections: none / none (both call the step list a
near miss on rejection 7, accepted because each step is an action).

### Tests added by the design review

Extends `whatsapp-setup-steps.test.cjs` (the render test loads `WhatsAppSetupSteps.tsx`, OVE-1):

| Asserts | Value card |
|---|---|
| source pins: the steps render only when unfolded and not connected; Connect WhatsApp carries `aria-expanded`; a `focus` prop from `SettingsModal` (group `whatsapp`) unfolds them; Connect sits inside step 4; the cost line renders only unfolded | protects=D1-FOLD and DR-1; fails_when=the steps show folded or the deep link lands folded; why_new=new fold; seam=none; no_claim=the visual layout (mockup, manual check) |
| render: three buttons with three different labels (`step1Open`, `step2Open`, `step3Open` differ); en.json has `whatsapp.open`, `pickedRestart`, `connectedNow`, `pickerLabel`, `giving`, no dashes; source pins: the refusal renders inside step 4; with `showsAddBalance(p)` the card renders Add balance as primary and Send as secondary | protects=DR-5, DR-3; fails_when=labels collapse to one or a key is missing; why_new=new copy; seam=none; no_claim=screen reader output (manual VoiceOver check) |

## Implementation Tasks (design review)

Each refines a CEO task above. Ratio: features ~30x.

- [x] **T1 (P1, human: ~2h / CC: ~10min)**: Fold the steps behind Connect WhatsApp; Michael's link opens them
  - Surfaced by: Pass 1, D1-FOLD; refines CEO T1
  - Files: src/renderer/src/components/WhatsAppSettings.tsx, src/renderer/src/components/SettingsModal.tsx, src/renderer/src/i18n/locales/en.json, test/whatsapp-setup-steps.test.cjs
  - Verify: `npm test`; in the dev office, a fresh office shows one line, the button unfolds the steps, and `dbm:settings/connections/whatsapp` from Michael lands unfolded
- [x] **T2 (P1, human: ~1h / CC: ~5min)**: Key field inside step 4, cost line only unfolded, three distinct Open labels
  - Surfaced by: DR-1, DR-5, DR-8, DR-10; refines CEO T1
  - Files: src/renderer/src/components/WhatsAppSetupSteps.tsx, src/renderer/src/components/WhatsAppSettings.tsx, en.json
  - Verify: render test (3 labels differ)
- [x] **T3 (P1, human: ~2h / CC: ~10min)**: Focus, announcements, picker label and the restart line
  - Surfaced by: DR-3, DR-4, DR-6, DR-7, DR-11; refines CEO T2
  - Files: src/renderer/src/components/WhatsAppSettings.tsx, en.json
  - Verify: keyboard pass in the dev office (Tab through; after Connect focus is on the picker; VoiceOver reads "WhatsApp is connected")
- [x] **T4 (P1, human: ~30min / CC: ~5min)**: Card: Add balance leads after a balance refusal; failed open address in mono
  - Surfaced by: DR-9, DR-2; refines CEO T4 and T5
  - Files: src/renderer/src/components/WhatsAppSettings.tsx, src/renderer/src/components/WhatsAppSuggestionCard.tsx
  - Verify: source pin; manual check with the browser blocked

### NOT in scope (design)

- **A caret Disclosure for the fold:** the visible control is the named Connect WhatsApp button,
  clearer than a caret for an action.
- **Restyling the Settings error lines to coral alerts:** the panel's existing "! " lines stay; a
  restyle belongs to the §17 migration, not this plan.
- **Folding the Mailboxes add flow into the same pattern:** unchanged.

### What already exists (design)

`Step` (mailbox dialog), `panelStyle`, `groupName`, `hint` (`fieldText.ts`), `PixelButton`, the
connected badge and `Dot`, `cth-input`, the Settings group focus (`SettingsModal.tsx:109-126`,
already knows the `whatsapp` group, `settingsPlaces.ts:29`), the Access card's grant and restart
path.

TODOS.md updates: none proposed; every design fix is in the tasks above.

## Design Review Completion Summary

```
  +====================================================================+
  |         DESIGN PLAN REVIEW — COMPLETION SUMMARY                    |
  +====================================================================+
  | System Audit         | branding/DESIGN.md v2; UI scope: Settings   |
  |                      | WhatsApp panel (5 states) and the card      |
  | Step 0               | 6/10; all 7 passes                          |
  | Pass 1  (Info Arch)  | 6/10 → 9/10 after fixes                     |
  | Pass 2  (States)     | 7/10 → 9/10 after fixes                     |
  | Pass 3  (Journey)    | 6/10 → 9/10 after fixes                     |
  | Pass 4  (AI Slop)    | 8/10 → 9/10 after fixes                     |
  | Pass 5  (Design Sys) | 7/10 → 9/10 after fixes                     |
  | Pass 6  (Responsive) | 5/10 → 9/10 after fixes                     |
  | Pass 7  (Decisions)  | 6 resolved, 0 deferred                      |
  +--------------------------------------------------------------------+
  | NOT in scope         | written (3 items)                           |
  | What already exists  | written                                     |
  | TODOS.md updates     | 0 items proposed                            |
  | Approved Mockups     | 1 HTML/CSS page (5 frames), owner rule      |
  | Decisions made       | 12 added to plan (1 owner, 11 standing rule)|
  | Decisions deferred   | 0                                           |
  | Overall design score | 5/10 → 9/10                                 |
  +====================================================================+
```

Each pass stops at 9, not 10: the live Bird pages and a VoiceOver pass in the built app are still
to be seen. Plan is design-complete. Run /design-review after implementation for visual QA.

### Unresolved Decisions

None.

## Approved Mockups

| Screen/Section | Mockup Path | Direction | Notes |
|----------------|-------------|-----------|-------|
| Settings, Connections, WhatsApp; Needs you WhatsApp card | /Users/moblizeit/.gstack/projects/agentvivekkumar-dontbemichael/designs/whatsapp-setup-20261206/whatsapp-setup.html | B folded by default (owner D1-FOLD); A shows it unfolded | HTML/CSS in app tokens (owner rule); dashed outlines mark review proposals |

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 1 | CLEAR | 5 proposals, 2 accepted, 1 deferred |
| Outside Review | codex (deepseek-v4-pro), after CEO, Eng and Design | Independent 2nd opinion | 3 | completed | CEO 9, Eng 6, Design 10 findings; 23 applied, 2 declined with reasons |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 1 | ISSUES OPEN | 26 issues, 0 critical gaps (all mapped to tasks, 0 unresolved) |
| Design Review | `/plan-design-review` | UI/UX gaps | 1 | CLEAR | score: 5/10 → 9/10, 12 decisions |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | — | — |

- **OUTSIDE COVERAGE:** codex via the owner's deepseek-review profile (deepseek-v4-pro), 3 runs, all
  completed. CEO plan review: 9 findings. Eng plan review: 6 findings. Design phase: 10 findings (1
  Critical, 5 High, 3 Medium, 1 Low), 8 applied, 2 declined (OVD-8 shared Step look, OVD-10 the
  owner's fold choice). The native Claude design subagent was not run.
- **CROSS-MODEL:** in the design phase, native and DeepSeek agreed on the IA, labels and focus
  gaps. DeepSeek alone found the refusal placement, Send leading after a balance refusal, and the
  repeated cost line. The two disagreed on the fold: DeepSeek wanted the steps always open, the
  owner chose the fold with that trade-off shown.
- **VERDICT:** CEO + DESIGN CLEARED. Eng ISSUES OPEN is mapped work (26 issues, every one with a task
  or test, 0 unresolved); eng review required by the dashboard rule.

NO UNRESOLVED DECISIONS
