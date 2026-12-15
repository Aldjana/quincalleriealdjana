import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Truck, HeadphonesIcon, Award, Clock, Phone, Mail, MapPin, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';
import { sendShopMessage, ShopMessageError } from '../../config/shopMessages';
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from './ui/BrandIcons';
import { BrandMark } from './ui/BrandMark';

// Chiffres repris des informations de la boutique (garantie 2 ans, 24h Express, 24/7, ouverte depuis 2010)
const REASONS = [
  {
    icon: Shield,
    title: 'Qualité Premium',
    text: 'Produits certifiés et garantis',
    stat: '2 ans',
    statLabel: 'de garantie',
    tile: 'bg-brand text-white',
    accent: 'text-brand',
    bar: 'bg-brand',
  },
  {
    icon: Truck,
    title: 'Livraison Rapide',
    text: '24h Express sur tout le pays',
    stat: '24h',
    statLabel: 'Express',
    tile: 'bg-amber-400 text-ink',
    accent: 'text-amber-600',
    bar: 'bg-amber-400',
  },
  {
    icon: HeadphonesIcon,
    title: 'Support 24/7',
    text: 'Assistance client disponible',
    stat: '24/7',
    statLabel: 'à votre écoute',
    tile: 'bg-emerald-500 text-white',
    accent: 'text-emerald-600',
    bar: 'bg-emerald-500',
  },
  {
    icon: Award,
    title: 'Expertise',
    text: "Plus de 15 ans d'expérience",
    stat: '15 ans',
    statLabel: "d'expérience",
    tile: 'bg-sky-500 text-white',
    accent: 'text-sky-600',
    bar: 'bg-sky-500',
  },
];

const SERVICES = ['Vente en gros', 'Conseil technique', 'Livraison sur site', 'Service après-vente'];

// Réseaux sociaux : une icône s'affiche pour chaque adresse renseignée (Facebook / Instagram à compléter).
const SOCIALS = [
  { icon: FacebookIcon, label: 'Facebook', url: '', hover: 'hover:border-[#1877F2] hover:bg-[#1877F2]' },
  { icon: InstagramIcon, label: 'Instagram', url: '', hover: 'hover:border-[#E4405F] hover:bg-[#E4405F]' },
  { icon: TikTokIcon, label: 'TikTok', url: 'https://www.tiktok.com/@quincalleriegeneral1', hover: 'hover:border-black hover:bg-black' },
  { icon: WhatsAppIcon, label: 'WhatsApp', url: 'https://wa.me/221776981453', hover: 'hover:border-[#25D366] hover:bg-[#25D366]' },
].filter((s) => s.url);

const NewsletterForm = () => {
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setError('');
    try {
      await sendShopMessage({
        kind: 'newsletter',
        label: 'INSCRIPTION À LA NEWSLETTER',
        name: email,
        details: `Nouvelle inscription à la newsletter :\n${email}`,
        honeypot,
      });
      setStatus('done');
      setEmail('');
    } catch (err) {
      console.error('Erreur inscription newsletter :', err);
      setError(err instanceof ShopMessageError ? err.message : "L'inscription n'a pas pu être envoyée. Réessayez dans un instant.");
      setStatus('error');
    }
  };

  if (status === 'done') {
    return (
      <p role="status" className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-3 text-sm text-emerald-200">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        Merci ! Votre inscription a bien été enregistrée.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4">
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>
      <div className="flex items-center rounded-lg border border-white/15 bg-white/5 p-1 transition-colors focus-within:border-brand-light">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Votre email"
          aria-label="Votre email"
          autoComplete="email"
          className="h-11 min-w-0 flex-1 bg-transparent px-3 text-[15px] text-white outline-none placeholder:text-white/50"
        />
        <button type="submit" disabled={status === 'sending'} className="btn btn-primary min-h-11 shrink-0 px-4 disabled:opacity-70">
          {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          S'inscrire
          {status === 'sending' ? null : <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
      {status === 'error' && (
        <p role="alert" className="mt-2 text-sm text-rose-300">
          {error}
        </p>
      )}
    </form>
  );
};

export const Footer = () => {
  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      {/* Pourquoi nous choisir */}
      <div className="relative bg-paper text-ink">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(18_24_38/0.06)_1px,transparent_1px)] [background-size:22px_22px]" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-tint px-4 py-1.5 text-xs font-bold tracking-wide text-brand uppercase">
              <Award className="h-3.5 w-3.5" />
              Nos engagements
            </span>
            <h2 className="display mt-5 text-[2.1rem] text-ink sm:text-[3rem]">
              Pourquoi nous <span className="text-brand">choisir?</span>
            </h2>
            <p className="mt-4 text-[15px] text-slate-500 sm:text-base">L'excellence dans chaque produit, le service à chaque client</p>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {REASONS.map(({ icon: Icon, title, text, stat, statLabel, tile, accent, bar }) => (
              <div
                key={title}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-white p-5 shadow-[0_18px_40px_-30px_rgb(18_24_38/0.45)] transition duration-300 hover:-translate-y-1.5 hover:border-brand/30 hover:shadow-[0_26px_50px_-28px_rgb(39_73_111/0.5)] sm:p-7"
              >
                <Icon
                  className="pointer-events-none absolute -right-4 -bottom-4 h-28 w-28 text-slate-100 transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110"
                  strokeWidth={1.25}
                />

                <span
                  className={`relative flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 sm:h-14 sm:w-14 ${tile}`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} />
                </span>

                <p className="relative mt-5 flex flex-wrap items-baseline gap-x-2 sm:mt-7">
                  <span className={`display text-[1.9rem] sm:text-[2.6rem] ${accent}`}>{stat}</span>
                  <span className="text-xs font-semibold text-slate-500 sm:text-sm">{statLabel}</span>
                </p>

                <h3 className="relative mt-3 text-[15px] font-bold text-ink sm:text-lg">{title}</h3>
                <p className="relative mt-1 text-[13px] leading-snug text-slate-500 sm:text-sm">{text}</p>

                <span
                  className={`absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100 ${bar}`}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Colonnes */}
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <BrandMark tone="dark" size="lg" showTagline={false} />
            <h3 className="sr-only">À propos</h3>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/70">
              Quincaillerie ALDJANA est votre partenaire de confiance pour tous vos projets de construction et rénovation depuis 2010.
            </p>
            <div className="mt-6 flex gap-2">
              {SOCIALS.map(({ icon: Icon, label, url, hover }) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={label}
                  aria-label={`${label} (nouvel onglet)`}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white/80 transition-colors hover:text-white ${hover}`}
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="eyebrow text-white/65">Services</h3>
            <ul className="mt-5 space-y-3 text-sm text-white/70">
              {SERVICES.map((service) => (
                <li key={service}>
                  {service}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="eyebrow text-white/65">Contact</h3>
            <ul className="mt-5 space-y-3.5 text-sm text-white/70">
              <li className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-brand-light" />
                Lun-Sam : 8h-18h
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-brand-light" />
                <a href="tel:+221776981453" className="font-mono transition-colors hover:text-brand-light">
                  77 698 14 53
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-brand-light" />
                <a href="mailto:seckf004@gmail.com" className="break-all transition-colors hover:text-brand-light">
                  seckf004@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-3">
                <MapPin className="h-4 w-4 shrink-0 text-brand-light" />
                Dakar, Sénégal
              </li>
            </ul>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <h3 className="eyebrow text-white/65">Newsletter</h3>
            <p className="mt-5 text-sm text-white/70">Inscrivez-vous pour recevoir nos offres exclusives</p>
            <NewsletterForm />
          </div>
        </div>
      </div>

      {/* Bas de page */}
      <div className="ruler text-white/10" />
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center sm:flex-row sm:justify-between sm:px-6 sm:text-left">
        <p className="text-xs text-white/65">
          &copy; {new Date().getFullYear()} Quincaillerie Aldjana - Tous droits réservés ·{' '}
          <Link to="/confidentialite" className="underline-offset-4 hover:text-white hover:underline">
            Confidentialité
          </Link>
        </p>
        <p className="font-mono text-[10px] tracking-[0.2em] text-white/60 uppercase">Dakar · Sénégal</p>
      </div>
    </footer>
  );
};
