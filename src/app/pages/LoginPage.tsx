import { useState } from 'react';
import { Lock, Mail, ShieldCheck, ArrowLeft, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo, BrandMark } from '../components/ui/BrandMark';
import { API_BASE_URL } from '../../config/api';
import { usePageTitle } from '../hooks/usePageTitle';

interface LoginPageProps {
  onLogin: (token: string) => void;
  /** Message informatif (ex. : session expirée) */
  notice?: string;
}

export const LoginPage = ({ onLogin, notice = '' }: LoginPageProps) => {
  usePageTitle('Administration');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (data.success && data.token) {
        localStorage.setItem('adminToken', data.token);
        onLogin(data.token);
      } else {
        setError(data.message || 'Email ou mot de passe incorrect');
      }
    } catch (err) {
      setError('Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-dvh w-full bg-paper lg:grid-cols-2">
      {/* Panneau de marque */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-white lg:flex xl:p-16">
        <div className="grain pointer-events-none absolute inset-0" />
        <p className="relative font-mono text-[11px] tracking-[0.22em] text-white/45 uppercase">
          Quincaillerie <span className="text-white">Aldjana</span>
        </p>
        <div className="relative">
          <BrandLogo className="mb-10 h-32 w-32 ring-white/15 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.8)]" />
          <p className="eyebrow text-brand-light">Espace sécurisé</p>
          <p className="display mt-5 text-[3.6rem] xl:text-[4.4rem]">
            Gérez votre
            <br />
            <span className="text-white/40">catalogue.</span>
          </p>
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-white/55">
            Produits, stocks et statistiques de la Quincaillerie Aldjana, réunis dans un seul tableau de bord.
          </p>
        </div>
        <div className="relative">
          <div className="ruler text-white/15" />
          <p className="mt-4 font-mono text-[11px] tracking-[0.2em] text-white/35 uppercase">Administration · Dakar</p>
        </div>
      </div>

      {/* Formulaire */}
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-slate-500 transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la boutique
        </Link>

        <div className="mx-auto flex w-full max-w-sm flex-1 animate-rise flex-col justify-center py-10">
          <div className="lg:hidden">
            <BrandMark tone="light" size="md" showTagline={false} />
          </div>

          <p className="eyebrow mt-10 text-brand-deep lg:mt-0">Espace sécurisé</p>
          <h1 className="display mt-3 text-[2.6rem] text-ink">Administration</h1>
          <p className="mt-2 text-sm text-slate-500">Quincaillerie Aldjana</p>

          <form onSubmit={handleSubmit} className="mt-10 space-y-5">
            {notice && !error && (
              <div role="status" className="flex animate-pop items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm font-medium text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {notice}
              </div>
            )}

            {error && (
              <div role="alert" className="flex animate-pop items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="field-label">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="username"
                  className="field pl-11"
                  placeholder="vous@exemple.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="field-label">Mot de passe</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="field pr-12 pl-11"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-sand hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-ink btn-lg w-full">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
              {loading ? 'Connexion...' : 'Accéder au dashboard'}
            </button>
          </form>

          <p className="mt-10 text-center text-xs text-slate-500">
            Accès réservé aux administrateurs — URL : <span className="font-mono text-slate-500">/admin</span>
          </p>
        </div>
      </div>
    </main>
  );
};
