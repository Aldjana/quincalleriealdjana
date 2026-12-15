import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';

const EMAIL = 'seckf004@gmail.com';
const PHONE = '77 698 14 53';

export const PrivacyPage = () => {
  usePageTitle('Politique de confidentialité', 'Comment la Quincaillerie Aldjana utilise et protège vos données personnelles.');

  return (
    <div className="w-full min-w-0 flex-1 px-4 pt-8 pb-20 sm:px-6 sm:pt-12">
      <div className="mx-auto max-w-3xl">
        <nav aria-label="Fil d'Ariane">
          <ol className="flex items-center gap-1.5 font-mono text-[11px] tracking-wide text-slate-500 uppercase">
            <li>
              <Link to="/" className="hover:text-ink">
                Accueil
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3 w-3" />
            </li>
            <li aria-current="page" className="text-ink">
              Confidentialité
            </li>
          </ol>
        </nav>

        <h1 className="display mt-5 text-[2.2rem] text-ink sm:text-[3rem]">Politique de confidentialité</h1>

        <div className="mt-8 space-y-8 rounded-3xl border border-line bg-white p-6 text-[15px] leading-relaxed text-slate-700 sm:p-10 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink">
          <section>
            <h2>Qui sommes-nous ?</h2>
            <p>
              Ce site est édité par Quincaillerie Aldjana, Dakar, Sénégal. Contact :{' '}
              <a href={`mailto:${EMAIL}`} className="font-medium text-brand-deep underline-offset-4 hover:underline">
                {EMAIL}
              </a>{' '}
              —{' '}
              <a href="tel:+221776981453" className="font-medium text-brand-deep underline-offset-4 hover:underline">
                {PHONE}
              </a>
              .
            </p>
          </section>

          <section>
            <h2>Données collectées</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Commandes</strong> : nom, téléphone, adresse de livraison et produits commandés.
              </li>
              <li>
                <strong className="text-ink">Formulaire de contact</strong> : nom, téléphone, adresse (facultative), note et message.
              </li>
              <li>
                <strong className="text-ink">Newsletter</strong> : adresse email, si vous vous inscrivez.
              </li>
              <li>
                <strong className="text-ink">Panier</strong> : enregistré uniquement dans votre navigateur, pour le retrouver à votre prochaine
                visite.
              </li>
            </ul>
          </section>

          <section>
            <h2>Utilisation</h2>
            <p>
              Ces données servent uniquement à traiter vos commandes, vous livrer et répondre à vos messages. Elles ne sont ni vendues ni
              cédées. Les commandes et messages sont enregistrés sur notre serveur et nous sont aussi transmis par email via le service
              EmailJS.
            </p>
          </section>

          <section>
            <h2>Mesure d'audience et publicité</h2>
            <p>
              Nous utilisons le Pixel Meta (Facebook / Instagram) pour mesurer l'efficacité de nos publicités : pages vues, produits
              consultés, ajouts au panier, commandes et clics vers WhatsApp ou le téléphone. Meta peut utiliser des cookies à cette fin.
              Vous pouvez gérer vos préférences publicitaires depuis les paramètres de votre compte Facebook ou Instagram, et bloquer les
              cookies dans votre navigateur.
            </p>
          </section>

          <section>
            <h2>Conservation et vos droits</h2>
            <p>
              Les informations de commande sont conservées le temps nécessaire au suivi de la commande et à la relation client. Vous pouvez
              demander l'accès, la rectification ou la suppression de vos données en nous écrivant à{' '}
              <a href={`mailto:${EMAIL}`} className="font-medium text-brand-deep underline-offset-4 hover:underline">
                {EMAIL}
              </a>{' '}
              ou en nous appelant au {PHONE}.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
