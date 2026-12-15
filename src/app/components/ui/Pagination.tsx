import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Pagination côté navigateur : découpe une liste déjà chargée (aucun changement d'API).
 * La page revient à 1 dès que `resetKey` change (ex. : nouvelle recherche).
 */
export function usePagination<T>(items: T[], perPage: number, resetKey?: unknown) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / perPage));

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  // Si la liste rétrécit (suppression, filtre), on reste sur une page valide
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const current = Math.min(page, pageCount);
  const pageItems = useMemo(() => items.slice((current - 1) * perPage, current * perPage), [items, current, perPage]);

  return {
    page: current,
    setPage,
    pageCount,
    pageItems,
    from: items.length === 0 ? 0 : (current - 1) * perPage + 1,
    to: Math.min(current * perPage, items.length),
    total: items.length,
  };
}

/** Numéros affichés : 1 … 4 5 6 … 12 */
function pageList(page: number, count: number): (number | 'gap')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const pages = new Set([1, count, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (page >= count - 2) [count - 3, count - 2, count - 1].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b);
  const out: (number | 'gap')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap');
    out.push(p);
  });
  return out;
}

interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  from: number;
  to: number;
  total: number;
  label?: string;
  className?: string;
}

export const Pagination = ({ page, pageCount, onChange, from, to, total, label = 'produits', className = '' }: PaginationProps) => {
  if (pageCount <= 1) return null;

  const arrow =
    'flex h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand disabled:pointer-events-none disabled:opacity-40 sm:px-4';

  return (
    <nav aria-label="Pagination" className={`flex flex-col items-center gap-4 sm:flex-row sm:justify-between ${className}`}>
      <p className="text-sm text-slate-500">
        <span className="font-semibold text-ink">
          {from}–{to}
        </span>{' '}
        sur <span className="font-semibold text-ink">{total}</span> {label}
      </p>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Page précédente" className={arrow}>
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Précédent</span>
        </button>

        {/* Numéros (tablette / desktop) */}
        <ul className="hidden items-center gap-1.5 sm:flex">
          {pageList(page, pageCount).map((p, i) =>
            p === 'gap' ? (
              <li key={`gap-${i}`} className="w-6 text-center text-slate-400" aria-hidden="true">
                …
              </li>
            ) : (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => onChange(p)}
                  aria-label={`Page ${p}`}
                  aria-current={p === page ? 'page' : undefined}
                  className={`flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-semibold tabular-nums transition ${
                    p === page ? 'bg-brand text-white shadow-md' : 'border border-line bg-white text-ink hover:border-brand hover:text-brand'
                  }`}
                >
                  {p}
                </button>
              </li>
            ),
          )}
        </ul>

        {/* Indicateur compact (mobile) */}
        <span className="px-3 text-sm font-semibold text-ink tabular-nums sm:hidden">
          {page} / {pageCount}
        </span>

        <button type="button" onClick={() => onChange(page + 1)} disabled={page === pageCount} aria-label="Page suivante" className={arrow}>
          <span className="hidden sm:inline">Suivant</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
};
