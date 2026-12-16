import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  LogOut,
  BarChart3,
  Package,
  DollarSign,
  AlertTriangle,
  Search,
  LayoutDashboard,
  Star,
  TrendingUp,
  Menu,
  X,
  ExternalLink,
  RefreshCw,
  ImageIcon,
  Boxes,
  CheckCircle2,
  Eye,
  EyeOff,
  ShoppingBag,
  MessageSquare,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Link } from 'react-router-dom';
import { ApiError, messagesAPI, ordersAPI, productsAPI, type ContactMessage, type Order, type OrderStatus, type Product } from '../../config/api';
import { AdminOrders } from '../admin/AdminOrders';
import { AdminMessages } from '../admin/AdminMessages';
import { LocalImagePicker } from '../components/LocalImagePicker';
import { BrandMark } from '../components/ui/BrandMark';
import { Pagination, usePagination } from '../components/ui/Pagination';
import { getCategories } from '../../utils/categories';
import { getDiscount } from '../../utils/pricing';
import { usePageTitle } from '../hooks/usePageTitle';

const ADMIN_PER_PAGE = 10;

interface AdminDashboardProps {
  onLogout: () => void;
}

type Tab = 'overview' | 'orders' | 'messages' | 'products' | 'add';

const COLORS = ['#3b6ea8', '#121826', '#8fb3d9', '#94a3b8', '#27496f', '#cbd5e1'];

const tooltipStyle = {
  background: '#121826',
  border: 'none',
  borderRadius: '10px',
  color: '#fff',
  fontSize: 12,
  boxShadow: '0 12px 30px -12px rgb(0 0 0 / 0.4)',
};

export const AdminDashboard = ({ onLogout }: AdminDashboardProps) => {
  usePageTitle('Tableau de bord');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [inboxLoading, setInboxLoading] = useState(true);
  // 503 = MongoDB injoignable : commandes et messages ne sont alors stockés nulle part côté serveur
  const [inboxUnavailable, setInboxUnavailable] = useState(false);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    oldPrice: '',
    stock: '',
    rating: '4.5',
    description: '',
    featured: false,
    active: true,
  });

  useEffect(() => {
    loadProducts();
    loadInbox();
  }, []);

  // Commandes et messages reçus depuis la boutique
  const loadInbox = async () => {
    setInboxLoading(true);
    const [o, m] = await Promise.allSettled([ordersAPI.list(), messagesAPI.list()]);
    if (o.status === 'fulfilled') setOrders(o.value);
    if (m.status === 'fulfilled') setMessages(m.value);
    const failures = [o, m].filter((r): r is PromiseRejectedResult => r.status === 'rejected').map((r) => r.reason);
    setInboxUnavailable(failures.some((e) => e instanceof ApiError && e.status === 503));
    setInboxLoading(false);
  };

  const handleOrderUpdate = async (id: string, data: { status?: OrderStatus; adminNote?: string }) => {
    try {
      const updated = await ordersAPI.update(id, data);
      setOrders((prev) => prev.map((o) => (o._id === id ? updated : o)));
      setMessage(data.status ? 'Statut de la commande mis à jour' : 'Note enregistrée');
      setTimeout(() => setMessage(''), 2500);
    } catch (err) {
      setMessage(err instanceof Error ? `Erreur : ${err.message}` : 'Erreur lors de la mise à jour');
    }
  };

  const handleOrderDelete = async (id: string) => {
    try {
      await ordersAPI.remove(id);
      setOrders((prev) => prev.filter((o) => o._id !== id));
      setMessage('Commande supprimée');
      setTimeout(() => setMessage(''), 2500);
    } catch (err) {
      setMessage(err instanceof Error ? `Erreur : ${err.message}` : 'Erreur lors de la suppression');
    }
  };

  const handleMessageRead = async (id: string, read: boolean) => {
    setMessages((prev) => prev.map((m) => (m._id === id ? { ...m, read } : m)));
    try {
      await messagesAPI.markRead(id, read);
    } catch (err) {
      setMessages((prev) => prev.map((m) => (m._id === id ? { ...m, read: !read } : m)));
      setMessage(err instanceof Error ? `Erreur : ${err.message}` : 'Erreur lors de la mise à jour');
    }
  };

  const handleMessageDelete = async (id: string) => {
    try {
      await messagesAPI.remove(id);
      setMessages((prev) => prev.filter((m) => m._id !== id));
      setMessage('Message supprimé');
      setTimeout(() => setMessage(''), 2500);
    } catch (err) {
      setMessage(err instanceof Error ? `Erreur : ${err.message}` : 'Erreur lors de la suppression');
    }
  };

  const newOrdersCount = orders.filter((o) => o.status === 'nouvelle').length;
  const unreadCount = messages.filter((m) => !m.read).length;

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await productsAPI.getAllAdmin();
      setProducts(data);
      setError('');
    } catch (err) {
      console.error('Erreur:', err);
      setError('Impossible de charger les produits. Vérifiez que le backend est lancé.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? checked
          : name === 'price' || name === 'stock' || name === 'rating'
            ? value
            : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedImages.length === 0) {
      setMessage('Veuillez choisir au moins une photo depuis votre ordinateur.');
      return;
    }

    try {
      const productData = {
        name: formData.name.trim(),
        category: formData.category.trim(),
        price: Number(formData.price) || 0,
        // Ancien prix barré : gardé seulement s'il est supérieur au prix actuel
        oldPrice: Number(formData.oldPrice) > (Number(formData.price) || 0) ? Number(formData.oldPrice) : 0,
        stock: Number(formData.stock) || 0,
        rating: Number(formData.rating) || 4.5,
        image: selectedImages[0],
        images: selectedImages,
        description: formData.description.trim(),
        featured: formData.featured,
        active: formData.active,
      };

      if (editingProduct && (editingProduct._id || editingProduct.id)) {
        await productsAPI.update(editingProduct._id ?? String(editingProduct.id), productData);
        setMessage('Produit modifié avec succès !');
        setEditingProduct(null);
      } else {
        await productsAPI.create(productData);
        setMessage('Produit ajouté avec succès !');
      }

      setFormData({
        name: '',
        category: '',
        price: '',
        oldPrice: '',
        stock: '',
        rating: '4.5',
        description: '',
        featured: false,
        active: true,
      });
      setSelectedImages([]);
      setActiveTab('products');
      await loadProducts();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('Erreur:', err);
      setMessage(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde du produit');
    }
  };

  const handleDelete = async (id: string | undefined) => {
    if (!id || !window.confirm('Supprimer ce produit définitivement ?')) return;
    try {
      await productsAPI.delete(id);
      setMessage('Produit supprimé');
      setEditingProduct(null);
      await loadProducts();
      setTimeout(() => setMessage(''), 2000);
    } catch {
      setMessage('Erreur lors de la suppression');
    }
  };

  // Masquer / réafficher un produit dans la boutique (ex. : rupture puis retour en stock)
  const handleToggleActive = async (product: Product) => {
    const id = product._id ?? (product.id != null ? String(product.id) : '');
    if (!id || togglingId) return;
    const nextActive = !isProductActive(product);
    setTogglingId(id);
    // Mise à jour immédiate de la liste, annulée en cas d'erreur
    setProducts((prev) => prev.map((p) => ((p._id ?? String(p.id)) === id ? { ...p, active: nextActive } : p)));
    try {
      await productsAPI.update(id, { active: nextActive });
      setMessage(nextActive ? `« ${product.name} » est de nouveau visible dans la boutique.` : `« ${product.name} » est masqué de la boutique.`);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setProducts((prev) => prev.map((p) => ((p._id ?? String(p.id)) === id ? { ...p, active: !nextActive } : p)));
      setMessage(err instanceof Error ? `Erreur : ${err.message}` : 'Erreur lors du changement de visibilité');
    } finally {
      setTogglingId(null);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category: product.category,
      price: String(product.price),
      oldPrice: product.oldPrice && product.oldPrice > product.price ? String(product.oldPrice) : '',
      stock: String(product.stock ?? 0),
      rating: String(product.rating),
      description: product.description ?? '',
      featured: product.featured ?? false,
      active: isProductActive(product),
    });
    setSelectedImages(product.images && product.images.length > 0 ? product.images : [product.image]);
    setActiveTab('add');
    setSidebarOpen(false);
  };

  const stats = useMemo(
    () => ({
      total: products.length,
      totalValue: products.reduce((sum, p) => sum + p.price * (p.stock || 0), 0),
      avgPrice: products.length
        ? Math.round(products.reduce((sum, p) => sum + p.price, 0) / products.length)
        : 0,
      inStock: products.filter((p) => (p.stock || 0) > 0).length,
      outOfStock: products.filter((p) => (p.stock || 0) === 0).length,
      lowStock: products.filter((p) => (p.stock || 0) > 0 && (p.stock || 0) <= 5).length,
      featured: products.filter((p) => p.featured).length,
      hidden: products.filter((p) => !isProductActive(p)).length,
      avgRating:
        products.length > 0
          ? (products.reduce((sum, p) => sum + (p.rating || 0), 0) / products.length).toFixed(1)
          : '0',
    }),
    [products]
  );

  const categoriesData = useMemo(
    () =>
      Object.entries(
        products.reduce(
          (acc, p) => ({ ...acc, [p.category]: (acc[p.category] || 0) + 1 }),
          {} as Record<string, number>
        )
      ).map(([name, value]) => ({ name, value })),
    [products]
  );

  const priceData = useMemo(
    () => [
      { range: '0-10k', count: products.filter((p) => p.price < 10000).length },
      { range: '10-30k', count: products.filter((p) => p.price >= 10000 && p.price < 30000).length },
      { range: '30-50k', count: products.filter((p) => p.price >= 30000 && p.price < 50000).length },
      { range: '50k+', count: products.filter((p) => p.price >= 50000).length },
    ],
    [products]
  );

  const stockTrendData = useMemo(() => {
    const categories = [...new Set(products.map((p) => p.category))].slice(0, 6);
    return categories.map((cat) => ({
      name: cat.length > 12 ? cat.slice(0, 12) + '…' : cat,
      stock: products.filter((p) => p.category === cat).reduce((s, p) => s + (p.stock || 0), 0),
      value: products
        .filter((p) => p.category === cat)
        .reduce((s, p) => s + p.price * (p.stock || 0), 0),
    }));
  }, [products]);

  const lowStockProducts = useMemo(
    () =>
      products
        .filter((p) => (p.stock || 0) <= 5)
        .sort((a, b) => (a.stock || 0) - (b.stock || 0))
        .slice(0, 5),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (visibilityFilter === 'visible' && !isProductActive(p)) return false;
      if (visibilityFilter === 'hidden' && isProductActive(p)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        !!p.description?.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, visibilityFilter]);

  // Catégories déjà utilisées (suggestions du formulaire)
  const existingCategories = useMemo(() => getCategories(products), [products]);

  // Pagination de la liste (côté navigateur) — revient à la page 1 à chaque recherche
  const pagination = usePagination(filteredProducts, ADMIN_PER_PAGE, `${searchQuery}|${visibilityFilter}`);

  const navItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Vue d\'ensemble', icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
    { id: 'orders', label: 'Commandes', icon: <ShoppingBag className="h-4.5 w-4.5" /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="h-4.5 w-4.5" /> },
    { id: 'products', label: 'Produits', icon: <Package className="h-4.5 w-4.5" /> },
    { id: 'add', label: 'Ajouter', icon: <Plus className="h-4.5 w-4.5" /> },
  ];

  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const resetForm = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      category: '',
      price: '',
      oldPrice: '',
      stock: '',
      rating: '4.5',
      description: '',
      featured: false,
      active: true,
    });
    setSelectedImages([]);
  };

  const healthyStock = stats.inStock - stats.lowStock;
  const pct = (n: number) => (stats.total ? (n / stats.total) * 100 : 0);
  const isErrorMessage = /erreur|veuillez/i.test(message);

  return (
    <div className="flex min-h-dvh bg-paper text-ink">
      {/* Sidebar overlay mobile */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Fermer le menu"
          className="fixed inset-0 z-40 animate-fade bg-ink/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-ink text-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 pt-7 pb-6">
          <BrandMark tone="dark" size="sm" showTagline={false} />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Fermer le menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="eyebrow px-7 text-[10px] text-white/35">Admin</p>
        <nav className="mt-3 flex-1 space-y-1 px-4">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'bg-white/8 text-white' : 'text-white/55 hover:bg-white/4 hover:text-white'
                }`}
              >
                {active && <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-brand" />}
                <span className={active ? 'text-brand-light' : ''}>{item.icon}</span>
                {item.label}
                {item.id === 'products' && (
                  <span className="ml-auto rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white/70">
                    {products.length}
                  </span>
                )}
                {item.id === 'orders' && newOrdersCount > 0 && (
                  <span className="ml-auto rounded-md bg-amber-400 px-2 py-0.5 font-mono text-[11px] font-bold text-ink" aria-label={`${newOrdersCount} nouvelles`}>
                    {newOrdersCount}
                  </span>
                )}
                {item.id === 'messages' && unreadCount > 0 && (
                  <span className="ml-auto rounded-md bg-brand px-2 py-0.5 font-mono text-[11px] font-bold text-white" aria-label={`${unreadCount} non lus`}>
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-4">
          <Link
            to="/"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/55 transition hover:bg-white/4 hover:text-white"
          >
            <ExternalLink className="h-4.5 w-4.5" />
            Voir la boutique
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/10"
          >
            <LogOut className="h-4.5 w-4.5" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-10 lg:py-5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Ouvrir le menu"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-ink lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="eyebrow hidden text-[10px] text-slate-500 sm:block">{today}</p>
                <h1 className="wide truncate text-lg font-bold text-ink sm:mt-1 sm:text-2xl">
                  {activeTab === 'overview' && 'Tableau de bord'}
                  {activeTab === 'orders' && 'Commandes'}
                  {activeTab === 'messages' && 'Messages'}
                  {activeTab === 'products' && 'Gestion des produits'}
                  {activeTab === 'add' && 'Nouveau produit'}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  loadProducts();
                  loadInbox();
                }}
                disabled={loading || inboxLoading}
                aria-label="Actualiser"
                className="btn btn-outline h-11 px-3 sm:px-4"
              >
                <RefreshCw className={`h-4 w-4 ${loading || inboxLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Actualiser</span>
              </button>
              <div className="hidden items-center gap-3 rounded-lg border border-line bg-white py-1.5 pr-4 pl-1.5 md:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-ink font-mono text-[11px] text-white">AD</div>
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-ink">Administrateur</p>
                  <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> En ligne
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-10 lg:pt-8">
          {error && (
            <div role="alert" className="mb-6 flex animate-pop items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              {error}
            </div>
          )}

          {message && (
            <div
              role="status"
              className={`mb-6 flex animate-pop items-center gap-3 rounded-xl border px-5 py-4 text-sm font-medium ${
                isErrorMessage ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {isErrorMessage ? <AlertTriangle className="h-5 w-5 shrink-0" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
              {message}
            </div>
          )}

          {/* Overview */}
          {activeTab === 'overview' && (
            <div className="animate-rise space-y-6">
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line xl:grid-cols-4">
                <StatCard icon={<Package className="h-4.5 w-4.5" />} label="Total produits" value={stats.total} sub={`${stats.featured} en vedette${stats.hidden ? ` · ${stats.hidden} masqué${stats.hidden > 1 ? 's' : ''}` : ''}`} highlight />
                <StatCard
                  icon={<DollarSign className="h-4.5 w-4.5" />}
                  label="Valeur du stock"
                  value={`${(stats.totalValue / 1000000).toFixed(2)}M`}
                  sub="FCFA"
                />
                <StatCard
                  icon={<TrendingUp className="h-4.5 w-4.5" />}
                  label="Prix moyen"
                  value={stats.avgPrice.toLocaleString()}
                  sub="FCFA / produit"
                />
                <StatCard icon={<Star className="h-4.5 w-4.5" />} label="Note moyenne" value={stats.avgRating} sub={`${stats.inStock} en stock`} />
              </div>

              {/* État du stock */}
              <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 font-semibold text-ink">
                    <Boxes className="h-4.5 w-4.5 text-brand" />
                    État du stock
                  </h3>
                  <span className="font-mono text-xs text-slate-500">{stats.total} références</span>
                </div>
                <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-sand">
                  <span className="bg-emerald-500 transition-all duration-700" style={{ width: `${pct(healthyStock)}%` }} />
                  <span className="bg-amber-400 transition-all duration-700" style={{ width: `${pct(stats.lowStock)}%` }} />
                  <span className="bg-rose-500 transition-all duration-700" style={{ width: `${pct(stats.outOfStock)}%` }} />
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <MiniStat label="En stock" value={stats.inStock} dot="bg-emerald-500" />
                  <MiniStat label="Stock faible" value={stats.lowStock} dot="bg-amber-400" />
                  <MiniStat label="Ruptures" value={stats.outOfStock} dot="bg-rose-500" />
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <ChartCard title="Valeur stock par catégorie">
                  {stockTrendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={stockTrendData} margin={{ left: -8, right: 8, top: 8 }}>
                        <defs>
                          <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b6ea8" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#3b6ea8" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="2 4" stroke="#dce3eb" vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#8fb3d9' }} />
                        <Area type="monotone" dataKey="value" stroke="#3b6ea8" fill="url(#colorValue)" strokeWidth={2.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyChart />
                  )}
                </ChartCard>

                <ChartCard title="Répartition par catégorie">
                  {categoriesData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={categoriesData}
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={100}
                          paddingAngle={3}
                          stroke="#fff"
                          strokeWidth={2}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {categoriesData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#fff' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyChart />
                  )}
                </ChartCard>
              </div>

              <div className="grid gap-6 xl:grid-cols-3">
                <ChartCard title="Distribution des prix" className="xl:col-span-2">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={priceData} margin={{ left: -16, right: 8, top: 8 }}>
                      <CartesianGrid strokeDasharray="2 4" stroke="#dce3eb" vertical={false} />
                      <XAxis dataKey="range" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f3f5f8' }} itemStyle={{ color: '#8fb3d9' }} />
                      <Bar dataKey="count" fill="#121826" radius={[6, 6, 0, 0]} maxBarSize={56} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                  <div className="mb-4 flex items-center gap-2">
                    <AlertTriangle className="h-4.5 w-4.5 text-amber-500" />
                    <h3 className="font-semibold text-ink">Alertes stock</h3>
                  </div>
                  {lowStockProducts.length === 0 ? (
                    <div className="flex flex-col items-center rounded-xl bg-paper py-10 text-center">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                        <CheckCircle2 className="h-5 w-5" />
                      </span>
                      <p className="mt-3 text-sm text-slate-500">Aucune alerte — stocks OK</p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-line">
                      {lowStockProducts.map((p) => (
                        <li key={p._id || p.id} className="flex items-center justify-between gap-3 py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <img src={p.image} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-sand object-cover" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-ink">{p.name}</p>
                              <p className="text-xs text-slate-500">{p.category}</p>
                            </div>
                          </div>
                          <StockBadge stock={p.stock || 0} label={(p.stock || 0) === 0 ? 'Rupture' : `${p.stock} restants`} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <AdminOrders orders={orders} loading={inboxLoading} unavailable={inboxUnavailable} onUpdate={handleOrderUpdate} onDelete={handleOrderDelete} />
          )}

          {activeTab === 'messages' && (
            <AdminMessages
              messages={messages}
              loading={inboxLoading}
              unavailable={inboxUnavailable}
              onMarkRead={handleMessageRead}
              onDelete={handleMessageDelete}
            />
          )}

          {/* Products */}
          {activeTab === 'products' && (
            <div className="animate-rise overflow-hidden rounded-2xl border border-line bg-white">
              <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <h2 className="wide text-lg font-bold text-ink">
                    Catalogue <span className="font-mono text-sm font-normal text-slate-400">({filteredProducts.length})</span>
                  </h2>
                  <p className="text-sm text-slate-500">Gérez tous vos produits en un seul endroit</p>
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1 sm:flex-none">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Rechercher un produit..."
                      aria-label="Rechercher un produit"
                      className="field h-11 py-0 pl-10 sm:w-72"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setActiveTab('add');
                    }}
                    className="btn btn-primary h-11 shrink-0 px-3.5"
                    aria-label="Ajouter un produit"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">Ajouter</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3 sm:px-6" role="group" aria-label="Filtrer par visibilité">
                {(
                  [
                    ['all', 'Tous', products.length],
                    ['visible', 'Visibles', products.length - stats.hidden],
                    ['hidden', 'Masqués', stats.hidden],
                  ] as const
                ).map(([value, label, count]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setVisibilityFilter(value)}
                    aria-pressed={visibilityFilter === value}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors ${
                      visibilityFilter === value
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-white text-slate-600 hover:border-slate-300 hover:text-ink'
                    }`}
                  >
                    {label}
                    <span className={`font-mono text-xs ${visibilityFilter === value ? 'text-white/70' : 'text-slate-500'}`}>{count}</span>
                  </button>
                ))}
                <p className="ml-auto hidden text-xs text-slate-500 lg:block">
                  Un produit masqué n'apparaît plus dans la boutique. Réactivez-le dès son retour en stock.
                </p>
              </div>

              {loading ? (
                <div className="divide-y divide-line">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 px-6 py-4">
                      <div className="skeleton h-12 w-12 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <div className="skeleton h-3.5 w-1/3 rounded" />
                        <div className="skeleton h-3 w-1/5 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="flex flex-col items-center py-20 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sand">
                    <Search className="h-6 w-6 text-slate-400" />
                  </span>
                  <p className="mt-4 text-sm text-slate-500">Aucun produit trouvé</p>
                </div>
              ) : (
                <>
                  {/* Tableau — desktop */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[720px]">
                      <thead>
                        <tr className="border-b border-line bg-paper/60 text-left">
                          {['Produit', 'Catégorie', 'Prix', 'Stock', 'Boutique'].map((h) => (
                            <th key={h} className="eyebrow px-6 py-3.5 text-[10px] font-medium text-slate-500">
                              {h}
                            </th>
                          ))}
                          <th className="eyebrow px-6 py-3.5 text-right text-[10px] font-medium text-slate-500">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {pagination.pageItems.map((product) => (
                          <tr
                            key={product._id || product.id}
                            className={`transition-colors hover:bg-paper/70 ${isProductActive(product) ? '' : 'bg-paper/50'}`}
                          >
                            <td className="px-6 py-3.5">
                              <div className="flex items-center gap-3">
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className={`h-12 w-12 rounded-lg bg-sand object-cover ${isProductActive(product) ? '' : 'opacity-40 grayscale'}`}
                                />
                                <div className="min-w-0">
                                  <p className="max-w-[260px] truncate font-medium text-ink">{product.name}</p>
                                  {product.featured && (
                                    <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] tracking-wider text-brand-deep uppercase">
                                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> Vedette
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-3.5 text-sm text-slate-600">{product.category}</td>
                            <td className="px-6 py-3.5 text-sm font-semibold whitespace-nowrap text-ink tabular-nums">
                              {product.price.toLocaleString()} <span className="font-mono text-[10px] text-slate-400">FCFA</span>
                              {product.oldPrice && product.oldPrice > product.price ? (
                                <del className="block text-xs font-normal text-slate-400">{product.oldPrice.toLocaleString()} FCFA</del>
                              ) : null}
                            </td>
                            <td className="px-6 py-3.5">
                              <StockBadge stock={product.stock ?? 0} label={String(product.stock ?? 0)} />
                            </td>
                            <td className="px-6 py-3.5">
                              <VisibilityToggle
                                product={product}
                                busy={togglingId === (product._id ?? String(product.id))}
                                onToggle={() => handleToggleActive(product)}
                              />
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <RowActions onEdit={() => handleEdit(product)} onDelete={() => handleDelete(product._id)} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Liste — mobile */}
                  <ul className="divide-y divide-line md:hidden">
                    {pagination.pageItems.map((product) => (
                      <li key={product._id || product.id} className="flex items-center gap-3 px-4 py-3.5">
                        <img
                          src={product.image}
                          alt={product.name}
                          className={`h-14 w-14 shrink-0 rounded-lg bg-sand object-cover ${isProductActive(product) ? '' : 'opacity-40 grayscale'}`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{product.name}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {product.category}
                            {product.featured && <span className="text-brand-deep"> · ★ Vedette</span>}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-ink tabular-nums">{product.price.toLocaleString()} FCFA</span>
                            {product.oldPrice && product.oldPrice > product.price ? (
                              <del className="text-xs text-slate-400 tabular-nums">{product.oldPrice.toLocaleString()} FCFA</del>
                            ) : null}
                            <StockBadge stock={product.stock ?? 0} label={`Stock ${product.stock ?? 0}`} />
                          </div>
                          <div className="mt-2">
                            <VisibilityToggle
                              product={product}
                              busy={togglingId === (product._id ?? String(product.id))}
                              onToggle={() => handleToggleActive(product)}
                            />
                          </div>
                        </div>
                        <RowActions onEdit={() => handleEdit(product)} onDelete={() => handleDelete(product._id)} vertical />
                      </li>
                    ))}
                  </ul>

                  <Pagination
                    page={pagination.page}
                    pageCount={pagination.pageCount}
                    onChange={(p) => {
                      pagination.setPage(p);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    from={pagination.from}
                    to={pagination.to}
                    total={pagination.total}
                    className="border-t border-line px-4 py-4 sm:px-6"
                  />
                </>
              )}
            </div>
          )}

          {/* Add product */}
          {activeTab === 'add' && (
            <div className="mx-auto max-w-4xl animate-rise">
              <div className="mb-6">
                <p className="eyebrow text-brand-deep">{editingProduct ? 'Édition' : 'Création'}</p>
                <h2 className="wide mt-2 text-2xl font-bold text-ink">{editingProduct ? 'Modifier le produit' : 'Ajouter un produit'}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {editingProduct
                    ? 'Modifiez les informations du produit puis enregistrez.'
                    : 'Remplissez les informations pour enrichir votre catalogue.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <FormSection index="01" title="Informations">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormField label="Nom du produit *" htmlFor="p-name">
                      <input id="p-name" name="name" value={formData.name} onChange={handleChange} required className={inputClass} placeholder="Ex: Perceuse sans fil Makita" />
                    </FormField>
                    <FormField label="Catégorie *" htmlFor="p-category">
                      <input
                        id="p-category"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                        list="p-category-list"
                        autoComplete="off"
                        className={inputClass}
                        placeholder="Ex: Outils électriques"
                      />
                      {/* Suggestions : catégories déjà utilisées (évite les doublons « Perceuse » / « perceuses ») */}
                      <datalist id="p-category-list">
                        {existingCategories.map((c) => (
                          <option key={c.name} value={c.name} />
                        ))}
                      </datalist>
                      <p className="mt-1.5 text-xs text-slate-500">
                        Chaque catégorie apparaît automatiquement sur l'accueil et dans les filtres du catalogue.
                      </p>
                    </FormField>
                  </div>
                  <FormField label="Description" htmlFor="p-description">
                    <textarea
                      id="p-description"
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      rows={4}
                      className={`${inputClass} resize-y`}
                      placeholder="Description détaillée du produit..."
                    />
                  </FormField>
                </FormSection>

                <FormSection index="02" title="Prix & stock">
                  <div className="grid gap-5 sm:grid-cols-3">
                    <FormField label="Prix (FCFA) *" htmlFor="p-price">
                      <input id="p-price" name="price" type="number" min="0" inputMode="numeric" value={formData.price} onChange={handleChange} required className={inputClass} />
                    </FormField>
                    <FormField label="Stock" htmlFor="p-stock">
                      <input id="p-stock" name="stock" type="number" min="0" inputMode="numeric" value={formData.stock} onChange={handleChange} className={inputClass} />
                    </FormField>
                    <FormField label="Note (0-5)" htmlFor="p-rating">
                      <input id="p-rating" name="rating" type="number" step="0.1" min="0" max="5" inputMode="decimal" value={formData.rating} onChange={handleChange} className={inputClass} />
                    </FormField>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3 sm:items-end sm:gap-5">
                    <FormField label="Ancien prix barré (FCFA)" htmlFor="p-old-price">
                      <input
                        id="p-old-price"
                        name="oldPrice"
                        type="number"
                        min="0"
                        inputMode="numeric"
                        value={formData.oldPrice}
                        onChange={handleChange}
                        placeholder="Facultatif"
                        aria-describedby="p-old-price-help"
                        className={inputClass}
                      />
                    </FormField>
                    <p id="p-old-price-help" className="text-xs text-slate-500 sm:col-span-2 sm:pb-3">
                      {(() => {
                        const discount = getDiscount({ price: Number(formData.price) || 0, oldPrice: Number(formData.oldPrice) || 0 });
                        if (discount) return <>Le client verra <del>{discount.oldPrice.toLocaleString('fr-FR')} FCFA</del> → <strong className="text-rose-700">{(Number(formData.price) || 0).toLocaleString('fr-FR')} FCFA (-{discount.percent} %)</strong></>;
                        if (Number(formData.oldPrice) > 0) return <span className="text-amber-700">L'ancien prix doit être plus élevé que le prix actuel, sinon il n'est pas affiché.</span>;
                        return 'Pour une promotion : saisissez le prix d\'avant. Il s\'affichera barré avec le pourcentage de réduction. Laissez vide sinon.';
                      })()}
                    </p>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-paper px-4 py-3.5 transition-colors hover:border-slate-300">
                    <div>
                      <span className="text-sm font-semibold text-ink">Produit vedette</span>
                      <p className="text-xs text-slate-500">Afficher en page d'accueil</p>
                    </div>
                    <span className="relative inline-flex shrink-0 items-center">
                      <input name="featured" type="checkbox" checked={formData.featured} onChange={handleChange} className="peer sr-only" />
                      <span className="h-6 w-11 rounded-full bg-slate-300 transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2" />
                      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-paper px-4 py-3.5 transition-colors hover:border-slate-300">
                    <div>
                      <span className="text-sm font-semibold text-ink">Visible dans la boutique</span>
                      <p className="text-xs text-slate-500">Désactivez si le produit n'est plus disponible : il sera masqué sans être supprimé</p>
                    </div>
                    <span className="relative inline-flex shrink-0 items-center">
                      <input name="active" type="checkbox" checked={formData.active} onChange={handleChange} className="peer sr-only" />
                      <span className="h-6 w-11 rounded-full bg-slate-300 transition-colors peer-checked:bg-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2" />
                      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>
                </FormSection>

                <FormSection index="03" title="Photos du produit *" icon={<ImageIcon className="h-4 w-4" />}>
                  <LocalImagePicker selected={selectedImages} onChange={setSelectedImages} />
                  <p className="text-xs text-slate-500">Cliquez pour ouvrir votre ordinateur et choisir les photos du produit.</p>
                </FormSection>

                <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-line bg-paper/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:border-0 sm:bg-transparent sm:px-0 sm:py-0">
                  <button type="submit" className="btn btn-primary btn-lg w-full sm:w-auto">
                    <Plus className="h-5 w-5" />
                    {editingProduct ? 'Enregistrer les modifications' : 'Ajouter le produit'}
                  </button>
                  {editingProduct && (
                    <button type="button" onClick={resetForm} className="btn btn-outline btn-lg w-full sm:w-auto">
                      Annuler
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

const inputClass = 'field';

function StatCard({
  icon,
  label,
  value,
  sub,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div className={`flex flex-col p-4 sm:p-6 ${highlight ? 'bg-ink text-white' : 'bg-white text-ink'}`}>
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xs font-medium sm:text-sm ${highlight ? 'text-white/60' : 'text-slate-500'}`}>{label}</p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${highlight ? 'bg-brand text-white' : 'bg-brand-tint text-brand-deep'}`}>
          {icon}
        </span>
      </div>
      <p className="display mt-5 truncate text-[1.7rem] tabular-nums sm:text-[2.4rem]">{value}</p>
      <p className={`mt-1.5 font-mono text-[11px] ${highlight ? 'text-white/45' : 'text-slate-400'}`}>{sub}</p>
    </div>
  );
}

function MiniStat({ label, value, dot }: { label: string; value: number; dot: string }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-xs text-slate-500 sm:text-sm">
        <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
        {label}
      </p>
      <p className="wide mt-1 text-2xl font-bold text-ink tabular-nums">{value}</p>
    </div>
  );
}

function StockBadge({ stock, label }: { stock: number; label: string }) {
  const tone =
    stock === 0
      ? 'bg-rose-50 text-rose-700 ring-rose-200'
      : stock <= 5
        ? 'bg-amber-50 text-amber-700 ring-amber-200'
        : 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ring-1 ring-inset ${tone}`}>{label}</span>;
}

type VisibilityFilter = 'all' | 'visible' | 'hidden';

/** Produit visible dans la boutique (les anciens produits sans le champ restent visibles). */
const isProductActive = (product: Product) => product.active !== false;

function VisibilityToggle({ product, busy, onToggle }: { product: Product; busy: boolean; onToggle: () => void }) {
  const active = isProductActive(product);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={`${product.name} : ${active ? 'visible dans la boutique' : 'masqué de la boutique'}`}
      title={active ? 'Cliquer pour masquer de la boutique' : 'Cliquer pour réafficher dans la boutique'}
      onClick={onToggle}
      disabled={busy}
      className="group inline-flex items-center gap-2.5 rounded-full py-1 pr-1 text-sm font-medium disabled:cursor-wait disabled:opacity-60"
    >
      <span className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${active ? 'bg-emerald-600' : 'bg-slate-400'}`}>
        <span className={`absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${active ? 'translate-x-5' : ''}`} />
      </span>
      <span className={`inline-flex items-center gap-1 whitespace-nowrap ${active ? 'text-emerald-700' : 'text-slate-500'}`}>
        {active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
        {active ? 'Visible' : 'Masqué'}
      </span>
    </button>
  );
}

function RowActions({ onEdit, onDelete, vertical = false }: { onEdit: () => void; onDelete: () => void; vertical?: boolean }) {
  return (
    <div className={`flex justify-end gap-2 ${vertical ? 'flex-col' : ''}`}>
      <button
        type="button"
        onClick={onEdit}
        title="Modifier"
        aria-label="Modifier"
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-ink transition hover:border-ink/40"
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        title="Supprimer"
        aria-label="Supprimer"
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-100 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

function ChartCard({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex items-center gap-2">
        <BarChart3 className="h-4.5 w-4.5 text-brand-deep" />
        <h3 className="font-semibold text-ink">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function EmptyChart() {
  return <div className="flex h-[280px] items-center justify-center rounded-xl bg-paper text-sm text-slate-500">Aucune donnée disponible</div>;
}

function FormSection({ index, title, icon, children }: { index: string; title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
      <h3 className="mb-5 flex items-center gap-3 text-sm font-semibold text-ink">
        <span className="font-mono text-[11px] text-brand">{index}</span>
        {title}
        {icon && <span className="text-slate-400">{icon}</span>}
      </h3>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function FormField({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="field-label">
        {label}
      </label>
      {children}
    </div>
  );
}
