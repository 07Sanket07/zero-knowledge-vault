import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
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

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Route ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="card max-w-lg w-full p-6 space-y-4">
            <h1 className="text-lg font-semibold text-ink-100">Something went wrong</h1>
            <p className="text-sm text-ink-400 font-mono break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-accent-600 text-white text-sm hover:bg-accent-500"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
      <ToastProvider>
        <ErrorBoundary>
          <Router />
        </ErrorBoundary>
      </ToastProvider>
    </AuthProvider>
    </PreferencesProvider>
  );
}
