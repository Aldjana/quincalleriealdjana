import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { ADMIN_UNAUTHORIZED_EVENT, API_BASE_URL } from '../config/api';

export default function AdminApp() {
  const [adminToken, setAdminToken] = useState<string | null>(localStorage.getItem('adminToken'));
  const [sessionMessage, setSessionMessage] = useState('');
  const navigate = useNavigate();

  const handleLogin = (token: string) => {
    setSessionMessage('');
    setAdminToken(token);
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    setAdminToken(null);
    navigate('/');
  };

  // Session refusée par le serveur (jeton expiré / invalide) : retour à l'écran de connexion
  useEffect(() => {
    const onUnauthorized = () => {
      localStorage.removeItem('adminToken');
      setAdminToken(null);
      setSessionMessage('Votre session a expiré. Veuillez vous reconnecter.');
    };
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  // Vérifie au chargement que le jeton enregistré est toujours valide
  useEffect(() => {
    if (!adminToken) return;
    let cancelled = false;
    fetch(`${API_BASE_URL}/api/auth/verify`, { headers: { Authorization: `Bearer ${adminToken}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && data.valid === false) window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT));
      })
      .catch(() => {
        /* serveur injoignable : on ne déconnecte pas, les actions afficheront leur propre erreur */
      });
    return () => {
      cancelled = true;
    };
  }, [adminToken]);

  if (!adminToken) {
    return <LoginPage onLogin={handleLogin} notice={sessionMessage} />;
  }

  return <AdminDashboard onLogout={handleLogout} />;
}
