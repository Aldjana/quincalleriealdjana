import { Mail, MailOpen, Phone, Trash2, Inbox, AlertTriangle } from 'lucide-react';
import type { ContactMessage } from '../../config/api';
import { WhatsAppIcon } from '../components/ui/BrandIcons';
import { formatDateTime, toWhatsAppNumber } from './orderStatus';

interface AdminMessagesProps {
  messages: ContactMessage[];
  loading: boolean;
  unavailable: boolean;
  onMarkRead: (id: string, read: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const AdminMessages = ({ messages, loading, unavailable, onMarkRead, onDelete }: AdminMessagesProps) => {
  if (unavailable) {
    return (
      <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <p>La base de données est injoignable pour le moment. Les messages continuent d'arriver par email.</p>
      </div>
    );
  }

  if (loading && messages.length === 0) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="skeleton h-28 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-line bg-white py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sand">
          <Inbox className="h-6 w-6 text-slate-400" />
        </span>
        <p className="mt-4 text-sm text-slate-500">Aucun message pour le moment</p>
      </div>
    );
  }

  return (
    <ul className="animate-rise space-y-3">
      {messages.map((m) => (
        <li key={m._id} className={`rounded-2xl border bg-white p-5 ${m.read ? 'border-line' : 'border-brand/40 shadow-[0_8px_24px_-16px_rgb(39_73_111/0.5)]'}`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {!m.read && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">Nouveau</span>
                )}
                <p className="font-semibold text-ink">{m.name}</p>
                {m.subject && <span className="text-sm text-slate-500">— {m.subject}</span>}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{formatDateTime(m.createdAt)}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => onMarkRead(m._id, !m.read)}
                title={m.read ? 'Marquer comme non lu' : 'Marquer comme lu'}
                aria-label={`${m.read ? 'Marquer comme non lu' : 'Marquer comme lu'} : message de ${m.name}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-ink transition hover:border-ink/40"
              >
                {m.read ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => window.confirm('Supprimer ce message ?') && onDelete(m._id)}
                aria-label={`Supprimer le message de ${m.name}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-100 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-700">{m.message}</p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <a href={`tel:${m.phone.replace(/\s/g, '')}`} className="btn btn-outline h-9 px-3 text-xs">
              <Phone className="h-3.5 w-3.5" />
              {m.phone}
            </a>
            <a
              href={`https://wa.me/${toWhatsAppNumber(m.phone)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn h-9 bg-[#25D366] px-3 text-xs text-ink hover:bg-[#1ebe5b]"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              WhatsApp
            </a>
            {m.email && (
              <a href={`mailto:${m.email}`} className="btn btn-outline h-9 px-3 text-xs">
                <Mail className="h-3.5 w-3.5" />
                {m.email}
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};
