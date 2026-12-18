import { useState } from 'react';
import { Sun, Moon, Languages } from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import { ShieldCheck, ArrowLeft, Mail, Lock } from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ErrorBanner } from '@/components/ui';

export function LoginPage() {
  const { theme, lang, toggleTheme, toggleLang } = usePreferences();
  const { signIn } = useAuth();
  const { notify } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error } = await signIn(email.trim(), password);
    setSubmitting(false);
    if (error) {
      setError(error);
      return;
    }
    notify('success', 'Signed in. Welcome back.');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleLang}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink-700 bg-ink-900/90 backdrop-blur text-xs font-medium text-ink-200 hover:border-accent-400 transition-colors shadow-lg"
          title="Switch Language (English / Hindi)"
        >
          <Languages className="w-3.5 h-3.5 text-accent-400" />
          <span>{lang === "en" ? "हिं" : "EN"}</span>
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-lg border border-ink-700 bg-ink-900/90 backdrop-blur text-ink-200 hover:border-accent-400 transition-colors shadow-lg"
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-sky-600" />
          )}
        </button>
      </div>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <button
            onClick={() => navigate({ name: 'landing' })}
            className="flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-200 mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to home
          </button>

          <div className="card p-8">
            <div className="flex flex-col items-center text-center mb-8">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-900/30 mb-4">
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-semibold text-ink-100">Sign in to the vault</h1>
              <p className="text-sm text-ink-500 mt-1">Access your encrypted evidence records</p>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="label" htmlFor="email">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="input pl-11"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    className="input pl-11"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              {error && <ErrorBanner message={error} />}
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="text-center text-sm text-ink-500 mt-6">
              No account?{' '}
              <button onClick={() => navigate({ name: 'register' })} className="text-primary-400 hover:text-primary-300 font-medium">
                Create one
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
