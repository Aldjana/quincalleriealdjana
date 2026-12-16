import { type ReactNode } from 'react';
import { Star } from 'lucide-react';

/* ---------------------------------------------------------------- Stars */

export const Stars = ({
  rating,
  size = 'sm',
  tone = 'amber',
}: {
  rating: number;
  size?: 'xs' | 'sm' | 'md';
  tone?: 'amber' | 'brand';
}) => {
  const dims = { xs: 'h-3 w-3', sm: 'h-3.5 w-3.5', md: 'h-[18px] w-[18px]' }[size];
  const fill = tone === 'brand' ? 'fill-brand text-brand' : 'fill-amber-400 text-amber-400';
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={`Note ${rating} sur 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} className={`${dims} ${i < Math.floor(rating || 0) ? fill : 'fill-slate-200 text-slate-200'}`} />
      ))}
    </span>
  );
};

/* ---------------------------------------------------------------- Price */

export const Price = ({
  value,
  className = '',
  currencyClassName = '',
}: {
  value: number;
  className?: string;
  currencyClassName?: string;
}) => (
  <span className={`whitespace-nowrap tabular-nums ${className}`}>
    {value.toLocaleString('fr-FR')}
    <span className={`ml-1 font-mono text-[0.55em] font-medium tracking-wider ${currencyClassName}`}>FCFA</span>
  </span>
);

/** Ancien prix barré (promotion), lu « Ancien prix : … » par les lecteurs d'écran. */
export const OldPrice = ({ value, className = '' }: { value: number; className?: string }) => (
  <del className={`whitespace-nowrap text-slate-500 tabular-nums decoration-rose-500/70 decoration-2 ${className}`}>
    <span className="sr-only">Ancien prix : </span>
    {value.toLocaleString('fr-FR')} FCFA
  </del>
);

/* ---------------------------------------------------------------- Toast */

export const Toast = ({
  icon,
  title,
  description,
  tone = 'success',
  position = 'top',
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  tone?: 'success' | 'brand' | 'error';
  position?: 'top' | 'bottom';
}) => {
  const iconTone = {
    success: 'bg-emerald-500/15 text-emerald-400',
    brand: 'bg-brand-light/15 text-brand-light',
    error: 'bg-rose-500/15 text-rose-400',
  }[tone];
  const pos =
    position === 'top'
      ? 'top-[calc(4.75rem+env(safe-area-inset-top))] sm:top-24 md:top-28'
      : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-3 z-[10001] mx-auto flex max-w-sm animate-toast items-center gap-3 rounded-xl bg-ink px-4 py-3.5 text-white shadow-[0_18px_40px_-12px_rgb(18_24_38/0.55)] sm:left-auto sm:right-5 sm:mx-0 ${pos}`}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconTone}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        {description && <p className="mt-0.5 text-xs text-white/60">{description}</p>}
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- Loading */

export const ProductGridSkeleton = ({ count = 8 }: { count?: number }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="skeleton aspect-square w-full" />
        <div className="space-y-3 p-3 sm:p-4">
          <div className="skeleton h-2.5 w-1/3 rounded" />
          <div className="skeleton h-4 w-4/5 rounded" />
          <div className="skeleton h-4 w-1/2 rounded" />
          <div className="skeleton mt-4 h-11 w-full rounded-lg" />
        </div>
      </div>
    ))}
  </div>
);

export const PageLoader = ({ label }: { label: string }) => (
  <div className="flex min-h-[calc(100dvh-5rem)] items-center justify-center px-6" role="status" aria-live="polite">
    <div className="flex w-full max-w-[220px] flex-col items-center gap-5">
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-sand">
        <div className="absolute inset-y-0 left-0 w-1/3 animate-loader rounded-full bg-brand" />
      </div>
      <p className="eyebrow text-slate-500">{label}</p>
    </div>
  </div>
);

/* ---------------------------------------------------------------- Section heading */

export const SectionHeading = ({
  index,
  eyebrow,
  title,
  description,
  action,
  tone = 'light',
}: {
  index?: string;
  eyebrow: string;
  title: ReactNode;
  description?: string;
  action?: ReactNode;
  tone?: 'light' | 'dark';
}) => {
  const dark = tone === 'dark';
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide uppercase ${
            dark ? 'bg-white/10 text-brand-light' : 'bg-brand-tint text-brand'
          }`}
        >
          {index && <span className="opacity-60">{index}</span>}
          {eyebrow}
        </span>
        <h2 className={`display mt-4 text-[2rem] sm:text-[2.6rem] ${dark ? 'text-white' : 'text-ink'}`}>
          {title}
        </h2>
        {description && (
          <p className={`mt-4 max-w-xl text-[15px] leading-relaxed sm:text-base ${dark ? 'text-white/60' : 'text-slate-600'}`}>
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
