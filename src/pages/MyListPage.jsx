import { useApp } from '../context/AppContext';

export function MyListView() {
  const { watchlist, openSeries } = useApp();

  return (
    <div className="mx-auto max-w-[1180px] px-5 pt-16 min-[701px]:pt-7">
      <h1 className="mb-4 font-[family-name:var(--font-heading)] text-[clamp(28px,4vw,40px)] font-extrabold leading-[1.1]">
        My List
      </h1>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
        {watchlist.length ? (
          watchlist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openSeries(item.id)}
              className="group block w-full cursor-pointer border-0 bg-transparent p-0 text-left"
            >
              <div
                className="aspect-[2/3] overflow-hidden rounded-xl bg-[var(--line)] bg-cover bg-center transition-all duration-200 group-hover:-translate-y-1 group-hover:scale-[1.03] group-hover:shadow-[0_14px_30px_rgba(0,0,0,0.55)]"
                style={{ backgroundImage: `url('${item.c || ''}')` }}
              />
              <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--pop)]">
                {item.t}
              </h3>
            </button>
          ))
        ) : (
          <div className="col-span-full rounded-xl border border-dashed border-[var(--line)] p-6 text-[var(--mute)]">
            Nothing saved yet. Open a series and choose Add to watchlist.
          </div>
        )}
      </div>
    </div>
  );
}
