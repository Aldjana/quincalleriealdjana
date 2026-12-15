import { useNavigate } from 'react-router-dom';
import { MapPin, Quote, CalendarDays, MessageSquarePlus, Star, ArrowRight } from 'lucide-react';
import { Stars } from './ui/primitives';

// Témoignages clients (contenu repris tel quel de la page Contact)
export const TESTIMONIALS = [
  {
    name: 'Mamadou Diop',
    date: '28/04/2026',
    location: 'Dakar, Plateau',
    text: 'Excellent service! Livraison rapide et produits de qualité.',
  },
  {
    name: 'Fatou Sow',
    date: '27/04/2026',
    location: 'Thiès, Centre ville',
    text: 'Très satisfait de mes achats. Le personnel est professionnel.',
  },
];

const AVATAR_COLORS = ['bg-brand text-white', 'bg-amber-400 text-ink', 'bg-emerald-500 text-white'];

const initials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('');

const TestimonialCards = ({ embedded }: { embedded: boolean }) => (
  <div className="mt-10 grid gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
    {TESTIMONIALS.map((t, i) => (
      <figure
        key={t.name}
        className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-[0_18px_40px_-30px_rgb(18_24_38/0.45)] transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_26px_50px_-30px_rgb(39_73_111/0.55)] sm:p-8"
      >
        <div className="relative flex items-center justify-between gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-ink">
            <Quote className="h-5 w-5 fill-ink" strokeWidth={1.5} />
          </span>
          <Stars rating={5} />
        </div>

        <blockquote className="relative mt-6 flex-1 text-lg leading-snug font-semibold text-ink sm:text-xl">
          {t.text}
        </blockquote>

        <figcaption className="relative mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-4 ring-paper ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}
            >
              {initials(t.name)}
            </span>
            <div>
              <p className="font-bold text-ink">{t.name}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-brand" />
                  {t.location}
                </span>
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-xs font-medium text-slate-500">
            <CalendarDays className="h-3.5 w-3.5" />
            {t.date}
          </span>
        </figcaption>
      </figure>
    ))}
    <ReviewInviteCard embedded={embedded} />
  </div>
);

/** Carte d'invitation : renvoie vers le formulaire de contact existant (avec sa note par étoiles). */
const ReviewInviteCard = ({ embedded }: { embedded: boolean }) => {
  const navigate = useNavigate();
  const goToForm = () => {
    if (embedded) {
      document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/contact');
    }
  };

  return (
    <div className="flex flex-col justify-between rounded-3xl bg-brand-deep p-6 text-white sm:p-8 md:col-span-2 lg:col-span-1">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-amber-400">
            <MessageSquarePlus className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="flex gap-0.5" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-4 w-4 text-white/30" />
            ))}
          </span>
        </div>
        <p className="display mt-6 text-[1.6rem] sm:text-[1.9rem]">Votre avis compte</p>
        <p className="mt-3 text-[15px] leading-relaxed text-white/70">
          Vous avez acheté chez nous ? Partagez votre expérience et aidez d'autres clients à bien choisir.
        </p>
      </div>
      <button type="button" onClick={goToForm} className="btn btn-lg group mt-7 self-start rounded-full bg-amber-400 text-ink hover:bg-amber-300">
        Donner mon avis
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </button>
    </div>
  );
};

/**
 * Bloc « Témoignages clients ».
 * - `embedded` : version sans fond ni marges de section (utilisée dans la page Contact).
 */
export const TestimonialsSection = ({ embedded = false }: { embedded?: boolean }) => {
  const heading = (
    <div className={embedded ? '' : 'mx-auto max-w-2xl text-center'}>
      <span className="inline-flex items-center gap-2 rounded-full bg-brand-tint px-4 py-1.5 text-xs font-bold tracking-wide text-brand uppercase">
        Ils nous font confiance
      </span>
      <h2 className="display mt-4 text-[2rem] text-ink sm:text-[2.6rem]">Témoignages clients</h2>
    </div>
  );

  if (embedded) {
    return (
      <div>
        {heading}
        <TestimonialCards embedded={embedded} />
      </div>
    );
  }

  return (
    <section className="defer-render bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {heading}
        <TestimonialCards embedded={embedded} />
      </div>
    </section>
  );
};
