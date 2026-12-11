import { useCallback, useEffect, useMemo, useState } from 'react';
import { DAYS } from '../lib/config';
import { fetchAniList, getLatestEpisode, getMediaTitle } from '../lib/anilist';
import { useApp } from '../context/AppContext';
import { ErrorBox } from '../components/MediaCard';
import { Button } from '../components/ui/button';

export function ScheduleView() {
  const { openSeries } = useApp();
  const [selectedDay, setSelectedDay] = useState(() => (new Date().getDay() + 6) % 7);
  const [airing, setAiring] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const timezone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

  const loadSchedule = useCallback(() => {
    setLoading(true);
    setError('');
    fetchAniList({ p: 1, s: ['TRENDING_DESC'], st: 'RELEASING' })
      .then((d) => setAiring(d.media || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const dayList = useMemo(() => {
    return airing
      .filter(
        (m) =>
          m.nextAiringEpisode &&
          (new Date(m.nextAiringEpisode.airingAt * 1000).getDay() + 6) % 7 === selectedDay
      )
      .sort((a, b) => a.nextAiringEpisode.airingAt - b.nextAiringEpisode.airingAt);
  }, [airing, selectedDay]);

  return (
    <div className="mx-auto max-w-[1180px] px-5 pt-16 min-[701px]:pt-7">
      <h1 className="mb-4 font-[family-name:var(--font-heading)] text-[clamp(28px,4vw,40px)] font-extrabold leading-[1.1]">
        Schedule
        <small className="mt-1 block font-[family-name:var(--font-body)] text-sm font-medium text-[var(--mute)]">
          Times in your local time ({timezone})
        </small>
      </h1>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {DAYS.map((day, idx) => {
          const active = idx === selectedDay;
          return (
            <Button
              key={day}
              type="button"
              variant={active ? 'default' : 'outline'}
              aria-pressed={active}
              onClick={() => setSelectedDay(idx)}
            >
              {day}
            </Button>
          );
        })}
      </div>

      <div className="grid gap-2.5">
        {error ? (
          <ErrorBox message={error} onRetry={loadSchedule} />
        ) : loading ? (
          <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-[var(--mute)]">
            Loading schedule...
          </div>
        ) : dayList.length ? (
          dayList.map((m) => {
            const ep = getLatestEpisode(m);
            const dt = new Date(m.nextAiringEpisode.airingAt * 1000);
            const timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => openSeries(m.id)}
                className="flex w-full items-center gap-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-left transition hover:border-[var(--pri)]"
              >
                <div
                  className="h-[62px] w-11 flex-none rounded-lg bg-[var(--line)] bg-cover bg-center"
                  style={{ backgroundImage: `url('${m.coverImage?.large || ''}')` }}
                />
                <div className="min-w-0 flex-1">
                  <b className="block truncate font-bold text-[var(--ink)]">{getMediaTitle(m)}</b>
                  <small className="block text-[var(--mute)]">
                    {ep ? `Latest EP ${ep}` : 'Airing'}
                  </small>
                </div>
                <span className="ml-auto whitespace-nowrap font-extrabold text-[var(--pri)]">
                  EP {m.nextAiringEpisode.episode} · {timeStr}
                </span>
              </button>
            );
          })
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-[var(--mute)]">
            No releases listed for this day. Pick another day above.
          </div>
        )}
      </div>
    </div>
  );
}
