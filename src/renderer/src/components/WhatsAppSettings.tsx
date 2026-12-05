import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { PixelButton } from './PixelButton';
import { MiniButton } from './triggers/ui';
import { InfoTip } from './InfoTip';
import { useHarnessConfig } from '@/hooks/useHarnessConfig';
import { useStore } from '@/store/store';
import { whatsappHolder } from '@shared/whatsapp';
import { groupName, hint, panelStyle } from './fieldText';

/**
 * Settings > Connections > WhatsApp (docs/designs/whatsapp-channel.md): the
 * owner's Bird key, tested before it is saved and never shown again. One line:
 * the number, who checks it, the status, then Change key or Remove. The setup
 * steps sit behind the info icon.
 */
export function WhatsAppSettings() {
  const { t } = useTranslation();
  const config = useHarnessConfig();
  const agents = useStore((s) => s.agents);
  const [key, setKey] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  if (!config) return null;
  const acct = config.whatsapp;
  const holderId = whatsappHolder(config.agentCapabilities);
  const holder = holderId ? agents.find((a) => a.id === holderId)?.name ?? holderId : null;
  const needsYou = acct?.status === 'needs-attention';
  const showForm = !acct || editing;

  const save = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const res = await window.cth.whatsappSave(key);
      if (res.ok) { setKey(''); setEditing(false); } else setError(res.reason);
    } catch {
      setError(t('capabilities.saveFailed'));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (): Promise<void> => {
    setConfirming(false);
    try { if (!(await window.cth.whatsappRemove()).ok) setError(t('capabilities.saveFailed')); } catch { setError(t('capabilities.saveFailed')); }
  };

  return (
    <div style={{ ...panelStyle, gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={groupName}>{t('whatsapp.title')}</span>
        {acct
          ? <span style={{ ...badge, ...(needsYou ? needsBadge : okBadge) }}><Dot color={needsYou ? 'var(--cth-coral)' : 'var(--cth-mint)'} />{needsYou ? t('mailboxes.statusNeeds') : t('mailboxes.statusConnected')}</span>
          : <span style={hint}>{t('whatsapp.notConnected')}</span>}
        <InfoTip label={t('whatsapp.title')} text={`${t('whatsapp.intro')} ${t('whatsapp.steps')}`} />
        <span style={{ flex: 1 }} />
        {acct && !editing && (
          <>
            <PixelButton variant={needsYou ? 'secondary' : 'ghost'} size="sm" onClick={() => setEditing(true)}>{needsYou ? t('mailboxes.fix') : t('whatsapp.changeKey')}</PixelButton>
            {!confirming && <PixelButton variant="ghost" size="sm" onClick={() => setConfirming(true)}>{t('mailboxes.remove')}</PixelButton>}
          </>
        )}
      </div>
      {acct && (
        <div style={hint}>
          {acct.businessNumber ? t('whatsapp.number', { number: `⁨${acct.businessNumber}⁩` }) : t('whatsapp.numberSoon')}
          {' · '}
          {holder ? t('whatsapp.checkedBy', { name: holder }) : t('whatsapp.checkedByNobody')}
        </div>
      )}
      {needsYou && acct?.statusReason && <div style={{ fontSize: 13, lineHeight: '18px', color: 'var(--cth-ink-900)' }}>! {acct.statusReason}</div>}
      {confirming && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13 }}>{t('whatsapp.removeSure')}{holder ? ` ${t('whatsapp.removeAffects', { name: holder })}` : ''}</span>
          <MiniButton tone="destructive" autoFocus onClick={() => { void remove(); }}>{t('mailboxes.removeIt')}</MiniButton>
          <MiniButton onClick={() => setConfirming(false)}>{t('mailboxes.keep')}</MiniButton>
        </div>
      )}
      {showForm && (
        <form onSubmit={(e) => { e.preventDefault(); if (key.trim() && !busy) void save(); }} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <input
            className="cth-input" type="password" autoComplete="off" spellCheck={false}
            value={key} onChange={(e) => setKey(e.target.value)} disabled={busy}
            placeholder="bk_us1_…" aria-label={t('whatsapp.keyLabel')} style={field}
          />
          <PixelButton type="submit" variant="primary" size="sm" disabled={busy || !key.trim()}>{busy ? t('whatsapp.testing') : t('whatsapp.connect')}</PixelButton>
          {acct && <PixelButton variant="ghost" size="sm" disabled={busy} onClick={() => { setEditing(false); setKey(''); setError(null); }}>{t('whatsapp.cancel')}</PixelButton>}
        </form>
      )}
      {error && <div role="alert" style={{ fontSize: 13, lineHeight: '18px', color: 'var(--cth-ink-900)' }}>! {error}</div>}
    </div>
  );
}

function Dot({ color }: { color: string }) {
  return <span aria-hidden="true" style={{ width: 8, height: 8, background: color, display: 'inline-block' }} />;
}

const field: CSSProperties = { flex: 1, minWidth: 220, padding: '6px 8px', fontFamily: 'var(--cth-font-mono, monospace)', fontSize: 13 };
const badge: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, lineHeight: '20px', padding: '0 6px', flexShrink: 0 };
const okBadge: CSSProperties = { background: 'var(--cth-mint-light)', color: 'var(--cth-ink-900)' };
const needsBadge: CSSProperties = { background: 'var(--cth-coral-light)', color: 'var(--cth-ink-900)' };
