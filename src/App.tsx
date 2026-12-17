import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { useRoute, navigate } from '@/lib/router';
import { accessController } from '@/lib/accessControl';
import { Header } from '@/components/Header';
import { CryptoIntro } from '@/components/CryptoIntro';
import { LoadingScreen } from '@/components/ui';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { VaultToolPage } from '@/pages/VaultToolPage';
import { EvidenceDetailPage } from '@/pages/EvidenceDetailPage';
import { VerifyPage } from '@/pages/VerifyPage';
import { InvestigatorPage } from '@/pages/InvestigatorPage';
import { AuditPage } from '@/pages/AuditPage';
import { ProfilePage } from '@/pages/ProfilePage';

const PROTECTED = new Set([
  'dashboard',
  'upload',
  'evidence',
  'verify',
  'investigator',
  'audit',
  'audit-evidence',
  'profile',
]);
const PUBLIC_ONLY = new Set(['login', 'register']);

function Router() {
  const { session, role, loading } = useAuth();
  const route = useRoute();
  const [showIntro, setShowIntro] = useState(true);
  const isAdmin = accessController.isAdmin(session?.user.email, role);
  const isStaff = accessController.isForensicStaff(session?.user.email, role);
  const homeRoute = accessController.getHomeRoute(session?.user.email, role);

  useEffect(() => {
    if (loading) return;
    if (PROTECTED.has(route.name) && !session) {
      navigate({ name: 'login' });
      return;
    }
    if (session && PUBLIC_ONLY.has(route.name)) {
      navigate({ name: homeRoute });
      return;
    }
    if (session && !accessController.canAccessRoute(route.name, session.user.email, role)) {
      navigate({ name: homeRoute });
    }
  }, [route, session, role, homeRoute, loading]);

  if (loading) {
    return <LoadingScreen message="Starting secure session…" />;
  }

  if (!session && route.name === 'landing' && showIntro) {
    return <CryptoIntro onEnter={() => setShowIntro(false)} />;
  }

  const isAuthedArea = PROTECTED.has(route.name) && session;

  let page;
  switch (route.name) {
    case 'landing':
      page = <LandingPage />;
      break;
    case 'login':
      page = <LoginPage />;
      break;
    case 'register':
      page = <RegisterPage />;
      break;
    case 'dashboard':
      page = isAdmin ? <DashboardPage /> : isStaff ? <InvestigatorPage /> : <VaultToolPage />;
      break;
    case 'upload':
      page = !isStaff ? <VaultToolPage /> : isAdmin ? <DashboardPage /> : <InvestigatorPage />;
      break;
    case 'evidence':
      page = isStaff ? <EvidenceDetailPage /> : <VaultToolPage />;
      break;
    case 'verify':
      page = isStaff ? <VerifyPage /> : <VaultToolPage />;
      break;
    case 'investigator':
      page = isStaff ? <InvestigatorPage /> : <VaultToolPage />;
      break;
    case 'audit':
    case 'audit-evidence':
      page = isStaff ? <AuditPage /> : <VaultToolPage />;
      break;
    case 'profile':
      page = <ProfilePage />;
      break;
    default:
      page = <LandingPage />;
  }

  return (
    <div className="min-h-screen">
      {isAuthedArea && <Header />}
      <main>{page}</main>
    </div>
  );
}

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
      <ToastProvider>
        <Router />
      </ToastProvider>
    </AuthProvider>
    </PreferencesProvider>
  );
}
