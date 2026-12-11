import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, ExternalLink, Play } from 'lucide-react';
import { cleanSynopsis, extractYoutubeId, getMediaTitle, safeHttpsUrl } from '../lib/anilist';
import { useApp } from '../context/AppContext';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';

export function SeriesModal({ onWatch }) {
  const { activeSeriesId, closeSeries, resolveMedia, cms, hasInWatchlist, toggleWatchlist } = useApp();
  const [ytEmbedId, setYtEmbedId] = useState(null);

  useEffect(() => {
    setYtEmbedId(null);
  }, [activeSeriesId]);

  const media = activeSeriesId ? resolveMedia(activeSeriesId) : null;
  const open = Boolean(activeSeriesId && media);

  if (!media) {
    return (
      <Dialog open={false} onOpenChange={(v) => !v && closeSeries()}>
        <DialogContent />
      </Dialog>
    );
  }

  const inWatchlist = hasInWatchlist(media.id);
  const nx = media.nextAiringEpisode;
  const siteEpisodes = cms.eps
    .filter((e) => Number(e.series_id) === Number(media.id))
    .sort((a, b) => b.number - a.number);
  const streamingEpisodes = (media.streamingEpisodes || []).slice(-12).reverse();
  const externalStreams = (media.externalLinks || []).filter((l) => l.type === 'STREAMING');

  return (
    <Dialog open={open} onOpenChange={(v) => !v && closeSeries()}>
      <DialogContent className="p-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[150px_1fr]">
          <div
            className="aspect-[2/3] max-w-[140px] rounded-xl bg-[var(--line)] bg-cover bg-center sm:max-w-none"
            style={{ backgroundImage: `url('${media.coverImage?.large || ''}')` }}
          />

          <div className="min-w-0">
            <DialogTitle className="mb-2 pr-8 text-[26px] leading-[1.1]">
              {getMediaTitle(media)}
            </DialogTitle>

            <div className="flex flex-wrap gap-1.5">
              {(media.genres || []).map((g) => (
                <Badge key={g} variant="outline">
                  {g}
                </Badge>
              ))}
            </div>

            <p className="my-3 max-h-40 overflow-auto text-sm text-[var(--mute)]">
              {cleanSynopsis(media.description)}
            </p>

            {(nx || media.averageScore) && (
              <small className="block text-xs text-[var(--mute)]">
                {nx
                  ? `Next: EP ${nx.episode} on ${new Date(nx.airingAt * 1000).toLocaleString([], {
                      weekday: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : ''}
                {media.averageScore ? ` · Score ${media.averageScore}%` : ''}
              </small>
            )}

            {ytEmbedId && (
              <div className="my-3">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${ytEmbedId}?autoplay=1`}
                  allow="autoplay; encrypted-media; fullscreen"
                  allowFullScreen
                  title="Episode player"
                  className="aspect-video w-full rounded-xl border-0"
                />
              </div>
            )}

            {siteEpisodes.length > 0 && (
              <div className="my-3">
                <b className="block text-sm font-bold">Watch on site</b>
                <div className="mt-1.5 space-y-1.5">
                  {siteEpisodes.slice(0, 50).map((ep) => (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => {
                        closeSeries();
                        onWatch(media.id, ep.number);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-[var(--line)] px-3 py-2 text-left text-sm hover:border-[var(--pri)]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Play className="h-3.5 w-3.5 text-[var(--pri)]" />
                        <span>
                          EP {ep.number}
                          {ep.title ? ` · ${ep.title}` : ''}
                        </span>
                      </span>
                      <small className="whitespace-nowrap text-[var(--mute)]">
                        {ep.quality || 'HD'}
                      </small>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {streamingEpisodes.length > 0 && (
              <div className="my-3">
                <b className="block text-sm font-bold">Latest episodes</b>
                <div className="mt-1.5 space-y-1.5">
                  {streamingEpisodes.map((ep, i) => {
                    const yt = extractYoutubeId(ep.url);
                    return (
                      <a
                        key={`${ep.url}-${i}`}
                        href={safeHttpsUrl(ep.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (yt) {
                            e.preventDefault();
                            setYtEmbedId(yt);
                          }
                        }}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--line)] px-3 py-2 text-sm hover:border-[var(--pri)]"
                      >
                        <span className="truncate">{ep.title}</span>
                        <small className="whitespace-nowrap text-[var(--mute)]">
                          {ep.site}
                          {yt ? ' · plays here' : ''}
                        </small>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {externalStreams.length > 0 && (
              <div className="my-3">
                <b className="block text-sm font-bold">Official streams</b>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {externalStreams.map((l, idx) => (
                    <Button key={`${l.url}-${idx}`} variant="outline" size="sm" asChild>
                      <a href={safeHttpsUrl(l.url)} target="_blank" rel="noopener noreferrer">
                        <span>{l.site}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {!siteEpisodes.length && !streamingEpisodes.length && !externalStreams.length && (
              <p className="my-3 text-sm text-[var(--mute)]">
                No official stream links are listed for this series yet.
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="pop"
                onClick={() => {
                  toggleWatchlist(media);
                  closeSeries();
                }}
              >
                {inWatchlist ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
                <span>{inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}</span>
              </Button>

              {media.siteUrl && (
                <Button variant="outline" asChild>
                  <a href={media.siteUrl} target="_blank" rel="noopener noreferrer">
                    <span>AniList page</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
