import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/store/store';
import { useStore } from '@/store/store';
import { useHarnessConfig } from '@/hooks/useHarnessConfig';
import { whatsappHolder } from '@shared/whatsapp';
import { MiniButton, Toggle, TriggerCard } from './triggers/ui';
import { hint } from './fieldText';

/**
 * "Can check WhatsApp" on a member's Access tab (docs/designs/whatsapp-channel.md).
 * One member per office checks it; giving it to another asks first, then moves
 * it. Off until the owner turns it on, for every hire.
 */
export function WhatsAppAccessCard({ agent, name }: { agent: Agent; name: string }) {
  const { t } = useTranslation();
  const config = useHarnessConfig();
  const agents = useStore((s) => s.agents);
  const [failed, setFailed] = useState(false);
  const [moving, setMoving] = useState(false);
  if (!config) return null;
  const on = !!config.agentCapabilities?.[agent.id]?.whatsapp?.enabled;
  const holderId = whatsappHolder(config.agentCapabilities, agent.id);
  const holder = holderId ? agents.find((a) => a.id === holderId)?.name ?? holderId : null;
  const connected = !!config.whatsapp;

  const set = async (enabled: boolean, move = false): Promise<void> => {
    setFailed(false);
    try {
      const res = await window.cth.whatsappSetCapability(agent.id, enabled, move);
      if (!res.ok && res.heldBy) { setMoving(true); return; }
      if (!res.ok) { setFailed(true); return; }
      setMoving(false);
      if (res.restartNeeded && agent.ptyId) useStore.getState().setPendingRestart(agent.id, { at: Date.now(), reason: 'whatsapp' });
      if (!enabled && useStore.getState().pendingRestart[agent.id]?.reason === 'whatsapp') useStore.getState().setPendingRestart(agent.id, undefined);
    } catch { setFailed(true); }
  };

  return (
    <div data-whatsapp-group>
      <TriggerCard
        title={t('whatsapp.access')}
        blurb={t('whatsapp.accessBlurb')}
        action={<Toggle on={on} label={t('whatsapp.canCheck', { name })} disabled={!connected && !on} onClick={() => { void set(!on); }} />}
      >
        {!connected && !on && <div style={hint}>{t('whatsapp.accessNone')}</div>}
        {holder && !on && <div style={hint}>{t('whatsapp.heldBy', { holder })}</div>}
        {moving && holder && <MiniButton autoFocus onClick={() => { void set(true, true); }}>{t('whatsapp.moveIt', { name })}</MiniButton>}
        {failed && <div role="alert" style={{ fontSize: 13, color: 'var(--cth-ink-900)' }}>! {t('capabilities.saveFailed')}</div>}
      </TriggerCard>
    </div>
  );
}
