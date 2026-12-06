import type { ReactNode } from 'react';
import { hint } from './fieldText';

/**
 * One numbered setup step: a circle with the number, a title, one line and the
 * step's own action (an Open button, a field). Shared by Add a mailbox and
 * Settings, WhatsApp (docs/designs/whatsapp-setup-review.md). Render inside an
 * `ol`; the number is spoken with the title.
 */
export function Step({ n, title, line, children }: { n: number; title: string; line: string; children?: ReactNode }) {
  return (
    <li style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', background: 'var(--cth-card)', borderRadius: 'var(--cth-r-lg)' }}>
      <span aria-hidden style={{
        flexShrink: 0, width: 22, height: 22, borderRadius: '50%', display: 'grid', placeItems: 'center',
        background: 'var(--cth-indigo)', color: 'var(--cth-on-indigo)', fontSize: 12, fontWeight: 700
      }}>{n}</span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, lineHeight: '18px' }}><span className="cth-sr-only">{n}. </span>{title}</div>
        <div style={{ ...hint, marginTop: 2, marginBottom: children ? 8 : 0 }}>{line}</div>
        {children}
      </div>
    </li>
  );
}
