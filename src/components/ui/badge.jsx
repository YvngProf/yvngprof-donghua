import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'rounded-md bg-[var(--pop)] px-2 py-0.5 font-extrabold text-[var(--onpop)]',
        outline: 'border border-[var(--line)] px-2.5 py-0.5 text-[var(--mute)]',
        glass: 'border border-white/40 px-2.5 py-0.5 text-white',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
