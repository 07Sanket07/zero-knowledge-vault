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
} from 'lucide-react';
import { navigate } from '@/lib/router';
import { accessController } from '@/lib/accessControl';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui';

interface NavItem {
  label: string;
  route: Parameters<typeof navigate>[0];
  icon: typeof LayoutDashboard;
}

export function Header() {
  const { session, role, signOut } = useAuth();
  const isAdmin = accessController.isAdmin(session?.user.email, role);
  const isInvestigator = accessController.isInvestigator(session?.user.email, role);
  const homeRoute = accessController.getHomeRoute(session?.user.email, role);

  const NAV_ITEMS: NavItem[] = isAdmin
    ? [
        { label: 'Admin Dashboard', route: { name: 'dashboard' }, icon: LayoutDashboard },
        { label: 'Investigator', route: { name: 'investigator' }, icon: Search },
        { label: 'Audit Trail', route: { name: 'audit' }, icon: FileClock },
      ]
    : isInvestigator
    ? [
        { label: 'Investigator', route: { name: 'investigator' }, icon: Search },
        { label: 'Audit Trail', route: { name: 'audit' }, icon: FileClock },
      ]
    : [{ label: 'Encrypt & Decrypt', route: { name: 'upload' }, icon: Upload }];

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
              <div className="text-sm font-semibold text-ink-100 leading-tight">Forensic Vault</div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-ink-500 leading-tight">
                Zero-Knowledge
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={() => navigate(item.route)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-ink-300 hover:text-ink-100 hover:bg-ink-800/60 transition-colors"
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-3">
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
                      <div className="text-xs text-ink-500">Role</div>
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
                      <User className="w-4 h-4" /> Profile
                    </button>
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-danger-300 hover:bg-danger-950/40 transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> Sign out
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
                  key={item.label}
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
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
