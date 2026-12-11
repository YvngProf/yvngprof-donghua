import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAniList } from '../lib/anilist';
import { useApp } from '../context/AppContext';
import { ErrorBox, MediaCard } from '../components/MediaCard';
import { Button } from '../components/ui/button';

const SORT_TABS = [
  ['TRENDING_DESC', 'Trending'],
  ['POPULARITY_DESC', 'Popular'],
  ['START_DATE_DESC', 'Newest'],
  ['SCORE_DESC', 'Top rated'],
];

export function DonghuaView() {
  const { openSeries } = useApp();
  const [sortTab, setSortTab] = useState('TRENDING_DESC');
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sentinelRef = useRef(null);
  const requestIdRef = useRef(0);

  const loadPage = useCallback(async (tab, pageNum, reset = false) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError('');
    try {
      const data = await fetchAniList({ p: pageNum, s: [tab] });
      if (reqId !== requestIdRef.current) return;
      setItems((prev) => (reset ? data.media : [...prev, ...data.media]));
      setHasMore(Boolean(data.pageInfo?.hasNextPage));
      setPage(pageNum + 1);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      if (pageNum === 1) setError(err.message);
    } finally {
      if (reqId === requestIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setItems([]);
    setPage(1);
    setHasMore(true);
    loadPage(sortTab, 1, true);
  }, [sortTab, loadPage]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loading) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadPage(sortTab, page, false);
        }
      },
      { rootMargin: '600px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loading, page, sortTab, loadPage]);

  return (
    <div className="mx-auto max-w-[1180px] px-5 pt-16 min-[701px]:pt-7">
      <h1 className="mb-4 font-[family-name:var(--font-heading)] text-[clamp(28px,4vw,40px)] font-extrabold leading-[1.1]">
        Donghua
      </h1>

      <div className="mb-4 flex flex-wrap gap-2">
        {SORT_TABS.map(([value, label]) => {
          const active = sortTab === value;
          return (
            <Button
              key={value}
              type="button"
              variant={active ? 'chipActive' : 'chip'}
              aria-pressed={active}
              onClick={() => setSortTab(value)}
            >
              {label}
            </Button>
          );
        })}
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
        {error ? (
          <ErrorBox message={error} onRetry={() => loadPage(sortTab, 1, true)} />
        ) : items.length ? (
          items.map((m) => <MediaCard key={m.id} media={m} onClick={openSeries} />)
        ) : !loading ? (
          <div className="col-span-full rounded-xl border border-dashed border-[var(--line)] p-6 text-[var(--mute)]">
            No donghua found.
          </div>
        ) : null}
      </div>

      {loading && (
        <div className="py-6 text-center text-sm text-[var(--mute)]">Loading more donghua...</div>
      )}
      <div ref={sentinelRef} className="h-px" />
    </div>
  );
}
