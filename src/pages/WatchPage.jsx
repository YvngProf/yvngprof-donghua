import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, BookmarkCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { getEmbedInfo } from '../lib/anilist';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

function VideoPlayer({ url }) {
  const info = useMemo(() => getEmbedInfo(url), [url]);
  if (!info) return null;

  if (info.type === 'video') {
    return (
      <video
        key={info.src}
        controls
        autoPlay
        playsInline
        src={info.src}
        className="block h-full w-full"
      />
    );
  }

  return (
    <iframe
      key={info.src}
      src={info.src}
      allow={info.allow}
      allowFullScreen
      referrerPolicy={info.referrerPolicy}
      title="Episode player"
      className="block h-full w-full border-0"
    />
  );
}

export function WatchView({ onBack, onSelectEpisode }) {
  const { seriesId: rawSeriesId, episodeNumber: rawEpisodeNumber } = useParams();
  const seriesId = Number(rawSeriesId);
  const episodeNumber = Number(rawEpisodeNumber);
  const { cms, resolveMedia, hasInWatchlist, toggleWatchlist, saveHistory } = useApp();

  const series = useMemo(
    () => cms.series.find((x) => String(x.id) === String(seriesId)),
    [cms.series, seriesId]
  );

  const episodes = useMemo(
    () =>
      cms.eps
        .filter((x) => String(x.series_id) === String(seriesId))
        .sort((a, b) => a.number - b.number),
    [cms.eps, seriesId]
  );

  const currentIdx = useMemo(
    () => episodes.findIndex((x) => Number(x.number) === Number(episodeNumber)),
    [episodes, episodeNumber]
  );
  const currentEpisode = currentIdx >= 0 ? episodes[currentIdx] : null;
  const prevEp = currentIdx > 0 ? episodes[currentIdx - 1] : null;
  const nextEp = currentIdx >= 0 && currentIdx < episodes.length - 1 ? episodes[currentIdx + 1] : null;

  const sources = useMemo(() => {
    if (!currentEpisode) return [];
    return cms.sources.filter(
      (x) =>
        String(x.episode_id) === String(currentEpisode.id) &&
        x.status === 'available' &&
        /^https:\/\//.test(x.embed_url || '')
    );
  }, [cms.sources, currentEpisode]);

  const defaultSource = useMemo(
    () => sources.find((x) => x.is_default) || sources[0] || null,
    [sources]
  );

  const [selectedSourceId, setSelectedSourceId] = useState('');

  useEffect(() => {
    setSelectedSourceId(defaultSource ? String(defaultSource.id) : '');
  }, [defaultSource]);

  useEffect(() => {
    if (series && currentEpisode) {
      saveHistory(series, episodeNumber);
    }
    window.scrollTo(0, 0);
  }, [series, currentEpisode, episodeNumber, saveHistory]);

  const activeSource = useMemo(
    () => sources.find((x) => String(x.id) === String(selectedSourceId)) || defaultSource,
    [sources, selectedSourceId, defaultSource]
  );

  const activeUrl = activeSource ? activeSource.embed_url : currentEpisode?.video_url;
  const inWatchlist = hasInWatchlist(seriesId);

  if (!series || !currentEpisode) {
    return (
      <div className="fixed inset-0 z-30 overflow-auto bg-[var(--bg)]">
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-[var(--line)] bg-[var(--bg)] px-4 pb-2.5 pt-[calc(10px+env(safe-area-inset-top,0px))]">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--pri)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
        </div>
        <div className="mx-auto max-w-[1100px] px-4 py-6">
          <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-[var(--mute)]">
            {cms.series.length ? 'This episode is not available.' : 'Loading episode...'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-30 overflow-auto bg-[var(--bg)]">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-[var(--line)] bg-[var(--bg)] px-4 pb-2.5 pt-[calc(10px+env(safe-area-inset-top,0px))]">
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </Button>
        <b className="truncate font-bold text-[var(--ink)]">{series.title}</b>
      </div>

      <div className="mx-auto aspect-video w-full max-w-[1100px] bg-black">
        <VideoPlayer url={activeUrl} />
      </div>

      <div className="mx-auto max-w-[1100px] px-4 pb-10 pt-4">
        {sources.length > 1 ? (
          <div className="my-3">
            <label htmlFor="sourceSelect" className="mb-1.5 block text-sm font-bold text-[var(--ink)]">
              Choose player source
            </label>
            <Select value={selectedSourceId} onValueChange={setSelectedSourceId}>
              <SelectTrigger id="sourceSelect">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sources.map((src) => (
                  <SelectItem key={src.id} value={String(src.id)}>
                    {src.provider}
                    {src.quality ? ` · ${src.quality}` : ''}
                    {src.is_default ? ' · Default' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : sources.length === 1 ? (
          <p className="mb-2 text-sm text-[var(--mute)]">Player source: {sources[0].provider}</p>
        ) : null}

        <h3 className="mb-2 font-[family-name:var(--font-heading)] text-[22px] font-extrabold leading-tight text-[var(--ink)]">
          {series.title} · EP {currentEpisode.number}
          {currentEpisode.title ? ` · ${currentEpisode.title}` : ''}
        </h3>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{currentEpisode.quality || 'HD'}</Badge>
          {(series.genres || []).slice(0, 3).map((g) => (
            <Badge key={g} variant="outline">
              {g}
            </Badge>
          ))}
        </div>

        <div className="my-3.5 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!prevEp}
            onClick={() => prevEp && onSelectEpisode(seriesId, prevEp.number)}
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!nextEp}
            onClick={() => nextEp && onSelectEpisode(seriesId, nextEp.number)}
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            onClick={() => {
              const m = resolveMedia(seriesId);
              if (m) toggleWatchlist(m);
            }}
          >
            {inWatchlist ? (
              <BookmarkCheck className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
            <span>{inWatchlist ? 'In watchlist' : 'Add to watchlist'}</span>
          </Button>
        </div>

        <h2 className="mt-6 font-[family-name:var(--font-heading)] text-xl font-extrabold">
          All episodes
        </h2>
        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2">
          {episodes.map((ep) => {
            const active = Number(ep.number) === Number(episodeNumber);
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => onSelectEpisode(seriesId, ep.number)}
                className={`rounded-xl border py-2.5 text-center text-sm transition ${
                  active
                    ? 'border-[var(--pri)] bg-[var(--pri)] font-extrabold text-[var(--on)]'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--pri)]'
                }`}
              >
                {ep.number}
              </button>
            );
          })}
        </div>

        {series.synopsis && (
          <p className="mt-5 text-sm leading-relaxed text-[var(--mute)]">{series.synopsis}</p>
        )}
      </div>
    </div>
  );
}
