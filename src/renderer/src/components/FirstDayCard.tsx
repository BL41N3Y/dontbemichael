import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RESEARCH_ID } from '@shared/research';
import { firstTaskCardId } from '@shared/firstTask';
import type { FirstDayDetail, FirstDayRecord, FirstDayStep } from '@shared/firstDay';
import { useStore, ACTION_CLOCKING_IN } from '@/store/store';
import type { HarnessConfig } from '@/store/config';
import { useNeedsYou, refreshNeedsYou } from '@/shell/useNeedsYou';
import { useMissions } from '@/components/triggers/ScheduleList';
import { useResolvedGodName } from '@/hooks/useResolvedGodName';
import { retryTeamStart } from '@/hooks/useHive';
import { ALL_SET_MS, CAP_SHOWN_MS, setupView, teamWillStart, type SetupRow } from '@/shell/firstDay';
import { namesShown } from '@/shell/clockingIn';
import { OpeningCard, type OpeningRow } from './OpeningCard';
import { PixelButton } from './PixelButton';

/** How long the end card takes to fade, inside its shown time. */
const FADE_MS = 300;

/** Record a step with main, which owns the first day record; when main
 *  cannot, the window carries on with its own copy, so the card still ends
 *  and the tour still shows (eng review, failure per path). */
export async function reportFirstDayStep(step: FirstDayStep, detail: FirstDayDetail = {}): Promise<void> {
  const res = await window.cth.firstDayStep(step, detail).catch((e: unknown) => { console.warn(`[first-day] ${step} not recorded:`, e); return { ok: false } as { ok: boolean; record?: FirstDayRecord }; });
  if (res.record) { useStore.getState().setFirstDay(res.record); return; }
  const local = useStore.getState().firstDay;
  if (!local) return;
  const steps = { ...(local.steps ?? {}) };
  if (step !== 'tour-at' && steps[step] === undefined) steps[step] = Date.now();
  useStore.getState().setFirstDay({
    ...local, steps,
    ...(step === 'tour-done' || step === 'tour-skipped' ? { done: true } : {}),
    ...(step === 'tour-at' && detail.tourAt !== undefined ? { tourAt: detail.tourAt } : {})
  });
}

/**
 * A new office's first launch (docs/designs/first-launch-setup.md): the
 * opening card becomes a checklist of what the office is really doing, from
 * Michael clocking in to first tasks handed out, then "All set" for 2 s.
 * Mounted while the card is up; its logic runs on every view, the card shows
 * on the office floor only. Michael stopping steps it aside for his own card.
 */
export function FirstDayCard({ show, config }: { show: boolean; config: HarnessConfig }) {
  const { t } = useTranslation();
  const godName = useResolvedGodName();
  const agents = useStore((s) => s.agents);
  const godStatus = useStore((s) => s.godStatus);
  const openingOver = useStore((s) => s.opening.kind !== 'opening');
  const teamStarting = useStore((s) => s.teamStarting);
  const teamStartDone = useStore((s) => s.teamStartDone);
  const teamStart = useStore((s) => s.teamStart);
  const launchLock = useStore((s) => s.launchLock);
  const stopped = useStore((s) => s.stopped);
  const michaelDown = godStatus === 'failed' || (Object.values(stopped).some((m) => m.isMichael) && godStatus !== 'booting');
  const feed = useNeedsYou();
  const { missions, status: missionsStatus, retry: rereadMissions } = useMissions();
  // Whether this launch starts anyone: then the rows wait for that start.
  const [expectStart] = useState(() => teamWillStart(config));
  const started = useRef(Date.now());
  const [, tick] = useState(0);
  const [end, setEnd] = useState<{ kind: 'all-set' | 'amber' | 'cap'; at: number } | null>(null);
  const teamInAt = useRef<number | null>(null);
  const reported = useRef(new Set<FirstDayStep>());
  const said = useRef<{ done: Set<string>; text: string } | null>(null);

  const starting = teamStarting || (expectStart && !teamStartDone);
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 500);
    return () => window.clearInterval(id);
  }, []);
  // The start is done: read the schedules and the new first task cards now,
  // not at the next poll.
  useEffect(() => {
    if (starting) return;
    rereadMissions();
    refreshNeedsYou();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [starting]);

  const expected = useMemo(() => [
    ...(config.businessTeam ?? []).map((m) => m.agentId),
    ...(config.research?.on ? [RESEARCH_ID] : [])
  ], [config.businessTeam, config.research?.on]);
  const nameOf = (id: string): string => agents.find((a) => a.id === id)?.name ?? id;

  // First task cards: the ones this start made, and any the board already
  // holds for the team (a relaunch before they were handed out).
  const tasks = useMemo(() => {
    const byId = new Map<string, { id: string; name: string; assignee?: string }>();
    const notMade = new Set(teamStart?.firstTaskFailed ?? []);
    for (const m of teamStart?.firstTasks ?? []) byId.set(m.id, { id: m.id, name: m.name });
    for (const id of expected) {
      const card = feed.tasks.find((c) => c.id === firstTaskCardId(id));
      if (!card) continue;
      byId.set(id, { id, name: byId.get(id)?.name ?? nameOf(id), assignee: card.assignee });
    }
    return [...byId.values()].filter((x) => !notMade.has(x.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamStart, expected, feed.tasks, agents]);

  const now = Date.now();
  // Who did not start: the ones the start named, and, once the start chain
  // is over and the opening done, anyone expected who never reached the
  // floor (a start that threw part way names nobody; ship review).
  // Archived members and ones waiting to be restored are not started by
  // design, so they are never named as not started.
  const archived = useStore((s) => s.archivedAgents);
  const restorable = useStore((s) => s.restorableAgents);
  const onFloor = (id: string): boolean => agents.some((a) => a.id === id) || archived.some((a) => a.id === id) || restorable.some((a) => a.id === id);
  const failedIds = new Map((teamStart?.failed ?? []).filter((m) => !onFloor(m.id)).map((m) => [m.id, m.name]));
  if (!starting && openingOver) for (const id of expected) if (!onFloor(id) && !failedIds.has(id)) failedIds.set(id, nameOf(id));
  const failed = [...failedIds.values()];
  const view = setupView({
    godReady: godStatus === 'ready',
    expected,
    floor: agents.filter((a) => !a.isGod && !stopped[a.id]).map((a) => ({ id: a.id, name: a.name, clockingIn: a.action === ACTION_CLOCKING_IN })),
    openingOver,
    // Until the board has been read once, nothing about first tasks is known.
    starting: starting || feed.status !== 'ready',
    failed,
    retrying: !!teamStart?.retrying,
    schedules: !starting && missionsStatus === 'ready' ? missions.filter((m) => m.enabled).length : null,
    schedulesFailed: !!teamStart?.schedulesFailed,
    firstTasks: tasks,
    notMade: teamStart?.firstTaskFailed.length ?? 0,
    teamInAt: teamInAt.current,
    now,
    shownFor: now - started.current
  });
  if (view.teamIn && teamInAt.current === null) teamInAt.current = now;

  const ms = now - started.current;
  const report = (step: FirstDayStep, detail: FirstDayDetail = {}): void => {
    if (reported.current.has(step)) return;
    reported.current.add(step);
    void reportFirstDayStep(step, { ms, ...detail });
  };
  useEffect(() => {
    if (view.rows[0].state === 'done') report('michael-in');
    if (view.teamIn && expected.length > 0) report('team-in');
    if (view.handedOut && view.teamIn && expected.length > 0) report('handed-out');
    if (!end && view.allDone) setEnd({ kind: 'all-set', at: now });
    else if (!end && view.endsAmber) setEnd({ kind: 'amber', at: now });
    else if (!end && view.capped) setEnd({ kind: 'cap', at: now });
    // An amber end is done (nothing more to wait for), shown with its rows.
    if (end && now - end.at >= (end.kind === 'all-set' ? ALL_SET_MS : CAP_SHOWN_MS)) report('card-end', { reason: end.kind === 'cap' ? 'cap' : 'done' });
  });

  const rowText = (r: SetupRow): OpeningRow => {
    const count = r.count ? t('office.firstDay.count', { n: r.count.n, total: r.count.total }) : undefined;
    const joined = (names: string[]): string => names.join(t('office.opening.nameSep'));
    switch (r.key) {
      case 'michael':
        return { key: r.key, state: r.state, text: t(r.state === 'done' ? 'office.firstDay.michaelDone' : 'office.firstDay.michaelNow', { name: godName }) };
      case 'team': {
        if (r.state === 'amber' && r.failed) {
          return {
            key: r.key, state: r.state, text: t('office.firstDay.didNotStart', { names: joined(r.failed) }), sub: t('office.firstDay.carriesOn'),
            action: <PixelButton variant="secondary" size="sm" onClick={() => { void retryTeamStart(); }}>{t('office.firstDay.tryAgain')}</PixelButton>
          };
        }
        const shown = namesShown(r.coming ?? []);
        const sub = shown.names.length
          ? (shown.more ? t('office.opening.stillComingMore', { names: joined(shown.names), count: shown.more }) : t('office.opening.stillComing', { names: joined(shown.names) }))
          : undefined;
        return { key: r.key, state: r.state, text: t(r.state === 'done' ? 'office.firstDay.teamDone' : 'office.firstDay.teamNow'), count, sub };
      }
      case 'schedules':
        return r.schedules !== undefined
          ? { key: r.key, state: r.state, text: t('office.firstDay.schedulesDone', { count: r.schedules }), sub: r.someFailed ? t('office.firstDay.schedulesSome') : undefined }
          : { key: r.key, state: r.state, text: t('office.firstDay.schedulesNow') };
      case 'tasks': {
        const notSet = teamStart?.firstTaskFailed.length ? t('office.firstDay.tasksNotSet', { names: joined(teamStart.firstTaskFailed) }) : undefined;
        if (r.capped) return { key: r.key, state: r.state, text: t('office.firstDay.capped', { name: godName }), sub: notSet };
        if (r.state === 'done' || r.state === 'amber') return { key: r.key, state: r.state, text: t('office.firstDay.tasksDone'), sub: notSet };
        const next = r.handedLast && r.next ? t('office.firstDay.tasksNext', { name: r.handedLast, next: r.next }) : undefined;
        return { key: r.key, state: r.state, text: t('office.firstDay.tasksNow'), count, sub: next && notSet ? <>{next} {notSet}</> : next ?? notSet };
      }
    }
  };
  const rows = view.rows.map(rowText);

  // A screen reader hears the start once, each row as it checks off, and
  // "All set": never each count change (design review, Pass 6).
  if (!said.current) said.current = { done: new Set(), text: t('office.firstDay.title') };
  for (const r of rows) {
    if (r.state === 'done' && !said.current.done.has(r.key)) { said.current.done.add(r.key); said.current.text = r.text; }
  }

  if (!show || michaelDown) return null;
  if (end?.kind === 'all-set') {
    const title = t('office.firstDay.allSet');
    return <OpeningCard tone="green" check title={title} line={t('office.firstDay.open')} say={title} fadeAfterMs={ALL_SET_MS - FADE_MS} />;
  }
  return (
    <OpeningCard tone={end ? 'amber' : 'indigo'}
      title={t('office.firstDay.title')}
      rows={rows}
      line={launchLock && !end ? t('office.opening.floorWaits') : undefined}
      fadeAfterMs={end ? CAP_SHOWN_MS - FADE_MS : undefined}
      say={said.current.text} />
  );
}
