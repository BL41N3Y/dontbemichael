# WhatsApp channel through Bird

Status: built on the running branch, not shipped. Live check passed 2026-12-05 in the dev office with
the owner's Bird number: key saved, member granted, a customer message woke the member, Copy to
WhatsApp closed its card from the phone, and Send was delivered through Bird. Research and the live test are in
[whatsapp-channel-research.md](whatsapp-channel-research.md).

## What it does

Owners talk to customers over email and over WhatsApp. With this, the office
sees the WhatsApp side too:

1. The owner connects their WhatsApp Business app number to their own Bird
   account (coexistence: the app stays on the phone), makes a Bird API key, and
   pastes it in Settings, Connections, WhatsApp. The app tests it with one read
   and keeps it in the secret store (`whatsapp:<id>`).
2. The owner gives WhatsApp to one member on their Access tab ("Can check
   WhatsApp"). Every hire starts with it off.
3. The app polls Bird every 30 seconds. New customer messages wake the holder
   with one hive request from the app (sender `whatsapp`) naming who wrote and
   how many, never what.
4. The holder reads the chat with `md-whatsapp`, asks the teammate who holds
   email for that person's mail when it helps, and either suggests a reply or
   marks the chat handled.
5. A suggestion is a card on Needs you. The owner edits it, then:
   - **Send**: the app sends it through Bird at once. Only within 24 hours of
     the customer's last message (Meta's service window); the card hides Send
     after that.
   - **Copy to WhatsApp**: the reply goes on the clipboard and the chat opens in
     WhatsApp with it typed in. The card leaves Needs you and is marked sent when
     the owner's reply shows up from the phone.
   - **Ask for changes** or **Don't send**, as on email cards.
6. If the owner answers a customer from the phone without the card, the card
   closes and the member is told.

No message text is stored by the app. Bird keeps messages 30 days; the app
reads them there each time, the way IMAP is the source of truth for mail.

## Pieces

| Piece | Where |
|---|---|
| Types, the one access rule, small helpers | `src/shared/whatsapp.ts` |
| Bird client, error kinds, poller, seen record, tool calls, Settings logic | `src/main/whatsapp.ts` |
| Seen record tables (`whatsapp_seen`, `whatsapp_state`, per office) | `src/main/db.ts`, migration 9 |
| MCP server | `resources/md-whatsapp-mcp.cjs` (`list_chats`, `read_chat`, `save_media`, `suggest_reply`, `mark_handled`) |
| Broker route `POST /whatsapp/<tool>` | `src/main/integrationBroker.ts` |
| Hook gate on `mcp__md-whatsapp__*` | `src/main/hooks.ts` |
| Suggestion cards | `MailProposal` with `channel: 'whatsapp'` in `src/shared/mailProposals.ts`, store methods in `src/main/mailApprovals.ts`, card in `WhatsAppSuggestionCard.tsx` |
| Settings and Access | `WhatsAppSettings.tsx`, `WhatsAppAccessCard.tsx`, IPC `whatsapp:*` |
| Wiring and lifecycle | `src/main/index.ts`: started in `bootstrapHiveServices`, stopped on quit, reset and office switch, poked on wake and after a key is saved |

Feature flag: `SHOW_WHATSAPP` in `src/shared/buildFeatures.ts`.

## Decisions

| Decision | Why |
|---|---|
| Bird, owner's own account, polled | The project is not a business, so it can't be a Meta Tech Provider. Polling needs no public URL or project server. |
| Coexistence, same number, no personal filter | Owners use one number for both; a second number kills adoption (owner). |
| No history import | From setup onward is enough (owner). Bird keeps 30 days. |
| One holder per office | No chat is worked twice; matches one member per mailbox. |
| Nudge on arrival, not a schedule | Owner choice. AI runs only when something new arrived. |
| Send and Copy to WhatsApp on every card | Owner choice. Send costs about half a cent through Bird; Copy costs nothing. |
| Suggestions reuse the mail proposals file | Reuse the orchestrator's plumbing (Needs you list, toasts, member messages, memory notes). A WhatsApp card has mailbox `whatsapp`, `to` its contact key, no subject. |
| The app sends, not the member | The window may be closing; a round trip through the member could miss it. |
| No standing approvals for WhatsApp | Not in v1. |
| Members link email and WhatsApp for a person | No contacts store (owner). |
| Display names are dropped when they read like an instruction | Customers set their own names. |
| Memory notes name a chat by its last 4 digits | Memory is committed with the office. |
| No pack Work style line | The nudge and the tool descriptions carry the how; a pack edit would put an update card in every office, including those without WhatsApp. |
| Refusals count with mail on Pulse | No new Pulse category for one more message channel. |

## Behavior changes

| Who | Today | Now | What the owner sees |
|---|---|---|---|
| The member who holds WhatsApp | No WhatsApp | Woken by an app request when a customer writes, outside any schedule; reads chats and suggests replies | Suggestion cards on Needs you within about a minute |
| The app | Never contacts an outside service on its own | Polls Bird every 30 seconds while an account and key exist | Nothing |
| Michael | Told about mail flags and new mailboxes | Also told about WhatsApp lines aimed at an AI, when WhatsApp is connected, and when someone is given it | Nothing new |
| Needs you | Email cards only | WhatsApp cards with Send and Copy to WhatsApp, closed when the reply is seen; a card when nobody holds WhatsApp; a card when Bird refuses the key | New card types |

## Not in v1

History import, personal and business filtering, a contacts store, group chats
(Meta does not sync them), templates and messages outside the window, standing
approvals, other providers, a local archive past Bird's 30 days.
