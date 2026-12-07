/**
 * Main's side of a new office's first day (docs/designs/first-launch-setup.md,
 * eng review shape 2): one call records a step. The record is written first;
 * only then is the telemetry row kept and, when the card ended, Michael's
 * request sent. A write that fails sends nothing: at most once wins over at
 * least once (O5).
 */
import { applyFirstDayStep, type FirstDayDetail, type FirstDayRecord, type FirstDayStep } from '../shared/firstDay';

export interface FirstDayDeps {
  read: () => FirstDayRecord | null | undefined;
  /** Throws when the office settings cannot be written. */
  write: (next: FirstDayRecord) => void;
  /** One telemetry row ('first-day'). */
  log: (step: FirstDayStep, detail: FirstDayDetail) => void;
  /** Sends Michael the first minute request; throws when it cannot. */
  send: () => void;
  now: () => number;
}

export function recordFirstDayStep(deps: FirstDayDeps, step: FirstDayStep, detail: FirstDayDetail): { ok: boolean; record?: FirstDayRecord } {
  const change = applyFirstDayStep(deps.read(), step, detail, deps.now());
  if (!change) return { ok: false };
  try {
    deps.write(change.next);
  } catch (e) {
    console.warn(`[first-day] could not save step ${step}, nothing sent:`, e);
    return { ok: false };
  }
  if (change.log) {
    try { deps.log(step, detail); } catch (e) { console.warn('[first-day] telemetry row', e); }
  }
  if (change.send) {
    try { deps.send(); } catch (e) { console.warn('[first-day] the request to Michael was not sent:', e); }
  }
  return { ok: true, record: change.next };
}
