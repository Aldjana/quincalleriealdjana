import { useMemo, useState } from 'react';
import { ChevronDown, MapPin, Phone, Search, Trash2, Save, ShoppingBag, AlertTriangle } from 'lucide-react';
import type { Order, OrderStatus } from '../../config/api';
import { WhatsAppIcon } from '../components/ui/BrandIcons';
import { ORDER_STATUS, ORDER_STATUS_LIST, fcfa, formatDateTime, normalize, toWhatsAppNumber } from './orderStatus';

interface AdminOrdersProps {
  orders: Order[];
  loading: boolean;
  /** Base de données injoignable : les commandes arrivent alors uniquement par email */
  unavailable: boolean;
  onUpdate: (id: string, data: { status?: OrderStatus; adminNote?: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const AdminOrders = ({ orders, loading, unavailable, onUpdate, onDelete }: AdminOrdersProps) => {
  const [filter, setFilter] = useState<OrderStatus | 'toutes'>('toutes');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c = Object.fromEntries(ORDER_STATUS_LIST.map((s) => [s, 0])) as Record<OrderStatus, number>;
    orders.forEach((o) => {
      if (o.status in c) c[o.status]++;
    });
    return c;
  }, [orders]);

  const visible = useMemo(() => {
    const term = normalize(search);
    return orders.filter(
      (o) =>
        (filter === 'toutes' || o.status === filter) &&
        (!term || normalize(`${o.orderNumber} ${o.customer.name} ${o.customer.phone} ${o.customer.address}`).includes(term))
    );
  }, [orders, filter, search]);

  if (unavailable) {
    return (
      <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          La base de données est injoignable pour le moment, la liste des commandes ne peut pas s'afficher. Les nouvelles commandes
          continuent d'arriver par email.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-rise space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filtrer par statut">
          <FilterTab label="Toutes" count={orders.length} active={filter === 'toutes'} onClick={() => setFilter('toutes')} />
          {ORDER_STATUS_LIST.map((s) => (
            <FilterTab
              key={s}
              label={ORDER_STATUS[s].label}
              count={counts[s]}
              active={filter === s}
              onClick={() => setFilter(s)}
              dot={ORDER_STATUS[s].dot}
            />
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="N°, nom, téléphone…"
            aria-label="Rechercher une commande"
            className="field h-11 py-0 pl-10 lg:w-72"
          />
        </div>
      </div>

      {loading && orders.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-20 rounded-2xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-line bg-white py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sand">
            <ShoppingBag className="h-6 w-6 text-slate-400" />
          </span>
          <p className="mt-4 text-sm text-slate-500">{orders.length === 0 ? 'Aucune commande pour le moment' : 'Aucune commande ne correspond'}</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((order) => (
            <OrderRow
              key={order._id}
              order={order}
              open={openId === order._id}
              onToggle={() => setOpenId((id) => (id === order._id ? null : order._id))}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </div>
  );
};

function OrderRow({
  order,
  open,
  onToggle,
  onUpdate,
  onDelete,
}: {
  order: Order;
  open: boolean;
  onToggle: () => void;
  onUpdate: AdminOrdersProps['onUpdate'];
  onDelete: AdminOrdersProps['onDelete'];
}) {
  const [note, setNote] = useState(order.adminNote ?? '');
  const [saving, setSaving] = useState(false);
  const status = ORDER_STATUS[order.status] ?? ORDER_STATUS.nouvelle;
  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);
  const panelId = `order-${order._id}`;

  const run = async (action: () => Promise<void>) => {
    setSaving(true);
    try {
      await action();
    } finally {
      setSaving(false);
    }
  };

  return (
    <li
      className={`overflow-hidden rounded-2xl border bg-white transition-shadow ${
        order.status === 'nouvelle' ? 'border-amber-300 shadow-[0_8px_24px_-16px_rgb(217_119_6/0.6)]' : 'border-line'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-paper/60 sm:px-5"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-ink">{order.orderNumber}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${status.badge}`}>{status.label}</span>
          </div>
          <p className="mt-1 truncate text-sm text-slate-500">
            {order.customer.name} · {order.customer.phone} · {itemCount} article{itemCount > 1 ? 's' : ''}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-bold whitespace-nowrap text-ink tabular-nums">{fcfa(order.total)}</p>
          <p className="text-xs text-slate-500">{formatDateTime(order.createdAt)}</p>
        </div>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div id={panelId} className="grid gap-5 border-t border-line px-4 py-5 sm:px-5 lg:grid-cols-2">
          <div className="space-y-4">
            <ul className="divide-y divide-line rounded-xl border border-line">
              {order.items.map((item) => (
                <li key={item.product} className="flex items-center gap-3 p-3">
                  {item.image && <img src={item.image} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-sand object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.quantity} × {fcfa(item.price)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold whitespace-nowrap text-ink tabular-nums">{fcfa(item.price * item.quantity)}</p>
                </li>
              ))}
              <li className="flex justify-between bg-paper p-3 text-sm font-bold text-ink">
                <span>Total</span>
                <span className="tabular-nums">{fcfa(order.total)}</span>
              </li>
            </ul>

            <div className="space-y-2 rounded-xl bg-paper p-4 text-sm">
              <p className="font-semibold text-ink">{order.customer.name}</p>
              <p className="flex items-start gap-2 text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-deep" />
                {order.customer.address}
              </p>
              {order.customer.note && <p className="text-slate-600">« {order.customer.note} »</p>}
              <div className="flex flex-wrap gap-2 pt-2">
                <a href={`tel:${order.customer.phone.replace(/\s/g, '')}`} className="btn btn-outline h-10 px-3 text-xs">
                  <Phone className="h-4 w-4" />
                  Appeler
                </a>
                <a
                  href={`https://wa.me/${toWhatsAppNumber(order.customer.phone)}?text=${encodeURIComponent(
                    `Bonjour ${order.customer.name}, concernant votre commande ${order.orderNumber} chez Quincaillerie Aldjana : `
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn h-10 bg-[#25D366] px-3 text-xs text-ink hover:bg-[#1ebe5b]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-semibold text-ink">Statut de la commande</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Changer le statut">
                {ORDER_STATUS_LIST.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={saving || s === order.status}
                    aria-pressed={s === order.status}
                    onClick={() => run(() => onUpdate(order._id, { status: s }))}
                    className={`rounded-xl px-3 py-2.5 text-sm font-semibold ring-1 transition disabled:cursor-default ${
                      s === order.status ? ORDER_STATUS[s].badge : 'bg-white text-slate-600 ring-line hover:bg-paper hover:text-ink'
                    }`}
                  >
                    {ORDER_STATUS[s].label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-sm font-semibold text-ink">
              Note interne
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Ex : livraison prévue mardi, client rappelé…"
                className="field mt-2 resize-y font-normal"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving || note === (order.adminNote ?? '')}
                onClick={() => run(() => onUpdate(order._id, { adminNote: note }))}
                className="btn btn-primary h-11 px-4 disabled:opacity-40"
              >
                <Save className="h-4 w-4" />
                Enregistrer la note
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => window.confirm(`Supprimer définitivement la commande ${order.orderNumber} ?`) && run(() => onDelete(order._id))}
                className="btn h-11 border border-rose-100 bg-rose-50 px-4 text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

function FilterTab({ label, count, active, onClick, dot }: { label: string; count: number; active: boolean; onClick: () => void; dot?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors ${
        active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-slate-600 hover:border-slate-300 hover:text-ink'
      }`}
    >
      {dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}
      {label}
      <span className={`font-mono text-xs ${active ? 'text-white/70' : 'text-slate-500'}`}>{count}</span>
    </button>
  );
}
