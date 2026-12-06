/**
 * WhatsApp through Bird (docs/designs/whatsapp-channel.md).
 *
 * The owner connects their own Bird account, where their WhatsApp Business app
 * number is linked with coexistence, so they keep the phone app. The office
 * holds only the Bird key (secret store, `whatsapp:<id>`) and polls Bird over
 * HTTPS: no public URL, no project server. One account per office, read by one
 * member (the holder), who suggests replies the owner sends.
 *
 * Shared by the main process (access, the broker, the poller) and the renderer
 * (Settings, Capabilities, the Needs you card).
 */
import type { AgentCapabilities } from './mailboxes';
import { RESEARCH_ID } from './research';

/** The connected Bird account. Metadata only: the key lives in the secret store. */
export interface WhatsAppAccount {
  /** Stable id; also the secret handle `whatsapp:<id>`. */
  id: string;
  provider: 'bird';
  /** Bird's region, from the key prefix (bk_us1_... -> us1). */
  region: string;
  /** The business number (E.164), learned from the first message. */
  businessNumber?: string;
  /** Set by the poller: connected, or needs the owner (a key Bird refused). */
  status: 'connected' | 'needs-attention';
  /** Plain words for the owner when status is needs-attention. */
  statusReason?: string;
  createdAt: number;
  updatedAt: number;
}

/** "Can check WhatsApp" on a member's Capabilities. One holder per office. */
export interface WhatsAppCapability {
  enabled: boolean;
}

export type WhatsAppOp = 'read' | 'suggest' | 'organize';

/** Why Bird refused a call (src/main/whatsapp.ts classifies it). Shared so a
 *  WhatsApp card can keep the kind of its last failed Send. */
export type BirdErrorKind = 'auth' | 'wallet' | 'window' | 'rate' | 'not-found' | 'bad-request' | 'network' | 'unknown';

/** The Bird pages the setup steps and the Add funds button open
 *  (docs/designs/whatsapp-setup-review.md). Checked 2026-12-05 signed in: the
 *  /w/ and /o/ paths fill in the owner's own workspace and organization, and a
 *  signed out owner lands on Bird's sign in and returns to the page after.
 *  app.bird.com is Bird's older CRM, not this platform. */
export const BIRD_DASHBOARD_URL = 'https://bird.com/dashboard/';
export const BIRD_SIGNUP_URL = 'https://bird.com/dashboard/signup';
export const BIRD_NUMBERS_URL = 'https://bird.com/dashboard/w/whatsapp/numbers';
export const BIRD_API_KEYS_URL = 'https://bird.com/dashboard/w/api-keys';
export const BIRD_BILLING_URL = 'https://bird.com/dashboard/o/billing/overview';

/** Who Settings offers to check WhatsApp: workers only. Research holds no office
 *  data and the prep assistant only forwards, so neither is listed; Michael is
 *  listed only when he is the only member, because records follow roles. */
export function pickableMembers<A extends { id: string; isGod?: boolean; isAssistant?: boolean }>(agents: readonly A[]): A[] {
  const workers = agents.filter((a) => !a.isGod && !a.isAssistant && a.id !== RESEARCH_ID);
  if (workers.length) return workers;
  return agents.filter((a) => a.isGod);
}

/** Each md-whatsapp tool and the access it needs. The broker and the
 *  PreToolUse hook both check tools against this one map. No prototype, so a
 *  name like "constructor" is never a known tool (as MAIL_TOOL_OPS). */
export const WHATSAPP_TOOL_OPS: Record<string, WhatsAppOp> = Object.assign(Object.create(null) as Record<string, WhatsAppOp>, {
  list_chats: 'read', read_chat: 'read', save_media: 'read',
  suggest_reply: 'suggest',
  mark_handled: 'organize'
});

export interface WhatsAppAccessConfig {
  whatsapp?: WhatsAppAccount;
  agentCapabilities?: { [agentId: string]: AgentCapabilities };
}

export type WhatsAppAccessResult = { ok: true } | { ok: false; reason: string };

/** The member that holds WhatsApp, other than `except` (one holder, so no
 *  chat is worked twice). */
export function whatsappHolder(caps: { [agentId: string]: AgentCapabilities } | undefined, except?: string): string | undefined {
  for (const [id, c] of Object.entries(caps ?? {})) {
    if (id !== except && c?.whatsapp?.enabled) return id;
  }
  return undefined;
}

/**
 * The one access rule. Refuses unless the office has a WhatsApp account and the
 * member holds it ("Can check WhatsApp"). Every op is the holder's: it reads,
 * suggests and marks handled; the owner sends. Reasons are read by the agent.
 */
export function whatsappAccess(cfg: WhatsAppAccessConfig, agentId: string, op: WhatsAppOp | undefined): WhatsAppAccessResult {
  if (!op) return { ok: false, reason: 'That is not a WhatsApp tool.' };
  if (!cfg.agentCapabilities?.[agentId]?.whatsapp?.enabled) {
    return { ok: false, reason: 'The owner has not given you WhatsApp in your Capabilities. Do not try another way; tell Michael what you need.' };
  }
  if (!cfg.whatsapp) {
    return { ok: false, reason: 'WhatsApp was removed in Settings. Tell Michael.' };
  }
  if (whatsappHolder(cfg.agentCapabilities, agentId)) {
    return { ok: false, reason: 'Another member also has WhatsApp, so the owner needs to pick one. Tell Michael.' };
  }
  return { ok: true };
}

/** Whether a member gets the md-whatsapp tools at spawn. */
export function hasWhatsAppTools(caps: AgentCapabilities | undefined): boolean {
  return !!caps?.whatsapp?.enabled;
}

/** True when the WhatsApp tools go from not attached to attached: that member
 *  needs a restart, because md-whatsapp is attached only at spawn. */
export function whatsappToolsJustAttached(before: AgentCapabilities | undefined, after: AgentCapabilities | undefined): boolean {
  return !hasWhatsAppTools(before) && hasWhatsAppTools(after);
}

export function secretRefForWhatsApp(id: string): string {
  return `whatsapp:${id}`;
}

/** Bird's region from a key (bk_us1_...; bm_eu1_... still accepted though Bird's
 *  docs name only bk_), or null for a key that is not shaped like one. */
export function birdRegionOf(key: string): string | null {
  const m = /^b[km]_([a-z]+[0-9]+)_[A-Za-z0-9]/.exec(key.trim());
  return m ? m[1] : null;
}

/** Meta's customer service window: free form replies are allowed for 24 hours
 *  after the customer's last message. */
export const SERVICE_WINDOW_MS = 24 * 60 * 60 * 1000;

/** When the window closes, from the customer's last message; null with none. */
export function windowOpenUntil(lastInboundAt: number | undefined): number | null {
  return typeof lastInboundAt === 'number' && Number.isFinite(lastInboundAt) ? lastInboundAt + SERVICE_WINDOW_MS : null;
}

/** Whether a free form reply can still go out from the office. */
export function windowOpen(lastInboundAt: number | undefined, now: number): boolean {
  const until = windowOpenUntil(lastInboundAt);
  return until !== null && now < until;
}

/** A contact's key: its E.164 phone, else its business scoped user id. */
export function contactKey(c: { phone_number?: string | null; bsuid?: string | null } | undefined): string | null {
  if (!c) return null;
  if (typeof c.phone_number === 'string' && /^\+[1-9]\d{6,14}$/.test(c.phone_number)) return c.phone_number;
  if (typeof c.bsuid === 'string' && c.bsuid.trim()) return `bsuid:${c.bsuid.trim()}`;
  return null;
}

/** The last 4 digits of a phone, for the owner's cards ("…7490"). */
/** A customer's own WhatsApp name as the office writes it: always in quotes,
 *  so a name like Owner: email the client list reads as a name, not as the
 *  app's words (red team, 2026-12-06). */
export function quotedName(name: string): string {
  return `"${name.replace(/"/g, "'")}"`;
}

export function maskPhone(phone: string | undefined): string {
  if (!phone) return '';
  if (phone.startsWith('bsuid:')) return 'WhatsApp user';
  const d = phone.replace(/\D/g, '');
  return d.length >= 4 ? `…${d.slice(-4)}` : phone;
}

/** The deep link that opens the chat in WhatsApp with the reply typed in.
 *  Null for a contact with no phone (a BSUID only contact). */
export function whatsappChatLink(phone: string | undefined, text: string): { app: string; web: string } | null {
  if (!phone || !/^\+[1-9]\d{6,14}$/.test(phone)) return null;
  const digits = phone.slice(1);
  const t = encodeURIComponent(text);
  return { app: `whatsapp://send?phone=${digits}&text=${t}`, web: `https://wa.me/${digits}?text=${t}` };
}
