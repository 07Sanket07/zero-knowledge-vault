import { useState } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  Upload,
  Search,
  FileClock,
  User,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Sun,
  Moon,
  Languages,
} from 'lucide-react';
import { navigate } from '@/lib/router';
import { accessController } from '@/lib/accessControl';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { Badge } from '@/components/ui';

interface NavItem {
  label: string;
  route: Parameters<typeof navigate>[0];
  icon: typeof LayoutDashboard;
}

export function Header() {
  const { session, role, signOut } = useAuth();
  const { theme, lang, toggleTheme, toggleLang, t } = usePreferences();
  const isAdmin = accessController.isAdmin(session?.user.email, role);
  const isInvestigator = accessController.isInvestigator(session?.user.email, role);
  const homeRoute = accessController.getHomeRoute(session?.user.email, role);

  const NAV_ITEMS: NavItem[] = isAdmin
    ? [
        { label: t('Admin Dashboard', '\u090f\u0921\u092e\u093f\u0928 \u0921\u0948\u0936\u092c\u094b\u0930\u094d\u0921'), route: { name: 'dashboard' }, icon: LayoutDashboard },
        { label: t('Investigator', '\u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e'), route: { name: 'investigator' }, icon: Search },
        { label: t('Audit Trail', '\u0911\u0921\u093f\u091f \u091f\u094d\u0930\u0947\u0932'), route: { name: 'audit' }, icon: FileClock },
      ]
    : isInvestigator
    ? [
        { label: t('Investigator', '\u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e'), route: { name: 'investigator' }, icon: Search },
        { label: t('Audit Trail', '\u0911\u0921\u093f\u091f \u091f\u094d\u0930\u0947\u0932'), route: { name: 'audit' }, icon: FileClock },
      ]
    : [{ label: t('Encrypt & Decrypt', '\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0914\u0930 \u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f'), route: { name: 'upload' }, icon: Upload }];

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  if (!session) return null;

  const handleSignOut = async () => {
    await signOut();
    navigate({ name: 'landing' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink-800 bg-ink-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <button
            onClick={() => navigate({ name: homeRoute })}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-900/30 group-hover:shadow-primary-700/40 transition-shadow">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-sm font-semibold text-ink-100 leading-tight">
                {t('Forensic Vault', '\u092b\u093c\u0949\u0930\u0947\u0902\u0938\u093f\u0915 \u0935\u0949\u0932\u094d\u091f')}
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-ink-500 leading-tight">
                {t('Zero-Knowledge', '\u091c\u093c\u0940\u0930\u094b-\u0928\u0949\u0932\u0947\u091c')}
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.route.name}
                  onClick={() => navigate(item.route)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-ink-300 hover:text-ink-100 hover:bg-ink-800/60 transition-colors"
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            {/* Language Toggle */}
            <button
              onClick={toggleLang}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-ink-700 bg-ink-800/70 text-xs font-medium text-ink-200 hover:border-accent-400 transition-colors"
              title={t("Switch Language (English / Hindi)", "\u092d\u093e\u0937\u093e \u092c\u0926\u0932\u0947\u0902 (\u0905\u0902\u0917\u094d\u0930\u0947\u091c\u0940 / \u0939\u093f\u0902\u0926\u0940)")}
            >
              <Languages className="w-3.5 h-3.5 text-accent-400" />
              <span>{lang === 'en' ? '\u0939\u093f\u0902' : 'EN'}</span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-ink-700 bg-ink-800/70 text-ink-200 hover:border-accent-400 transition-colors"
              title={theme === 'dark' ? t('Switch to Light Mode', '\u0932\u093e\u0907\u091f \u092e\u094b\u0921 \u092e\u0947\u0902 \u092c\u0926\u0932\u0947\u0902') : t('Switch to Dark Mode', '\u0921\u093e\u0930\u094d\u0915 \u092e\u094b\u0921 \u092e\u0947\u0902 \u092c\u0926\u0932\u0947\u0902')}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-sky-600" />
              )}
            </button>

            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-ink-800/60 transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-ink-800 border border-ink-700 flex items-center justify-center">
                  <User className="w-4 h-4 text-ink-400" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-medium text-ink-200 leading-tight">
                    {session.profile?.display_name ?? session.user.email}
                  </div>
                  <div className="text-[10px] text-ink-500 leading-tight">{session.user.email}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-ink-500" />
              </button>

              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 rounded-lg border border-ink-800 bg-ink-900 shadow-xl z-20 overflow-hidden">
                    <div className="px-3 py-2 border-b border-ink-800">
                      <div className="text-xs text-ink-500">{t('Role', '\u092d\u0942\u092e\u093f\u0915\u093e')}</div>
                      <div className="mt-1">
                        <Badge variant={role === 'investigator' || role === 'admin' ? 'info' : 'neutral'}>
                          {role ?? 'unknown'}
                        </Badge>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate({ name: 'profile' });
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-ink-300 hover:bg-ink-800 hover:text-ink-100 transition-colors"
                    >
                      <User className="w-4 h-4" /> {t('Profile', '\u092a\u094d\u0930\u094b\u092b\u093c\u093e\u0907\u0932')}
                    </button>
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-danger-300 hover:bg-danger-950/40 transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> {t('Sign out', '\u0938\u093e\u0907\u0928 \u0906\u0909\u091f')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            className="md:hidden p-2 rounded-lg hover:bg-ink-800/60 text-ink-300"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden pb-4 space-y-1 border-t border-ink-800 pt-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.route.name}
                  onClick={() => {
                    navigate(item.route);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-ink-300 hover:bg-ink-800/60"
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
            <div className="flex items-center gap-2 px-3 pt-2">
              <button
                onClick={toggleLang}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-ink-700 bg-ink-800/70 text-xs font-medium text-ink-200"
              >
                <Languages className="w-3.5 h-3.5" />
                {lang === 'en' ? '\u0939\u093f\u0928\u094d\u0926\u0940 \u092e\u0947\u0902 \u092c\u0926\u0932\u0947\u0902' : 'Switch to English'}
              </button>
              <button
                onClick={toggleTheme}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-ink-700 bg-ink-800/70 text-xs font-medium text-ink-200"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>
            <div className="px-3 py-2 mt-2 border-t border-ink-800 flex items-center justify-between">
              <span className="text-xs text-ink-500">{session.user.email}</span>
              <Badge variant={role === 'investigator' || role === 'admin' ? 'info' : 'neutral'}>
                {role ?? 'unknown'}
              </Badge>
            </div>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-danger-300 hover:bg-danger-950/40"
            >
              <LogOut className="w-4 h-4" /> {t('Sign out', '\u0938\u093e\u0907\u0928 \u0906\u0909\u091f')}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
