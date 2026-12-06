/**
 * The guard behind `app:openExternal` (src/main/index.ts). Only System Settings
 * panes, http(s) and mailto open, so the renderer can't shell arbitrary
 * schemes. A refusal from the operating system (no default browser, a broken
 * handler) answers `{ok:false}` instead of rejecting, so a button can show the
 * address to type instead (docs/designs/whatsapp-setup-review.md, OV-4). The
 * opener is injected so tests run without Electron.
 */
const ALLOWED = /^(x-apple\.systempreferences:|ms-settings:|https?:\/\/|mailto:)/i;

export async function openExternalGuarded(url: unknown, open: (url: string) => Promise<void>): Promise<{ ok: boolean; error?: string }> {
  if (typeof url !== 'string' || !ALLOWED.test(url)) return { ok: false, error: 'blocked url' };
  try {
    await open(url);
    return { ok: true };
  } catch (e) {
    console.error('[app] open external failed:', e instanceof Error ? e.message : String(e));
    return { ok: false, error: 'open failed' };
  }
}
