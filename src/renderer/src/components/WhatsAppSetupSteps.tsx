import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BIRD_API_KEYS_URL, BIRD_DASHBOARD_URL, BIRD_SIGNUP_URL } from '@shared/whatsapp';
import { PixelButton } from './PixelButton';
import { Step } from './SetupStep';
import { hint } from './fieldText';

/**
 * The four Bird steps under Connect WhatsApp (docs/designs/whatsapp-setup-review.md,
 * D1 and the design review): three open a Bird page, the fourth holds the key
 * field. Then the one line on what it costs. Imports only relative and @shared
 * paths, so a test can render it.
 */
export function WhatsAppSetupSteps({ id, open, keyField }: { id?: string; open: (url: string) => void; keyField: ReactNode }) {
  const { t } = useTranslation();
  const pages = [BIRD_SIGNUP_URL, BIRD_DASHBOARD_URL, BIRD_API_KEYS_URL];
  return (
    <div id={id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <ol style={{ listStyle: 'none', margin: '2px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {pages.map((url, i) => (
          <Step key={i} n={i + 1} title={t(`whatsapp.step${i + 1}Title`)} line={t(`whatsapp.step${i + 1}Line`)}>
            <PixelButton variant="secondary" size="sm" onClick={() => open(url)}>{t(`whatsapp.step${i + 1}Open`)}</PixelButton>
          </Step>
        ))}
        <Step n={4} title={t('whatsapp.step4Title')} line={t('whatsapp.step4Line')}>{keyField}</Step>
      </ol>
      <div style={hint}>{t('whatsapp.costLine')}</div>
    </div>
  );
}

/** A Bird page the system would not open: the address, to copy into a browser
 *  (Settings and the WhatsApp card). */
export function OpenFailed({ url }: { url: string }) {
  const { t } = useTranslation();
  return (
    <div role="alert" style={{ fontSize: 13, lineHeight: '18px', color: 'var(--cth-ink)' }}>
      {t('whatsapp.openFailed')} <span style={address}>{url}</span>
    </div>
  );
}

const address: CSSProperties = { fontFamily: 'var(--cth-font-mono, monospace)', fontSize: 12, background: 'var(--cth-card)', padding: '1px 4px', borderRadius: 4, userSelect: 'all', overflowWrap: 'anywhere' };
