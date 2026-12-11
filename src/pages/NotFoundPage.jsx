import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';

export function NotFoundPage() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 py-12">
      <div className="max-w-[440px] text-center">
        <h1 className="m-0 font-[family-name:var(--font-heading)] text-6xl font-extrabold text-[var(--pri)]">
          404
        </h1>
        <h2 className="mt-2 font-[family-name:var(--font-heading)] text-2xl font-extrabold">
          We couldn&apos;t find that page
        </h2>
        <p className="mt-2 text-[var(--mute)]">
          The link may be old, or the episode may have been removed.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Button asChild>
            <Link to="/">Go home</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/schedule">Release schedule</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/donghua">All series</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
