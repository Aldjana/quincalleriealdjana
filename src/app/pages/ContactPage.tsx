import { useState } from 'react';
import { Phone, MapPin, Clock, Send, Star, CheckCircle2, X, AlertCircle, Loader2 } from 'lucide-react';
import { sendShopMessage, ShopMessageError } from '../../config/shopMessages';
import { messagesAPI } from '../../config/api';
import { TestimonialsSection } from '../components/TestimonialsSection';
import { usePageTitle } from '../hooks/usePageTitle';

export const ContactPage = () => {
  usePageTitle('Contactez-nous', 'Contactez la Quincaillerie Aldjana à Dakar : téléphone, WhatsApp, horaires et formulaire de contact.');

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    message: '',
    rating: 5
  });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const ratingLabels = ['', 'Décevant', 'Moyen', 'Bien', 'Très bien', 'Excellent'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError('');
    setSending(true);

    try {
      // Le message (et la note) est envoyé par e-mail à la boutique
      await sendShopMessage({
        kind: 'contact',
        label: 'MESSAGE DE CONTACT',
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        details: `Note : ${'★'.repeat(formData.rating)}${'☆'.repeat(5 - formData.rating)} (${formData.rating}/5 — ${ratingLabels[formData.rating]})\n\nMessage :\n${formData.message}`,
        honeypot,
        // Aussi enregistré dans l'admin (onglet Messages)
        save: () =>
          messagesAPI.send({
            name: formData.name.trim(),
            phone: formData.phone.trim(),
            subject: `Avis ${formData.rating}/5 — ${ratingLabels[formData.rating]}`,
            message: formData.address.trim()
              ? `${formData.message.trim()}\n\nAdresse : ${formData.address.trim()}`
              : formData.message.trim(),
          }),
      });

      // Réinitialiser le formulaire après envoi
      setFormData({
        name: '',
        phone: '',
        address: '',
        message: '',
        rating: 5
      });

      // Message de confirmation
      setSent(true);
      setTimeout(() => setSent(false), 6000);
    } catch (err) {
      console.error('Erreur envoi du message :', err);
      setSendError(
        err instanceof ShopMessageError
          ? err.message
          : "Le message n'a pas pu être envoyé. Réessayez dans un instant, ou appelez-nous au 77 698 14 53."
      );
    } finally {
      setSending(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRatingChange = (rating: number) => {
    setFormData({
      ...formData,
      rating
    });
  };

  return (
    <div className="w-full min-w-0 flex-1">
      {/* En-tête */}
      <section className="bg-paper">
        <div className="mx-auto max-w-7xl px-4 pt-10 pb-10 sm:px-6 sm:pt-14 sm:pb-14">
          <p className="eyebrow flex items-center gap-3 text-slate-500">
            <span className="h-px w-8 bg-brand" />
            Parlons de votre projet
          </p>
          <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <h1 className="display text-[2.6rem] text-ink sm:text-[3.6rem] lg:text-[4.4rem]">Contactez-nous</h1>
            <a
              href="tel:+221776981453"
              className="group inline-flex items-center gap-3 self-start rounded-full border border-line bg-white py-2 pr-5 pl-2 transition-colors hover:border-brand md:self-auto"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white">
                <Phone className="h-4 w-4" />
              </span>
              <span className="font-mono text-sm font-medium text-ink">77 698 14 53</span>
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Formulaire */}
          <div className="min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-8 lg:col-span-7 lg:p-10">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-deep">
                <Send className="h-5 w-5" />
              </span>
              <h2 className="wide text-xl font-bold text-ink sm:text-2xl">Envoyez-nous un message</h2>
            </div>

            {sent && (
              <div role="status" className="mt-6 flex animate-pop items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <span className="flex-1">Votre message a été envoyé avec succès! Nous vous contacterons rapidement.</span>
                <button type="button" onClick={() => setSent(false)} aria-label="Fermer" className="-m-1 rounded p-1 text-emerald-700 hover:bg-emerald-100">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {sendError && (
              <div role="alert" className="mt-6 flex animate-pop items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <span className="flex-1">{sendError}</span>
              </div>
            )}

            <form id="contact-form" onSubmit={handleSubmit} className="mt-7 scroll-mt-36 space-y-5">
              {/* Champ piège anti-robots : invisible pour les visiteurs */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor="contact-website">Site web</label>
                <input id="contact-website" type="text" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="field-label">Nom complet</label>
                  <input
                    id="contact-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    autoComplete="name"
                    className="field"
                    placeholder="Votre nom"
                  />
                </div>
                <div>
                  <label htmlFor="contact-phone" className="field-label">Téléphone</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                    autoComplete="tel"
                    className="field"
                    placeholder="Votre numéro"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-address" className="field-label">Adresse</label>
                <input
                  id="contact-address"
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  required
                  autoComplete="street-address"
                  className="field"
                  placeholder="Votre adresse"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="field-label">Message</label>
                <textarea
                  id="contact-message"
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  required
                  rows={5}
                  className="field resize-y"
                  placeholder="Votre message"
                />
              </div>

              <div>
                <span className="field-label">Note</span>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1" role="radiogroup" aria-label="Note">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        role="radio"
                        aria-checked={formData.rating === rating}
                        aria-label={`${rating} étoile${rating > 1 ? 's' : ''}`}
                        onClick={() => handleRatingChange(rating)}
                        className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-amber-50"
                      >
                        <Star
                          className={`h-6 w-6 transition-all ${
                            rating <= formData.rating ? 'scale-100 fill-amber-400 text-amber-400' : 'scale-90 fill-transparent text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-xs tracking-wide text-slate-500 uppercase">{ratingLabels[formData.rating]}</span>
                </div>
              </div>

              <button type="submit" disabled={sending} className="btn btn-primary btn-lg group w-full disabled:opacity-70 sm:w-auto">
                {sending ? (
                  <Loader2 className="h-[18px] w-[18px] animate-spin" />
                ) : (
                  <Send className="h-[18px] w-[18px] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                )}
                <span>{sending ? 'Envoi en cours…' : 'Envoyer le message'}</span>
              </button>
            </form>
          </div>

          {/* Informations */}
          <aside className="relative overflow-hidden rounded-2xl bg-ink p-5 text-white sm:p-8 lg:col-span-5 lg:p-10">
            <div className="grain pointer-events-none absolute inset-0" />
            <div className="relative">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-light/15 text-brand-light">
                  <Clock className="h-5 w-5" />
                </span>
                <h2 className="wide text-xl font-bold sm:text-2xl">Nos horaires</h2>
              </div>

              <dl className="mt-7 divide-y divide-white/10 border-y border-white/10">
                <div className="flex items-center justify-between py-4">
                  <dt className="text-[15px] font-medium">Lundi - Samedi</dt>
                  <dd className="font-mono text-sm text-white/75">8h00 - 18h00</dd>
                </div>
                <div className="flex items-center justify-between py-4">
                  <dt className="text-[15px] font-medium">Dimanche</dt>
                  <dd className="font-mono text-sm text-white/75">Fermé</dd>
                </div>
              </dl>

              <div className="mt-8 space-y-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 text-brand-light">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="eyebrow text-white/45">Adresse</h3>
                    <p className="mt-1.5 font-semibold">Dakar, Sénégal</p>
                    <p className="mt-0.5 text-sm text-white/55">Près du marché Sandaga</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 text-brand-light">
                    <Clock className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="eyebrow text-white/45">Horaires</h3>
                    <p className="mt-1.5 font-semibold">Lundi - Samedi: 8h - 18h</p>
                    <p className="mt-0.5 text-sm text-white/55">Dimanche: Fermé</p>
                  </div>
                </div>
              </div>

              <div className="ruler mt-10 text-white/10" />
            </div>
          </aside>
        </div>

        {/* Témoignages clients */}
        <div className="mt-20 sm:mt-28">
          <TestimonialsSection embedded />
        </div>
      </section>
    </div>
  );
};
