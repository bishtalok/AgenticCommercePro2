import { cn } from '@/lib/cn';
import { forwardRef } from 'react';

type Variant = 'primary' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

export interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const base =
  'inline-flex items-center justify-center gap-1.5 font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

const variantStyles: Record<Variant, string> = {
  primary:
    'bg-[var(--blue)] text-white shadow-xs hover:brightness-110 hover:shadow-sm',
  outline:
    'bg-transparent border-[1.5px] border-[var(--border2)] text-[var(--navy)] hover:bg-[var(--sky)] hover:border-[var(--blue)]',
  ghost: 'bg-transparent text-[var(--muted)] hover:bg-[rgba(255,255,255,0.06)] hover:text-[var(--navy)]',
  danger:
    'bg-[var(--red-bg)] text-[var(--red)] border border-[rgba(239,68,68,0.25)] hover:bg-[rgba(239,68,68,0.25)]',
};

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-[12px]',
  md: 'px-[22px] py-2.5 text-[13px]',
};

const Btn = forwardRef<HTMLButtonElement, BtnProps>(function Btn(
  { variant = 'primary', size = 'md', className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(base, variantStyles[variant], sizes[size], className)}
      style={{
        borderRadius: 'var(--radius)',
        letterSpacing: '-0.01em',
      }}
      {...props}
    >
      {children}
    </button>
  );
});

export default Btn;
