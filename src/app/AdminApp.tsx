import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { ADMIN_UNAUTHORIZED_EVENT, API_BASE_URL } from '../config/api';

export default function AdminApp() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionMessage, setSessionMessage] = useState('');
  const navigate = useNavigate();

  const handleLogin = () => {
    setSessionMessage('');
    setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, { method: 'POST', credentials: 'include' });
    } catch {
      // L'interface ferme la session locale même si le serveur est momentanément inaccessible.
    } finally {
      setIsAuthenticated(false);
      navigate('/');
    }
  };

  // Session refusée par le serveur (jeton expiré / invalide) : retour à l'écran de connexion
  useEffect(() => {
    const onUnauthorized = () => {
      setIsAuthenticated(false);
      setSessionMessage('Votre session a expiré. Veuillez vous reconnecter.');
    };
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  // Vérifie au chargement que le cookie de session est toujours valide
  useEffect(() => {
    // Supprime les anciens jetons issus de la version qui les stockait côté navigateur.
    localStorage.removeItem('adminToken');
    let cancelled = false;
    fetch(`${API_BASE_URL}/api/auth/verify`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled) {
          setIsAuthenticated(Boolean(data?.valid));
          setCheckingSession(false);
        }
      })
      .catch(() => {
        if (!cancelled) setCheckingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (checkingSession) {
    return <main className="grid min-h-dvh place-items-center text-sm text-slate-500">Vérification de la session…</main>;
  }
  if (!isAuthenticated) {
    return <LoginPage onLogin={handleLogin} notice={sessionMessage} />;
  }

  return <AdminDashboard onLogout={handleLogout} />;
}
