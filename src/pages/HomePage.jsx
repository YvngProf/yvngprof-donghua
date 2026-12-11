import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Play, Plus, Star } from 'lucide-react';
import { CONFIG } from '../lib/config';
import { cleanSynopsis, fetchAniList, getLatestEpisode, getMediaTitle } from '../lib/anilist';
import { useApp } from '../context/AppContext';
import { ErrorBox, MediaCard, TopTenCard } from '../components/MediaCard';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';

function MediaRow({ title, actionLabel, actionHref, items, error, onRetry, renderItem, isTopTen = false }) {
  return (
    <section className="pt-11">
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <h2 className="m-0 font-[family-name:var(--font-heading)] text-[26px] font-extrabold text-[var(--ink)]">
          {title}
        </h2>
        {actionLabel && actionHref && (
          <Link to={actionHref} className="text-sm font-bold text-[var(--pri)] hover:underline">
            {actionLabel}
          </Link>
        )}
      </div>
      <div
        className={`scrollbar-none grid snap-x snap-proximity grid-flow-col gap-4 overflow-x-auto pb-2.5 ${
          isTopTen
            ? 'auto-cols-[minmax(190px,210px)] md:auto-cols-[minmax(210px,250px)]'
            : 'auto-cols-[minmax(130px,150px)] md:auto-cols-[minmax(150px,190px)]'
        }`}
      >
        {error ? (
          <ErrorBox message={error} onRetry={onRetry} />
        ) : items.length ? (
          items.map((item, idx) => (
            <div key={item.id} className="snap-start">
              {renderItem(item, idx)}
            </div>
          ))
        ) : (
          <div className="col-span-full rounded-xl border border-dashed border-[var(--line)] p-6 text-[var(--mute)]">
            Loading...
          </div>
        )}
      </div>
    </section>
  );
}

export function HomeView() {
  const { history, cmsMedia, cms, hasInWatchlist, toggleWatchlist, openSeries } = useApp();

  const [heroSlides, setHeroSlides] = useState([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroError, setHeroError] = useState('');

  const [rows, setRows] = useState({
    top10: { items: [], error: '' },
    trend: { items: [], error: '' },
    recent: { items: [], error: '' },
    pop: { items: [], error: '' },
    newr: { items: [], error: '' },
    soon: { items: [], error: '' },
  });

  const usableCms = useMemo(
    () => cmsMedia.filter((m) => m.coverImage?.large),
    [cmsMedia]
  );

  const loadHero = useCallback(() => {
    setHeroError('');
    fetchAniList({ p: 1, s: ['TRENDING_DESC'], st: 'RELEASING' })
      .then((d) => {
        setHeroSlides(d.media.slice(0, 5));
        setHeroIndex(0);
      })
      .catch((err) => {
        setHeroError(err.message);
      });
  }, []);

  const loadRow = useCallback((key, vars, limit = 24) => {
    setRows((prev) => ({ ...prev, [key]: { ...prev[key], error: '' } }));
    fetchAniList(vars)
      .then((d) => {
        setRows((prev) => ({
          ...prev,
          [key]: { items: d.media.slice(0, limit), error: '' },
        }));
      })
      .catch((err) => {
        setRows((prev) => ({
          ...prev,
          [key]: { ...prev[key], error: err.message },
        }));
      });
  }, []);

  const loadAll = useCallback(() => {
    loadHero();
    loadRow('top10', { p: 1, s: ['TRENDING_DESC'], st: 'RELEASING' }, 10);
    loadRow('trend', { p: 1, s: ['TRENDING_DESC'] });
    loadRow('recent', { p: 1, s: ['UPDATED_AT_DESC'], st: 'RELEASING' });
    loadRow('pop', { p: 1, s: ['POPULARITY_DESC'] });
    loadRow('newr', { p: 1, s: ['START_DATE_DESC'], st: 'RELEASING' });
    loadRow('soon', { p: 1, s: ['POPULARITY_DESC'], st: 'NOT_YET_RELEASED' });
  }, [loadHero, loadRow]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroSlides.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const cmsRecentItems = useMemo(() => {
    if (!cms.eps.length) return [];
    return cmsMedia
      .filter((m) => m.episodes)
      .sort((a, b) => (a._t < b._t ? 1 : -1));
  }, [cms.eps.length, cmsMedia]);

  const recentItems = cmsRecentItems.length ? cmsRecentItems : rows.recent.items;
  const top10Items = rows.top10.items.length ? rows.top10.items : usableCms.slice(0, 10);
  const trendItems = rows.trend.items.length ? rows.trend.items : usableCms.slice(0, 24);
  const popItems = rows.pop.items.length ? rows.pop.items : usableCms.slice(0, 24);
  const newrItems = rows.newr.items.length ? rows.newr.items : usableCms.slice(0, 24);
  const soonItems = rows.soon.items.length ? rows.soon.items : usableCms.slice(0, 24);

  return (
    <div>
      {/* Hero Carousel */}
      <div className="relative h-[100svh] max-h-[760px] overflow-hidden bg-[var(--bg)] min-[701px]:h-[clamp(440px,74vh,640px)] min-[701px]:max-h-none">
        {heroError && !usableCms.length ? (
          <div className="mx-auto flex h-full max-w-[1180px] items-center px-5">
            <ErrorBox message={heroError} onRetry={loadHero} />
          </div>
        ) : heroSlides.length ? (
          <>
            {heroSlides.map((m, i) => {
              const active = i === heroIndex;
              const year = m.startDate?.year;
              const score = m.averageScore ? (m.averageScore / 10).toFixed(1) : null;
              const ep = getLatestEpisode(m);
              const inList = hasInWatchlist(m.id);

              return (
                <div
                  key={m.id}
                  className={`absolute inset-0 bg-cover bg-[center_20%] transition-opacity duration-700 ${
                    active ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                  style={{
                    backgroundImage: `url('${m.bannerImage || m.coverImage?.extraLarge || ''}')`,
                  }}
                >
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(0deg,var(--bg) 2%,rgba(6,12,11,0.55) 45%,rgba(6,12,11,0.25) 70%,rgba(6,12,11,0.55))',
                    }}
                  />
                  <div className="absolute bottom-24 left-[max(20px,calc((100%-1180px)/2+20px))] right-5 z-10 max-w-[620px] text-white min-[701px]:bottom-[70px]">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="glass">Featured</Badge>
                      {(m.genres || []).slice(0, 3).map((g) => (
                        <Badge key={g} variant="glass">
                          {g}
                        </Badge>
                      ))}
                    </div>
                    <h1 className="my-2.5 font-[family-name:var(--font-heading)] text-[34px] font-extrabold leading-[1.02] text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.6)] min-[701px]:text-[clamp(32px,6vw,58px)]">
                      {getMediaTitle(m)}
                    </h1>
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium text-[#cfe3dc]">
                      {year && <span>{year}</span>}
                      {score && (
                        <span className="inline-flex items-center gap-1">
                          {year && '·'}
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {score}
                        </span>
                      )}
                      {ep ? <span>· EP {ep}</span> : null}
                    </div>
                    <p className="mb-4 line-clamp-4 max-w-[54ch] text-[#dcebe6]">
                      {cleanSynopsis(m.description)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Button type="button" variant="hero" size="lg" onClick={() => openSeries(m.id)}>
                        <Play className="h-4 w-4 fill-current" />
                        <span>Watch Now</span>
                      </Button>
                      <Button
                        type="button"
                        variant="glass"
                        size="lg"
                        onClick={() => toggleWatchlist(m)}
                      >
                        {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        <span>{inList ? 'In My List' : 'My List'}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="absolute bottom-11 right-[max(20px,calc((100%-1180px)/2+20px))] z-10 flex items-center gap-2 min-[701px]:bottom-[30px]">
              {heroSlides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setHeroIndex(idx)}
                  className={`h-2 rounded-full border-0 p-0 transition-all ${
                    idx === heroIndex ? 'w-[34px] bg-[#f3efe6]' : 'w-2 bg-white/40 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        ) : usableCms.length ? (
          <div className="mx-auto max-w-[1180px] px-5 pt-20">
            <h2 className="mb-4 font-[family-name:var(--font-heading)] text-2xl font-extrabold">
              Explore the YvngProf Donghua catalogue
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              {usableCms.slice(0, 5).map((m) => (
                <MediaCard key={m.id} media={m} showBadge onClick={openSeries} />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Main Content Rows */}
      <div className="mx-auto max-w-[1180px] px-5">
        {history.length > 0 && (
          <section className="pt-11">
            <div className="mb-3.5 flex items-baseline justify-between gap-3">
              <h2 className="m-0 font-[family-name:var(--font-heading)] text-[26px] font-extrabold">
                Continue watching
              </h2>
            </div>
            <div className="scrollbar-none grid auto-cols-[minmax(130px,150px)] grid-flow-col gap-4 overflow-x-auto pb-2.5 md:auto-cols-[minmax(150px,190px)]">
              {history.map((item) => (
                <Link
                  key={item.id}
                  to={`/watch/${item.id}/${item.n}`}
                  className="group block text-left"
                >
                  <div
                    className="relative aspect-[2/3] overflow-hidden rounded-xl bg-[var(--line)] bg-cover bg-center transition-all duration-200 group-hover:-translate-y-1 group-hover:scale-[1.03]"
                    style={{ backgroundImage: `url('${item.c || ''}')` }}
                  >
                    <Badge className="absolute left-2 top-2">EP {item.n}</Badge>
                  </div>
                  <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug group-hover:text-[var(--pop)]">
                    {item.t}
                  </h3>
                </Link>
              ))}
            </div>
          </section>
        )}

        <MediaRow
          title="Top 10 Donghua Today"
          items={top10Items}
          error={!top10Items.length ? rows.top10.error : ''}
          onRetry={() => loadRow('top10', { p: 1, s: ['TRENDING_DESC'], st: 'RELEASING' }, 10)}
          isTopTen
          renderItem={(m, idx) => <TopTenCard media={m} rank={idx + 1} onClick={openSeries} />}
        />

        <MediaRow
          title="Trending Donghua"
          actionLabel="View all"
          actionHref="/donghua"
          items={trendItems}
          error={!trendItems.length ? rows.trend.error : ''}
          onRetry={() => loadRow('trend', { p: 1, s: ['TRENDING_DESC'] })}
          renderItem={(m) => <MediaCard media={m} onClick={openSeries} />}
        />

        <MediaRow
          title="Recently Updated Episodes"
          items={recentItems}
          error={!recentItems.length ? rows.recent.error : ''}
          onRetry={() => loadRow('recent', { p: 1, s: ['UPDATED_AT_DESC'], st: 'RELEASING' })}
          renderItem={(m) => <MediaCard media={m} showBadge onClick={openSeries} />}
        />

        <MediaRow
          title="Popular Donghua"
          actionLabel="Discover"
          actionHref="/discover"
          items={popItems}
          error={!popItems.length ? rows.pop.error : ''}
          onRetry={() => loadRow('pop', { p: 1, s: ['POPULARITY_DESC'] })}
          renderItem={(m) => <MediaCard media={m} onClick={openSeries} />}
        />

        <MediaRow
          title="New Releases"
          items={newrItems}
          error={!newrItems.length ? rows.newr.error : ''}
          onRetry={() => loadRow('newr', { p: 1, s: ['START_DATE_DESC'], st: 'RELEASING' })}
          renderItem={(m) => <MediaCard media={m} onClick={openSeries} />}
        />

        <MediaRow
          title="Upcoming Donghua"
          items={soonItems}
          error={!soonItems.length ? rows.soon.error : ''}
          onRetry={() => loadRow('soon', { p: 1, s: ['POPULARITY_DESC'], st: 'NOT_YET_RELEASED' })}
          renderItem={(m) => <MediaCard media={m} onClick={openSeries} />}
        />

        {/* Community Banner */}
        <section className="pt-11">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[var(--pri)] p-6 text-[var(--on)]">
            <div>
              <h2 className="m-0 font-[family-name:var(--font-heading)] text-2xl font-extrabold">
                Get episodes in your app
              </h2>
              <p className="mt-1 opacity-85">
                Join the community channel and hear about every new episode.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={CONFIG.TELEGRAM}
                className="inline-block rounded-xl bg-[var(--pop)] px-4 py-2.5 font-bold text-[var(--onpop)] transition hover:opacity-90"
              >
                Telegram
              </a>
              <a
                href={CONFIG.WHATSAPP}
                className="inline-block rounded-xl bg-[var(--on)] px-4 py-2.5 font-bold text-[var(--ink)] transition hover:opacity-90"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
