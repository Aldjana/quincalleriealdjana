import { Link } from 'react-router-dom';
import { ArrowRight, Home, SearchX } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';

export const NotFoundPage = () => {
  usePageTitle('Page introuvable');

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:py-28">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-tint text-brand">
        <SearchX className="h-9 w-9" strokeWidth={1.75} />
      </span>
      <p className="mt-6 inline-flex rounded-full bg-amber-100 px-4 py-1.5 text-xs font-bold tracking-wide text-amber-900 uppercase">Erreur 404</p>
      <h1 className="display mt-4 text-[2.2rem] text-ink sm:text-[3rem]">Page introuvable</h1>
      <p className="mt-3 text-[15px] text-slate-600 sm:text-base">
        La page que vous cherchez n'existe pas ou a été déplacée. Retrouvez nos produits depuis le catalogue.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-lg btn-outline">
          <Home className="h-4 w-4" />
          Accueil
        </Link>
        <Link to="/products" className="btn btn-lg btn-primary group">
          Voir les produits
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </section>
  );
};
