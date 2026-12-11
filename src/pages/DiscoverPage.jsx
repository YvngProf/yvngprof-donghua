import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { GENRES, TAGS } from '../lib/config';
import { fetchAniList, getMediaTitle } from '../lib/anilist';
import { useApp } from '../context/AppContext';
import { ErrorBox, MediaCard } from '../components/MediaCard';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const ALL = '__all__';

export function DiscoverView({ searchQuery, onClearSearch }) {
  const { cmsMedia, openSeries } = useApp();

  const [genre, setGenre] = useState('');
  const [year, setYear] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('POPULARITY_DESC');
  const [minScore, setMinScore] = useState('');
  const [availability, setAvailability] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sentinelRef = useRef(null);
  const requestIdRef = useRef(0);

  const years = useMemo(() => {
    const arr = [];
    for (let y = new Date().getFullYear() + 1; y >= 2005; y -= 1) {
      arr.push(y);
    }
    return arr;
  }, []);

  const siteMatches = useMemo(() => {
    if (availability !== 'site') return [];
    const q = searchQuery.toLowerCase();
    return cmsMedia.filter(
      (m) =>
        m.episodes &&
        (!q || getMediaTitle(m).toLowerCase().includes(q)) &&
        (!genre || (m.genres || []).includes(genre))
    );
  }, [availability, cmsMedia, genre, searchQuery]);

  const loadPage = useCallback(
    async (pageNum, reset = false) => {
      if (availability === 'site') return;
      const reqId = ++requestIdRef.current;
      setLoading(true);
      setError('');

      const vars = {
        p: pageNum,
        s: [searchQuery ? 'SEARCH_MATCH' : sort],
      };
      if (searchQuery) vars.q = searchQuery;
      if (genre) vars.g = genre;
      if (year) vars.y = Number(year);
      if (status) vars.st = status;
      if (minScore) vars.sc = Number(minScore);
      if (selectedTags.length) vars.t = selectedTags;

      try {
        const data = await fetchAniList(vars);
        if (reqId !== requestIdRef.current) return;
        if (pageNum === 1) setTotal(data.pageInfo?.total ?? 0);
        setItems((prev) => (reset ? data.media : [...prev, ...data.media]));
        setHasMore(Boolean(data.pageInfo?.hasNextPage));
        setPage(pageNum + 1);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        if (pageNum === 1) setError(err.message);
      } finally {
        if (reqId === requestIdRef.current) setLoading(false);
      }
    },
    [availability, genre, minScore, searchQuery, selectedTags, sort, status, year]
  );

  useEffect(() => {
    if (availability === 'site') {
      setLoading(false);
      setError('');
      return;
    }
    setItems([]);
    setPage(1);
    setHasMore(true);
    loadPage(1, true);
  }, [availability, genre, year, status, sort, minScore, selectedTags, searchQuery, loadPage]);

  useEffect(() => {
    if (availability === 'site') return;
    const el = sentinelRef.current;
    if (!el || !hasMore || loading) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadPage(page, false);
        }
      },
      { rootMargin: '600px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [availability, hasMore, loading, page, loadPage]);

  const toggleTag = (tag) => {
    if (tag.startsWith('genre:')) {
      const g = tag.slice(6);
      setGenre((prev) => (prev === g ? '' : g));
    } else {
      setSelectedTags((prev) =>
        prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
      );
    }
  };

  const handleClear = () => {
    setGenre('');
    setYear('');
    setStatus('');
    setSort('POPULARITY_DESC');
    setMinScore('');
    setAvailability('');
    setSelectedTags([]);
    onClearSearch();
  };

  const displayList = availability === 'site' ? siteMatches : items;
  const countText =
    availability === 'site'
      ? `${siteMatches.length} available to watch here`
      : total !== null
        ? `${total} donghua found`
        : '';

  return (
    <div className="mx-auto max-w-[1180px] px-5 pt-16 min-[701px]:pt-7">
      <h1 className="mb-4 font-[family-name:var(--font-heading)] text-[clamp(28px,4vw,40px)] font-extrabold leading-[1.1]">
        Discover
      </h1>

      <div className="mb-3.5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
        <Select value={genre || ALL} onValueChange={(v) => setGenre(v === ALL ? '' : v)}>
          <SelectTrigger aria-label="Genre">
            <SelectValue placeholder="All genres" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All genres</SelectItem>
            {GENRES.map((g) => (
              <SelectItem key={g} value={g}>
                {g}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={year || ALL} onValueChange={(v) => setYear(v === ALL ? '' : v)}>
          <SelectTrigger aria-label="Release year">
            <SelectValue placeholder="Any year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any year</SelectItem>
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status || ALL} onValueChange={(v) => setStatus(v === ALL ? '' : v)}>
          <SelectTrigger aria-label="Status">
            <SelectValue placeholder="Any status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any status</SelectItem>
            <SelectItem value="RELEASING">Ongoing</SelectItem>
            <SelectItem value="FINISHED">Completed</SelectItem>
            <SelectItem value="NOT_YET_RELEASED">Upcoming</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger aria-label="Sort by">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="POPULARITY_DESC">Popularity</SelectItem>
            <SelectItem value="TRENDING_DESC">Trending</SelectItem>
            <SelectItem value="SCORE_DESC">Rating</SelectItem>
            <SelectItem value="START_DATE_DESC">Newest</SelectItem>
          </SelectContent>
        </Select>

        <Select value={minScore || ALL} onValueChange={(v) => setMinScore(v === ALL ? '' : v)}>
          <SelectTrigger aria-label="Minimum rating">
            <SelectValue placeholder="Any rating" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any rating</SelectItem>
            <SelectItem value="60">Above 6.0</SelectItem>
            <SelectItem value="70">Above 7.0</SelectItem>
            <SelectItem value="80">Above 8.0</SelectItem>
          </SelectContent>
        </Select>

        <Select value={availability || ALL} onValueChange={(v) => setAvailability(v === ALL ? '' : v)}>
          <SelectTrigger aria-label="Episode availability">
            <SelectValue placeholder="All titles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All titles</SelectItem>
            <SelectItem value="site">Watchable on this site</SelectItem>
          </SelectContent>
        </Select>

        <Button type="button" variant="outline" onClick={handleClear}>
          <X className="h-4 w-4" />
          <span>Clear</span>
        </Button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {TAGS.map((tag) => {
          const isGenre = tag.startsWith('genre:');
          const label = isGenre ? tag.slice(6) : tag;
          const active = isGenre ? genre === label : selectedTags.includes(tag);
          return (
            <Button
              key={tag}
              type="button"
              variant={active ? 'chipActive' : 'chip'}
              aria-pressed={active}
              onClick={() => toggleTag(tag)}
            >
              {label}
            </Button>
          );
        })}
      </div>

      <div className="mb-3 min-h-[20px] text-sm text-[var(--mute)]" role="status">
        {countText}
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
        {error ? (
          <ErrorBox message={error} onRetry={() => loadPage(1, true)} />
        ) : displayList.length ? (
          displayList.map((m) => (
            <MediaCard
              key={m.id}
              media={m}
              showBadge={availability === 'site'}
              onClick={openSeries}
            />
          ))
        ) : !loading ? (
          <div className="col-span-full rounded-xl border border-dashed border-[var(--line)] p-6 text-[var(--mute)]">
            {availability === 'site'
              ? 'No episodes are published on this site yet.'
              : 'No donghua match these filters. Try removing one.'}
          </div>
        ) : null}
      </div>

      {loading && (
        <div className="py-6 text-center text-sm text-[var(--mute)]">Loading...</div>
      )}
      <div ref={sentinelRef} className="h-px" />
    </div>
  );
}
