import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/store';
import { useResolvedGodName } from '@/hooks/useResolvedGodName';
import { OpeningCard } from './OpeningCard';
import { PixelButton } from './PixelButton';

/**
 * Michael's terminal ended by itself (owner, 2026-10-30: a first time owner's
 * Michael exited at once on an unknown option, and nothing outside his Work
 * tab said so). The floor says he stopped, with the line his terminal printed,
 * until he starts again. The opening's card, in amber, so it reads as the same
 * office telling you what happened.
 */
export function MichaelStopped({ show }: { show: boolean }) {
  const { t } = useTranslation();
  const godName = useResolvedGodName();
  const stopped = useStore((s) => Object.values(s.stopped).find((m) => m.isMichael));
  // His engine never started at all (missing, signed out, crashed at once):
  // the same card, with the reason main gave (design review, DT5), never
  // "Your office is empty".
  const failed = useStore((s) => s.godStatus === 'failed');
  const startError = useStore((s) => s.godStartError);
  // Start again is under way: the clocking in card takes over.
  const starting = useStore((s) => s.godStatus === 'booting');
  if (!show || (!stopped && !failed) || starting) return null;
  const title = t('office.stopped.title', { name: godName });
  const line = stopped?.line ?? (failed ? startError ?? undefined : undefined);
  return (
    <OpeningCard tone="amber" title={title} say={title}
      line={line
        ? <span dir="ltr" style={{ fontFamily: 'var(--cth-font-mono)', unicodeBidi: 'isolate' }}>{line}</span>
        : t(stopped ? 'office.stopped.noLine' : 'office.stopped.notStarted', { name: godName })}
      actions={<>
        <PixelButton variant="primary" size="sm" onClick={() => useStore.getState().requestMichaelStart()}>{t('office.stopped.startAgain')}</PixelButton>
        {stopped && <PixelButton variant="secondary" size="sm" onClick={() => useStore.getState().openAgentWork(stopped.agentId)}>{t('office.stopped.seeWork')}</PixelButton>}
      </>} />
  );
}
