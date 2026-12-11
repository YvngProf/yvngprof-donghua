import { Star } from 'lucide-react';
import { getLatestEpisode, getMediaTitle } from '../lib/anilist';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

export function MediaCard({ media, showBadge = false, onClick }) {
  const title = getMediaTitle(media);
  const ep = getLatestEpisode(media);
  const score = media.averageScore ? (media.averageScore / 10).toFixed(1) : null;
  const genre = media.genres?.[0] || 'Donghua';

  return (
    <button
      type="button"
      onClick={() => onClick(media.id)}
      className="group block w-full cursor-pointer border-0 bg-transparent p-0 text-left"
    >
      <div
        className="relative aspect-[2/3] overflow-hidden rounded-xl bg-[var(--line)] bg-cover bg-center transition-all duration-200 group-hover:-translate-y-1 group-hover:scale-[1.03] group-hover:shadow-[0_14px_30px_rgba(0,0,0,0.55)]"
        style={{ backgroundImage: `url('${media.coverImage?.large || ''}')` }}
      >
        {showBadge && ep ? (
          <Badge className="absolute left-2 top-2">EP {ep}</Badge>
        ) : null}
      </div>
      <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--pop)]">
        {title}
      </h3>
      <span className="mt-0.5 flex items-center gap-1 text-[13px] text-[var(--mute)]">
        <span>{genre}</span>
        {score && (
          <>
            <span>·</span>
            <Star className="h-3 w-3 fill-current" />
            <span>{score}</span>
          </>
        )}
      </span>
    </button>
  );
}

export function TopTenCard({ media, rank, onClick }) {
  const title = getMediaTitle(media);
  return (
    <button
      type="button"
      onClick={() => onClick(media.id)}
      className="group flex w-full cursor-pointer items-end border-0 bg-transparent p-0 text-left"
    >
      <b className="top10-num relative z-0 -mr-4 text-[96px] font-extrabold leading-[0.8] md:text-[clamp(90px,12vw,130px)]">
        {rank}
      </b>
      <div className="relative z-10 w-[120px] flex-none md:w-[150px]">
        <div
          className="aspect-[2/3] overflow-hidden rounded-xl bg-[var(--line)] bg-cover bg-center transition-all duration-200 group-hover:-translate-y-1 group-hover:scale-[1.03] group-hover:shadow-[0_14px_30px_rgba(0,0,0,0.55)]"
          style={{ backgroundImage: `url('${media.coverImage?.large || ''}')` }}
        />
        <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--pop)]">
          {title}
        </h3>
      </div>
    </button>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="col-span-full rounded-xl border border-dashed border-[var(--line)] p-6 text-[var(--mute)]">
      <b className="text-[var(--ink)]">Catalogue temporarily unavailable.</b>
      <p className="mt-1 break-words text-sm">
        {message || 'The catalogue service could not be reached. Please check your connection and retry.'}
      </p>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-3">
          Try again
        </Button>
      )}
    </div>
  );
}
