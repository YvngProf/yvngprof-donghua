import { forwardRef } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pop)] disabled:pointer-events-none disabled:opacity-40 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[var(--pri)] font-bold text-[var(--on)] hover:opacity-90',
        pop: 'bg-[var(--pop)] font-bold text-[var(--onpop)] hover:opacity-90',
        hero: 'rounded-xl bg-[#f3efe6] font-bold text-[#0b1512] hover:opacity-90',
        glass:
          'rounded-xl border border-white/35 bg-white/15 font-bold text-white backdrop-blur-md hover:bg-white/25',
        outline:
          'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--pri)]',
        chip: 'rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--pri)]',
        chipActive:
          'rounded-full border border-[var(--ink)] bg-[var(--ink)] font-semibold text-[var(--bg)]',
        destructive:
          'border border-[var(--line)] bg-[var(--bg)] text-red-400 hover:border-red-400',
        ghost: 'text-[var(--mute)] hover:bg-[var(--surface)] hover:text-[var(--ink)]',
      },
      size: {
        default: 'px-3.5 py-2',
        sm: 'px-2.5 py-1.5 text-xs',
        lg: 'px-6 py-3 text-base',
        icon: 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export const Button = forwardRef(function Button(
  { className, variant, size, asChild = false, ...props },
  ref
) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
});

export { buttonVariants };
