# WhatsApp Business as a second channel: research

The design that was built from this is in [whatsapp-channel.md](whatsapp-channel.md).

Research date: 2026-12-03. Method: deep-research run (5 search angles, 22 sources read, 103 claims
extracted, 25 checked by 3 adversarial verifiers each; 24 held, 1 refuted). Items marked
**(unverified)** came from fetched sources but were not put through the verification pass.

## The question

Email reaches the office through the owner's own IMAP/SMTP mailbox (`src/main/mail.ts`). There is
no server and no public URL. Owners also talk to the same contacts on WhatsApp, and they want those
conversations in the office too, so each contact's record shows everything. What is the best way
for an open source, local-first desktop app to support that?

## Scope (owner, 2026-12-04)

- **No history import.** The office starts from the moment WhatsApp is set up.
- **Read and suggest.** An agent checks new WhatsApp messages, adds them to the contact's picture,
  and suggests a reply. The owner decides what is sent.
- **Owners use the WhatsApp Business app** on their phone, and the office reads that same number.
- **One number for business and personal** (owner, 2026-12-05). Owners usually turn their personal
  number into a WhatsApp Business app number and use it for customers, family and friends alike. A
  second, office-only number would kill adoption, so it is ruled out. The office works on that one
  number, and **personal chats are not filtered out for now** (owner, 2026-12-05).
- **US businesses only** for now (owner, 2026-12-04): US +1 numbers, with US customers mostly. See
  [What it means for US businesses](#what-it-means-for-us-businesses).

"WhatsApp Business" is two products. The **WhatsApp Business app** is the free phone app owners
chat in. It has **no API**, so no software can read its messages. The **WhatsApp Business
Platform** (Cloud API) is the API, and normally a number on it can't also be used in the phone app.
**Coexistence** is Meta's bridge between the two: a Business app number stays on the phone and is
also connected to the API. So for this scope the office needs coexistence.

**Decision (owner, 2026-12-05): use a provider for coexistence.** The project isn't a business, so
it can't be a Meta Tech Provider, and owners won't use a second number. The first provider is
**Bird** (see [Provider choice](#provider-choice)).

That removes chat export import, coexistence history sync, and (where the owner replies from their
phone) template management.

## Verdict

**Feasible, with moderate effort.** There is one hard limit: **the official WhatsApp API cannot
deliver incoming messages to a desktop app that has no public URL.** Something that is always on has
to sit in between:

1. a Business Solution Provider (BSP) whose message list the app can poll, or
2. a small relay the owner hosts.

Polling a BSP is the best fit for this app. A self-hosted relay is the option for owners who don't
want to pay a provider.

**Update 2026-12-04:** the owner asked to look first at an in-house route with no outside messaging
vendor (only Meta, the owner's computer and the project). See
[In-house route](#in-house-route-no-messaging-vendors). In short: reading and suggesting is
possible through the owner's own Meta app if the desktop can be reached over the internet, but only
on a number that is not in the phone app. Reading the owner's existing WhatsApp number while they
keep using the phone app (coexistence) needs the project to become a Meta Tech Provider and run a
small server of its own.

## What the research established

### 1. Official Cloud API: push only, needs a public HTTPS endpoint (high confidence, 3-0)

- Incoming messages and delivery receipts arrive **only** as webhooks to a public HTTPS server with
  a CA-signed certificate. Self-signed certificates are rejected.
- Meta says production apps "must create your own endpoint", and "there are no APIs for fetching
  historical webhook data". You cannot poll Meta for incoming messages.
- Failed deliveries are retried, less and less often, for **up to 7 days**, then dropped. Retries
  can arrive twice, so the receiver must remove duplicates by message ID. A laptop that sleeps
  through a weekend is covered only if something always on stores the events.

Sources: [create webhook endpoint](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/create-webhook-endpoint),
[webhooks overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview),
[send messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages)

### 2. The 24-hour window and templates (high confidence, 3-0)

- A customer's message (or call) opens a **24-hour customer service window**. Each new message
  restarts it. Inside the window any free-form reply is allowed.
- Outside the window, only **pre-approved templates** (marketing, utility or authentication) can be
  sent. A template does not reopen the window; only a reply from the customer does.
- Effect on the office: agents can't freely follow up on a WhatsApp thread that has gone quiet.
  Follow-ups need approved templates, the way email doesn't.

### 3. Pricing (high confidence, 3-0)

- Since 2025-07-01, Meta charges **per delivered message**, not per conversation.
- **Messages from customers are free.**
- Free-form service replies were free from 2024-11-01. **Since 2026-10-01 they are charged after
  1,000 free per business phone number per month.** Unused free messages don't roll over.
- Templates are charged by category and by the recipient's country.
- 360dialog charges a flat licence per number per month on top of Meta's fees (about EUR 49, 99 or
  500 by tier; 2-1 vote). The claim that 360dialog adds no markup was **refuted (0-3)**. Twilio and
  Bird per-message fees were not checked.

Source: [Meta pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)

### 4. Coexistence: owners can keep using their phone (high confidence, 3-0)

- With **coexistence**, the WhatsApp Business **app** on the owner's phone keeps working on the
  same number while the number is also connected to the Cloud API.
- Messages the owner sends from the phone come to the integration as `smb_message_echoes` webhooks,
  so the office sees both sides of the thread. Sends from the phone app stay free.
- **History sync** imports about **6 months** of one-to-one chats and contacts at onboarding.
  Groups are excluded, and media comes through only for the last 14 days. The sync must happen
  within 24 hours of onboarding and runs only once. The owner can decline it.
- **Only Meta Solution Partners or Tech Providers can onboard a number this way.** It requires
  Embedded Signup and a working webhook endpoint, and the owner needs Business app 2.24.17 or
  later. A self-hosted open source desktop app can't realistically offer this itself, so it comes
  through a provider.

Source: [onboarding WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users)

This matters most for the user's goal. Small business owners live in the WhatsApp Business app.
Without coexistence, moving a number to the API takes it off their phone, and most owners will
refuse that.

### 5. Providers that can be polled: the no-public-URL route (high confidence, 3-0)

- **Twilio**: `GET /Accounts/{Sid}/Messages.json` lists sent and received messages, WhatsApp
  included.
- **Bird**: `GET /v1/whatsapp/messages` with filters for direction and status, and a
  `refresh_cursor` (passed as `ending_before`) that returns only messages newer than the last
  fetch. This is a clean pull loop.
- The provider receives Meta's webhooks on its own servers, so the app only makes outgoing HTTPS
  calls, the same way it uses IMAP today. Meta onboarding (business verification, a phone number)
  still applies.

Sources: [Twilio Message resource](https://www.twilio.com/docs/messaging/api/message-resource),
[Bird list WhatsApp messages](https://bird.com/docs/api/reference/list-whatsapp-messages)

**Not established:** which providers offer **both** coexistence onboarding **and** a message list
the app can poll. Phase 2 below depends on this, so check it first.

### 6. Meta's AI rule (January 2026) (unverified, but consistent across 5 sources)

- Meta added an "AI Providers" section to the WhatsApp Business Solution terms. It bars companies
  whose **product is the AI assistant itself** (ChatGPT, Perplexity, Copilot style) from using the
  Business API. It took effect for new users on 2025-10-15 and for existing users on 2026-01-15.
- Meta told TechCrunch that **businesses using AI to serve their own customers are still allowed**,
  for example support, orders, appointments and notifications. An AI office replying to the owner's
  own customers fits that. Meta keeps discretion over what the rule covers.
- The EU (Article 102), Italy and Brazil opened antitrust probes into the rule.
- Effect: low risk for this app, because the business is the sender and the AI is incidental to its
  service. Don't present the WhatsApp channel as "chat with an AI assistant".

Sources: [TechCrunch](https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform/),
[respond.io](https://respond.io/blog/whatsapp-ai-chatbot-policy),
[Pinsent Masons](https://www.pinsentmasons.com/out-law/news/messaging-eu-antitrust-scrutiny-ai-restrictions)

### 7. What exists in the Claude ecosystem today (high confidence, 3-0)

| Option | What it does | Fit |
|---|---|---|
| **Meta WhatsApp Business Tools MCP** (`https://mcp.facebook.com/whatsapp_business_tools`, official, beta since 2026-09-15, lists Claude Code and Claude Desktop as clients) | Account and number setup, templates, `send_message` (free-form or template), webhook setup, system user tokens | Good **connector** for setup, templates and sending, which matches the project's connector preference. **It has no tool to read or receive incoming messages**, so intake still needs its own path. |
| **Claude Code Channels** (research preview) | Pushes outside events into a running Claude Code session | Official channels are Telegram, Discord and iMessage only, with **no WhatsApp**. Custom channels need `--dangerously-load-development-channels`. It is a CLI feature and isn't documented for the Agent SDK. Not usable as a production intake path. |
| Official Anthropic WhatsApp connector | None found | n/a |

Sources: [Meta MCP](https://developers.facebook.com/documentation/mcp/whatsapp-business-tools-mcp),
[Claude Code Channels](https://code.claude.com/docs/en/channels)

### 8. Matching contacts across email and WhatsApp (unverified; Chatwoot docs and issue)

- Chatwoot links website chat, WhatsApp and email conversations to one contact by email, phone or
  customer ID. It keeps **matching** (two threads look like the same person) separate from
  **validating** (proving it), and it **flags a possible merge for review instead of merging
  automatically**.
- **Phone-only matching is no longer enough.** WhatsApp usernames are rolling out (BSUIDs in
  webhooks from May 2026, test countries in June, worldwide from August). A customer can message
  without sharing their phone number. The webhook then carries a **Business-Scoped User ID (BSUID)**
  and may leave out `wa_id` and `from`. Meta gives no stable link between a phone number and a
  BSUID. Chatwoot stores phone and BSUID as separate identities on one contact (shipped
  2026-09-10). One-time-code templates can't be sent to a contact known only by BSUID.
- Effect: a contact record needs a list of identities (email addresses, E.164 phone numbers,
  BSUIDs), with links that the owner (or Michael) confirms rather than automatic merges.

Sources: [Chatwoot contact identity](https://www.chatwoot.com/hc/user-guide/articles/1782283175-understanding-contact-identity-and-identity-validation-in-chatwoot),
[Chatwoot BSUID](https://www.chatwoot.com/hc/user-guide/articles/1788437540-bsuid),
[chatwoot#13837](https://github.com/chatwoot/chatwoot/issues/13837)

## In-house route (no messaging vendors)

Added 2026-12-04 from a second, lighter search pass. These points were not adversarially verified.
Meta can't be avoided (it runs WhatsApp), but no provider such as Twilio, Bird or 360dialog is
needed.

### A. Owner's own Meta app, straight to the desktop (separate number; ruled out)

*Ruled out 2026-12-05: owners use one number for business and personal, and a second number would
kill adoption. Kept for the record and for its desktop endpoint findings, which route B reuses.*

The owner is their own "direct developer". They create a Meta app with the WhatsApp use case, add a
business phone number, and make a **system user token** (the quick test token expires, so it isn't
usable). Then they enter the token, the phone number ID, the app secret and a verify token in the
office's Settings. **Business verification isn't needed to start.** Unverified businesses can start
up to 250 conversations in a rolling 24 hours, and a new portfolio can register two numbers.
([Get started](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started),
[changelog](https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog))

Meta still has to reach a **public HTTPS address with a CA-signed certificate**, and here that
address is the owner's computer:

| How the desktop is reached | Outside party | Notes |
|---|---|---|
| Router port forward, a DNS name and a Let's Encrypt certificate the app renews | None besides the domain and DNS | The only fully in-house way. Breaks behind carrier-grade NAT, on guest Wi-Fi, or when the laptop moves between networks. Too fiddly for most owners. |
| **Tailscale Funnel** | Tailscale (network tool, free tier) | A fixed `*.ts.net` name with a valid certificate. Works only while the computer is on and connected. ([Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel)) |
| Cloudflare named tunnel | Cloudflare (network tool, free) plus the owner's domain on Cloudflare DNS | A fixed name. The free quick tunnel gets a new address each run, so it isn't usable. |

These are network tools, not messaging vendors: they carry encrypted traffic and don't store
messages.

- **A laptop that sleeps is mostly fine.** Meta retries failed deliveries, less and less often, for
  up to 7 days. Messages arrive when the computer is back, but can be hours late after a long
  sleep. Anything offline for more than 7 days is lost.
- **The exposed endpoint must be narrow:** one path, the GET verify handshake, POST only with a valid
  `X-Hub-Signature-256` (signed with the owner's app secret), a quick 200 reply, duplicates removed
  by message ID, and nothing else reachable.
- **The big limit: no coexistence.** Meta allows coexistence only through a Solution Partner or Tech
  Provider. Its migration guide says a number already in the Business app must be deleted from the
  app first, or onboarded through a provider that supports it. Developer forum threads asking
  about self-onboarding have no accepted answer. So this route fits a **separate business number**
  used only through the office, not the owner's existing WhatsApp.
- **How suggestions go out:** the number isn't in any phone app, so the owner approves a suggested
  reply in the office and the office sends it through the API. This is the same approval flow mail
  has. The 24-hour window applies, and replies are charged after 1,000 a month.
- **Claude can do much of the setup.** Meta's WhatsApp Business Tools MCP server (beta) covers
  number registration, templates, webhook setup and system user tokens, so Michael could walk the
  owner through the Meta console steps as a conversation.

### B. Project becomes a Meta Tech Provider (owner's existing number)

This is the only in-house way to read the owner's **existing** WhatsApp number while they keep
using the phone app (coexistence). History sync is optional at onboarding and isn't needed here.

- The project (a verified business, for example the maintainer's) registers a Meta app as a **Tech
  Provider**: business verification, App Review for advanced access to
  `whatsapp_business_management` and `whatsapp_business_messaging`, then access verification.
  Onboarding is capped at 200 new businesses per rolling 7 days before Meta Business Partner status
  is needed. Each owner adds their own payment method.
  ([Become a Tech Provider](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers))
- **It needs a small server run by the project:**
  - The Embedded Signup page must be on a domain listed in the app's allowed domains. Meta also
    offers a hosted version.
  - The signup code must be exchanged for the owner's token **within 30 seconds, using the app
    secret**. The secret can't go into an open source binary, so the exchange must run on the
    project's server.
  - Template status and account webhooks always go to the app's default URL.

  ([Tech Provider onboarding](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-customers-as-a-tech-provider))
- **Customer messages can still bypass the project.** Meta supports a **callback URL override for
  each WhatsApp account and each phone number**. Meta checks the number's override first, then the
  account's, then the app default. So each owner's message webhooks can go straight to their own
  desktop endpoint (route A's tunnel), and the project's server sees only signup, template and
  account events.
  ([Webhook overrides](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/override))
- **Costs and risks:**
  - The project carries Meta compliance: App Review, the data use and security obligations of a Tech
    Provider, and keeping up with Embedded Signup versions (v2 was retired on 2026-10-15).
  - It may draw more attention under the January 2026 AI Providers rule, because the project, not the
    business, becomes the registered provider of an AI product.
  - It breaks "everything runs on your computer" a little: signup and account events go through the
    project's server, though customer messages don't.
- **How suggestions go out:** the owner can copy a suggestion into the phone app and send it
  themselves. Those sends are free, and the office sees them through echo webhooks, so it knows
  what was actually said. Optionally, the office could send an approved reply through the API
  instead (24-hour window, charged after 1,000 a month).

### What becoming a Tech Provider takes

Read 2026-12-04 from Meta's docs. Not adversarially verified.

**One-time setup**

1. **A legal business behind the project.** A Meta business portfolio plus **business verification**
   (legal name, address, phone, email, website; documents if Meta can't match the business).
   Advanced access requires it. Which entity this is is a decision, since releases are deliberately
   not signed as MoblizeIT.
2. **A Meta app** with the WhatsApp use case and "Tech Provider onboarding", an app icon, a category
   and a **privacy policy URL** (dontbemichael.com could host it).
3. **Build in development mode first.** The app's admins, developers and testers can run the whole
   flow, including coexistence, against their own numbers before review.
4. **App Review** for advanced access to `whatsapp_business_messaging` and
   `whatsapp_business_management`. Two screen recordings: a message sent from the app and received
   in WhatsApp, and the app creating a message template. Since 2023, data handling questions are
   also asked. Meta states no turnaround time.
5. **Access verification is no longer required** to become a Tech Provider (per Meta's changelog),
   but completing business verification, App Review and access verification raises the onboarding
   limit to **200 new businesses per rolling 7 days**. Beyond that needs Meta Business Partner
   status.

**What the project runs**

- **A small server:**
  - the token code exchange (server to server, with the app secret);
  - the app's default webhook, subscribed to `account_update` and, for coexistence, `history`,
    `smb_app_state_sync` and `smb_message_echoes` (template and account events always land here);
  - setting each owner's per-number override so their messages go to their own desktop.
- **The signup page.** Hosted Embedded Signup (a Meta-hosted link, "zero integration onboarding")
  removes the need for a page, but **not** for the backend. It also can't be customized. For
  coexistence the flow must use session logging and the
  `whatsapp_business_app_onboarding` feature type, so check that the hosted version supports it.
- **The current Embedded Signup version** (v4 or later; v2 and v3 were retired on 2026-10-15).

**Per owner**

- The signup popup, using **WhatsApp Business app 2.24.17 or later**, with one number per Business
  app account.
- The owner **adds their own payment method** in WhatsApp Manager. The project never pays Meta for
  owners. Phone app messages stay free.
- Linked devices (WhatsApp Web or Desktop) are unlinked at onboarding and can be linked again.
- **Country limits:** coexistence is not available everywhere, but the US is listed as fully supported
  (third-party tracker; confirm on Meta's docs). Countries outside the US are out of scope for now.

**Ongoing**

- **Annual Data Use Checkup** for any app with advanced access: certify use and data handling, or
  lose access.
- Keep the webhook endpoint working. Handle `PARTNER_REMOVED` when an owner disconnects.
- Follow Platform Terms, the WhatsApp Business Solution terms (including the AI Providers rule) and
  Embedded Signup version changes.

Sources: [Become a Tech Provider](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers),
[Tech Provider onboarding](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-customers-as-a-tech-provider),
[Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users),
[Hosted Embedded Signup](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/hosted-es),
[WhatsApp changelog](https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog),
[Data Use Checkup](https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/data-use-checkup)

### If the project isn't a business

Added 2026-12-05. The project is open source with no legal business behind it, and a Tech
Provider must pass Meta's **business verification**. Options:

1. **The maintainer registers a small business to act as Tech Provider.** For US businesses,
   Meta's verification takes official documents that show the business name: an EIN letter (IRS CP
   575 or 147C), a state business registration or licence, articles of incorporation, or a business
   bank statement. Self-made documents are rejected. Guides mention a **sole proprietor** option, so
   a registered sole proprietorship (a DBA plus a free EIN) may be enough without forming an LLC.
   Meta's own document list in Business Manager's Security Centre needs checking. This keeps route
   B intact. The cost is the registration, plus the Meta obligations above, carried by that
   business.
2. **Each owner becomes their own Tech Provider.** Owners are real businesses, so they can pass
   verification. But **this doesn't look workable**:
   - Meta doesn't document onboarding your own number this way.
   - Developer forum threads (no Meta staff replies) report that Embedded Signup greys out the
     portfolio that owns the app ("This Meta Business Account owns the app").
   - The one reported workaround needs a second business portfolio and re-registering the number.
   - On top of that, every owner would need their own Meta app, verification and review. That is
     far too heavy for a non-technical owner.
3. **No Tech Provider at all.** Then nothing in-house can read the owner's existing Business app
   number. What remains:
   - A separate office-only number (route A). Ruled out, because owners use one number for
     everything.
   - **A provider that supports coexistence**, which the owner signs up with (the provider fallback
     in this report).

   So with one number per owner, the real choice is **option 1 (a maintainer business as Tech
   Provider) or a coexistence provider**.

Sources: [360dialog: Meta business verification](https://docs.360dialog.com/docs/resources/meta-business-verification),
[Wati: documents by country](https://support.wati.io/en/articles/11463208-meta-business-verification-required-documents-by-country),
[forum: self-onboarding with own app](https://developers.facebook.com/community/threads/1866465831217430/),
[forum: own business in same portfolio](https://developers.facebook.com/community/threads/1403894925145722/)

### What it costs an owner (route B)

Checked 2026-12-04. Meta's rules come from its docs. The per-country rates come from vendor
roundups of Meta's 2026-10-01 rate card, so check Meta's own rate card before quoting them.

| Item | Cost to the owner |
|---|---|
| Messages customers send in | **Free** |
| Replies the owner sends from the WhatsApp Business app (coexistence) | **Free**. They also don't open or change Cloud API windows. The office sees them as echoes. |
| Replies the office sends through the API after the owner approves | **First 1,000 a month per number free**, then about **$0.0034** each to US numbers. The rate is set by the customer's country, so an international customer costs more (for example $0.022 UK, $0.055 Germany) |
| Templates (outside the 24-hour window) | Out of scope for now; charged by category and country |
| Payment method with Meta | Required to finish signup, even when the bill is $0 |
| Project or Tech Provider fee | **None** (open source; Meta bills the owner directly, with no markup) |
| Provider fee | **None** (for comparison, 360dialog charges about EUR 49 a month per number) |
| Tunnel to the desktop | **Free** (Tailscale Funnel free tier, Cloudflare Tunnel, or a router port forward) |
| Claude usage | From the owner's existing Claude plan. Each check that finds new messages runs an agent to file them and draft suggestions, so this is the main real cost, and it grows with message volume. |

Examples (Meta's part only):

- Owner replies from the phone: **$0 a month** at any volume.
- The office sends 600 approved replies a month: **$0** (inside the free 1,000).
- The office sends 2,500 approved replies a month to US customers: 1,500 × $0.0034 = **about $5**.

The project carries the cost of its small signup server, not the owners.

Sources: [Meta pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing),
[Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users),
[Twilio notice on October 2026 pricing](https://help.twilio.com/articles/53100462475931),
[ChatDaddy rate roundup](https://chatdaddy.tech/blog/whatsapp-service-message-pricing-2026)

### What it means for US businesses

- **Coexistence works for US numbers.** A third-party tracker lists the US as fully supported. The
  number must already be in the WhatsApp Business app (2.24.17 or later). An early beta checklist
  also asked for an account at least 3 months old with active messaging; Meta hasn't confirmed
  that still applies.
- **Costs are low.** Service replies to US numbers are about $0.0034 each after the free 1,000 a
  month. With owners replying from the phone, Meta's bill is $0.
- **Marketing templates can't reach US numbers.** Since 2025-04-01 Meta hasn't delivered marketing
  templates to US (+1 with a US area code) numbers, and no end date has been announced. Canada is
  not affected. Utility, authentication and service messages still go through. Read and suggest
  doesn't need templates. If follow-ups outside the 24-hour window are added later, they must be
  utility templates (for example an order or appointment update), not marketing ones.
- **Coexistence limits:** the Calling API isn't supported (voice and video stay in the phone app),
  the blue badge (Official Business Account) isn't available, throughput is capped at 20 messages a
  second, and a coexistence number can't be moved to another WhatsApp account later.
- **Meta's AI rule antitrust probes** are in the EU, Italy and Brazil, so they don't affect US
  owners directly. The rule itself applies worldwide.

Sources: [Meta per-user marketing limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/marketing-templates/per-user-limits/),
[Twilio changelog on US marketing messages](https://twilio.com/en-us/changelog/whatsapp-marketing-messages-to-u-s--numbers-no-longer-supported),
[Braze Meta resources](https://braze.com/docs/user_guide/message_building_by_channel/whatsapp/meta_resources),
[Chakra coexistence support](https://chakrahq.com/product/whatsapp/tools/whatsapp-coexistence-support),
[Gupshup coexistence beta](https://partner-docs.gupshup.io/docs/co-existence-closed-beta-phase)

### In-house verdict

| Route | Number | Owner keeps phone app | Who sends a suggested reply | Project runs a server | Setup for owner |
|---|---|---|---|---|---|
| A. Own Meta app + desktop endpoint (ruled out) | New, office only | **No** | The office, after approval | No | Heavy (Meta console, tunnel) |
| B. Project as Tech Provider + per-number override | Owner's existing | Yes | The owner from the phone (or the office) | **Yes** (small) | Light (signup popup, tunnel) |

Both routes need the owner's computer to be reachable from the internet (port forward or tunnel).

**Decision (owner, 2026-12-04, confirmed 2026-12-05): route B.** Owners already use the WhatsApp
Business app, on the same number they use personally, and coexistence is the only official way for
software to read that number. Route A is ruled out.

### Personal chats on the same number

With coexistence, Meta sends every one-to-one message on the number to the integration, including
chats with family and friends. Group chats aren't synced. **Decision (owner, 2026-12-05): no
business or personal filtering for now.** All one-to-one chats on the number come into the office.

## Provider choice

Added 2026-12-05 from vendor docs (Bird, Twilio, a Dualhook comparison page). Not adversarially
verified, and vendor pages can be promotional.

What the provider must do for this app:

- support coexistence, so the owner keeps the phone app;
- let the app fetch new messages without a public URL;
- show the owner's phone replies through the API;
- cost little for an owner who mostly receives;
- let the owner sign up directly.

| Provider | Coexistence | Desktop can fetch without a public URL | Cost to a US owner | Notes |
|---|---|---|---|---|
| **Bird** | **Yes** (QR link from the Business app, phone keeps working) | **Yes**: `GET /v1/whatsapp/messages`, inbound and outbound, `refresh_cursor` passed back as `ending_before` | **Pay as you go, no monthly fee.** Inbound free; phone replies (echoes) free and recorded with an origin marker. Office sends $0.005 each (Bird's fee; tested) for the first 1,000 a month, then about $0.0084 (plus Meta's $0.0034). Sending needs a prepaid balance | Keeps messages 30 days, so the app keeps its own copy. List calls are limited to 150 a minute on pay as you go. API key as a bearer token. |
| Twilio | **No.** Self sign-up says to delete the WhatsApp account from the number | List API exists | Per message | Out: no coexistence |
| 360dialog | Yes | No: webhooks only, no message storage | About $59 a month per number | Would need a tunnel to the desktop |
| Dualhook | Yes | No: webhooks only | $12 a month | Would need a tunnel; marketing page claims only |
| WATI, respond.io | Yes | Have inboxes that store messages; API polling not checked | $59 to $79 a month | Full inbox products, more than needed |

**Bird fits every requirement.** The app polls Bird like it polls IMAP: no public URL, no tunnel,
and no project server. For an owner who replies from the phone, the expected bill is **$0 a
month**.

To check on a test number before building:

1. List messages returns the owner's phone replies, and the field that marks them (vendor page:
   an "origin marker", for example `business_app_echo`).
2. Whether Meta's free 1,000 service messages a month apply to office sends made through Bird.
3. The signup flow for a US business: self-serve, no minimum, and how the owner gets the workspace
   API key.
4. A reported Meta rule (Dualhook page only) that a coexistence number disconnects after about 14
   days without the phone app being used. This is low risk for owners who use the phone daily, but
   worth confirming.

#### Test results (2026-12-05, real coexistence number, US region)

| Check | Result |
|---|---|
| Key and region | Workspace key `bk_us1_…` accepted on `us1.platform.bird.com`. No workspace ID needed. |
| Inbound message | **Pass.** A customer text showed up as `direction: inbound`, `status: received`, with `from.display_name` and E.164 numbers. The poll loop caught it on its next 15-second check. |
| Polling without a public URL | **Pass.** Polling with `refresh_cursor` passed back as `ending_before` returned only new rows, and nothing was printed twice. |
| 1. Phone replies visible | **Pass.** A reply from the WhatsApp Business phone app showed up in the same list as `direction: outbound`, `origin: business_app_echo`, `status: sent`, `from` the business number and `to` the customer. It appeared within about 20 seconds. |
| Shared history | None listed, as expected with "Don't share chats". The list starts at connection time. |
| 2. Meta's free 1,000 through Bird | **Pass.** The first try was refused (`402 E07001 WalletInsufficientBalance`; nothing sent or charged), because sending needs a prepaid Bird balance and reading doesn't. After a top-up, one free-form reply inside the 24-hour window was accepted (`202`) and delivered in about 2 seconds. `cost` was `{"amount":"0.005","passthrough_amount":null}`: **Bird's $0.005 fee only, with no Meta charge**, so Meta's free service messages apply through Bird. Expected cost per office reply under 1,000 a month: **$0.005**. |
| 3. US self-serve signup | Signup worked for a US business. The account came with **no free credit**: reading works on a $0 balance, sending doesn't. |
| 4. Disconnect after inactivity | Not testable quickly. Watch for it over the coming weeks. |

Message fields seen: `id` (`wam_…`), `direction`, `status`, `from`, `to`, `text`, `cost`,
`created_at`, `sent_at`, `delivered_at`, `read_at`, and `origin` on echoes only. The list call has
no `origin` filter, so the app tells echoes apart on its side.

Sources: [Bird coexistence](https://bird.com/whatsapp-api/features/coexistence),
[Bird list WhatsApp messages](https://bird.com/docs/api/reference/list-whatsapp-messages),
[Bird US pricing](https://bird.com/en-us/products/whatsapp/pricing),
[Bird number setup](https://bird.com/docs/guides/whatsapp/phone-number-setup),
[Twilio self sign-up](https://www.twilio.com/docs/whatsapp/self-sign-up),
[Dualhook provider comparison](https://dualhook.com/best-whatsapp-coexistence-providers)

## Recommended design

A **WhatsApp channel adapter** in the main process, built like `mail.ts`:

- **A provider-neutral interface:** list new messages since a cursor, send an approved reply, fetch
  media. **Bird** is the first transport, injected the way the IMAP client is so tests can use a
  fake. Others can be added later without changing the office.
- **A poll loop** on the Bird list endpoint. It keeps the `refresh_cursor` locally, removes
  duplicates by message ID, and keeps its own copy (Bird keeps 30 days). A laptop that sleeps
  catches up when it wakes, as long as it is back within 30 days.
- **The owner's phone replies (echoes)** are recorded as what the business actually said, so
  suggestions and the contact's history stay accurate.
- **An agent reads new messages and drafts a suggested reply** onto the owner's board. The owner
  sends it from the phone. An office send through Bird after approval is optional (24-hour window,
  $0.005 each for the first 1,000 a month, about $0.0084 after that).
- **Agents reach WhatsApp through the broker** (an `md-whatsapp` tool, or `md-mail` extended to
  more channels), with the same sending modes, approvals, untrusted-text marking and injection
  screening that mail has.
- **New messages feed Michael's request loop** the way new mail does, with no parallel store (per
  "reuse the orchestrator architecture").
- **Contacts have a list of identities:** email, E.164 phone and BSUID. New links are suggested and
  confirmed, never merged silently.
- **The Bird API key lives in the secret store,** like mailbox passwords.

### Phases

Read and suggest from setup onward, with no history import (owner, 2026-12-04 and 2026-12-05).

1. **Bird test number.** Confirm the four checks above.
2. **Read and suggest.** The owner pastes a Bird workspace key in Settings. The app runs the Bird
   transport and poll loop, records echoes, matches contacts, and has an agent suggest replies. The
   owner replies from the phone.
3. **Optional office send.** Send an approved reply through Bird inside the 24-hour window.
4. **More providers on demand,** through the same interface (for example a webhook provider plus a
   tunnel, for owners already on one).

### Not pursued

- **The project as Tech Provider (route B):** the project isn't a business. Kept above for the record.
- **A separate number (route A):** owners use one number for everything.
- **Claude Code Channels** as the intake: research preview, no WhatsApp, and not part of the SDK.
- **A shared relay run by the project:** it would put the project in the path of every customer's
  messages, which conflicts with "everything runs on your computer".

## Main risks

- **Onboarding friction:** the owner makes a Bird account, links the number by QR code and copies an
  API key into Settings. This is more than adding a mailbox, so Michael should walk them through it.
- **One provider:** Bird's pricing, limits or coexistence support could change. The provider-neutral
  interface keeps a switch possible.
- **Cost changes:** service replies are now charged (since 2026-10-01). Rates vary by country.
- **Policy:** Meta decides at its discretion what the AI Providers rule covers. Antitrust probes may
  change the rule either way.
- **Identity:** BSUIDs mean some WhatsApp contacts will never match an email by phone number.
- **Prompt injection:** WhatsApp text is outside text, just like email. It must go through the same
  untrusted marking and screening.
- **Moving parts:** the Meta MCP is in beta, Channels is a preview, and these findings date quickly.

## Open questions

1. The four Bird checks in [Provider choice](#provider-choice), on a test number.
2. Is a small business's own AI office definitely outside the AI Providers rule? Bird or Meta could
   apply it to the owner's number.
3. Will the Meta MCP add tools to read incoming messages, or will the Agent SDK get a push mechanism
   like Channels? Either could change the intake later.

Answered: providers with coexistence and a list the app can poll: Bird (2026-12-05).
