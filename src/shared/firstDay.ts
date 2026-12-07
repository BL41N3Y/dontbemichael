/**
 * A new office's first day (docs/designs/first-launch-setup.md): the setup
 * card over the floor, then a three step tour, once per office. Main owns the
 * record (eng review, shape 2): setup writes `started`, the renderer reports
 * each step, and main writes the record before it does anything else, so
 * Michael's note goes out at most once (O5).
 */

/** The steps the renderer reports. `tour-at` only remembers where the tour
 *  is, so a quit mid tour resumes there; it is not logged. */
export const FIRST_DAY_STEPS = ['michael-in', 'team-in', 'handed-out', 'card-end', 'tour-at', 'tour-done', 'tour-skipped'] as const;
export type FirstDayStep = (typeof FIRST_DAY_STEPS)[number];

export interface FirstDayRecord {
  /** Written by setup with onboardingComplete: an office that never had it
   *  (every office before this) never sees the first day. */
  started?: boolean;
  /** When each step first happened (ms since epoch). */
  steps?: Partial<Record<FirstDayStep, number>>;
  /** Set before the request to Michael is sent, so it goes at most once. */
  narrationSent?: boolean;
  /** The tour ended (Done or Skip): the first day is over for good. */
  done?: boolean;
  /** The tour step reached, from 0. */
  tourAt?: number;
}

export interface FirstDayDetail {
  /** Why the card ended: everything done, or the cap. */
  reason?: 'done' | 'cap';
  /** How long since the card first showed, for the telemetry row. */
  ms?: number;
  /** The tour step reached (`tour-at`). */
  tourAt?: number;
}

export const isFirstDayStep = (v: unknown): v is FirstDayStep =>
  typeof v === 'string' && (FIRST_DAY_STEPS as readonly string[]).includes(v);

/** The first day is running: setup started it and the tour has not ended. */
export const inFirstDay = (r: FirstDayRecord | null | undefined): boolean => !!r?.started && !r.done;

/** The setup card is up: the first day is running and the card has not ended. */
export const setupCardOn = (r: FirstDayRecord | null | undefined): boolean => inFirstDay(r) && !r?.steps?.['card-end'];

/** The tour is up: the card ended and the tour has not. */
export const tourOn = (r: FirstDayRecord | null | undefined): boolean => inFirstDay(r) && !!r?.steps?.['card-end'];

/** Only the fields a step may carry, from whatever the renderer sent. */
export function cleanDetail(raw: unknown): FirstDayDetail {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: FirstDayDetail = {};
  if (d.reason === 'done' || d.reason === 'cap') out.reason = d.reason;
  if (typeof d.ms === 'number' && Number.isFinite(d.ms) && d.ms >= 0) out.ms = Math.round(d.ms);
  if (typeof d.tourAt === 'number' && Number.isInteger(d.tourAt) && d.tourAt >= 0 && d.tourAt < 10) out.tourAt = d.tourAt;
  return out;
}

/**
 * What a step does to the record, or null when there is no first day to
 * record it in. `log` is true the first time a step happens (one telemetry
 * row each), `send` when this step must send Michael the request: the card
 * ended and it was never sent.
 */
export function applyFirstDayStep(rec: FirstDayRecord | null | undefined, step: FirstDayStep, detail: FirstDayDetail, now: number): { next: FirstDayRecord; log: boolean; send: boolean } | null {
  if (!rec || !inFirstDay(rec)) return null;
  const steps = { ...(rec.steps ?? {}) };
  const log = step !== 'tour-at' && steps[step] === undefined;
  if (step !== 'tour-at' && steps[step] === undefined) steps[step] = now;
  const send = step === 'card-end' && !rec.narrationSent;
  const next: FirstDayRecord = { ...rec, steps };
  if (send) next.narrationSent = true;
  if (step === 'tour-done' || step === 'tour-skipped') next.done = true;
  if (step === 'tour-at' && detail.tourAt !== undefined) next.tourAt = detail.tourAt;
  return { next, log, send };
}

/** The one request Michael gets when the setup card ends (R2, R8): he writes
 *  the owner a report card on Needs you about the first minute. Agent text:
 *  names no team member by pronoun and uses no dashes (owner rules). */
export function firstMinuteRequest(team: ReadonlyArray<{ name: string; role?: string }>): { subject: string; body: string } {
  const who = team.map((m) => (m.role ? `${m.name} (${m.role})` : m.name)).join(', ');
  return {
    subject: 'Your first minute',
    body: [
      'The office just opened for the first time, and the owner is new to it.',
      'Tell the owner about the first minute as a report card on Needs you titled "Your first minute": a card with status done and you as assignee, holding one humanQA entry with "kind": "report".',
      'Use at most three short lines: name each person and the first task you gave them, and say anything you need from the owner.',
      'Do not mention a question that is not on Needs you yet, and do not repeat the title as the first line.',
      'This is a report, so send no reply in the conversation.',
      who ? `The team: ${who}.` : 'There is no team yet: say so, and what the owner can do first.'
    ].join(' ')
  };
}
