import { usePreferences } from "@/context/PreferencesContext";
import { useState } from 'react';
import { ShieldCheck, ArrowLeft, Mail, Lock, User as UserIcon } from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ErrorBanner } from '@/components/ui';

export function RegisterPage() {
  const { lang } = usePreferences();
  const { signUp } = useAuth();
  const { notify } = useToast();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 10) {
      setError('Password must be at least 10 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const { error } = await signUp(email.trim(), password, displayName.trim());
    setSubmitting(false);
    if (error) {
      setError(error);
      return;
    }
    notify('success', 'Account created. You are now signed in.');
    navigate({ name: 'upload' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <button
            onClick={() => navigate({ name: 'landing' })}
            className="flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-200 mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> {lang === 'hi' ? '\u0939\u094b\u092e \u092a\u0930 \u0935\u093e\u092a\u0938 \u091c\u093e\u090f\u0902' : 'Back to home'}
          </button>

          <div className="card p-8">
            <div className="flex flex-col items-center text-center mb-8">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-900/30 mb-4">
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-semibold text-ink-100">{lang === 'hi' ? '\u0905\u092a\u0928\u093e \u0916\u093e\u0924\u093e \u092c\u0928\u093e\u090f\u0902' : 'Create your account'}</h1>
              <p className="text-sm text-ink-500 mt-1">{lang === 'hi' ? '\u0928\u090f \u0916\u093e\u0924\u0947 \u092e\u093e\u0928\u0915 \u0909\u092a\u092f\u094b\u0917\u0915\u0930\u094d\u0924\u093e \u0915\u0947 \u0930\u0942\u092a \u092e\u0947\u0902 \u092a\u0902\u091c\u0940\u0915\u0943\u0924 \u0939\u094b\u0924\u0947 \u0939\u0948\u0902' : 'New accounts register as a standard user'}</p>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="label" htmlFor="displayName">{lang === 'hi' ? '\u092a\u094d\u0930\u0926\u0930\u094d\u0936\u0928 \u0928\u093e\u092e' : 'Display name'}</label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
                  <input
                    id="displayName"
                    type="text"
                    required
                    className="input pl-11"
                    placeholder={lang === 'hi' ? '\u0906\u092a\u0915\u093e \u0928\u093e\u092e' : 'Your name'}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="email">{lang === 'hi' ? '\u0908\u092e\u0947\u0932' : 'Email'}</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="input pl-11"
                    placeholder={lang === 'hi' ? 'you@example.com' : 'you@example.com'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="password">{lang === 'hi' ? '\u092a\u093e\u0938\u0935\u0930\u094d\u0921' : 'Password'}</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
                  <input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    className="input pl-11"
                    placeholder={lang === 'hi' ? '\u0915\u092e \u0938\u0947 \u0915\u092e 10 \u0905\u0915\u094d\u0937\u0930' : 'At least 10 characters'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="confirm">{lang === 'hi' ? '\u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0915\u0940 \u092a\u0941\u0937\u094d\u091f\u093f \u0915\u0930\u0947\u0902' : 'Confirm password'}</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
                  <input
                    id="confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    className="input pl-11"
                    placeholder={lang === 'hi' ? '\u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0926\u094b\u0939\u0930\u093e\u090f\u0902' : 'Repeat password'}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
              </div>
              {error && <ErrorBanner message={error} />}
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Creating account…' : 'Create account'}
              </button>
            </form>

            <p className="text-center text-sm text-ink-500 mt-6">
              Already have an account?{' '}
              <button onClick={() => navigate({ name: 'login' })} className="text-primary-400 hover:text-primary-300 font-medium">
                Sign in
              </button>
            </p>

            <p className="text-xs text-ink-600 mt-4 text-center leading-relaxed">
              Your passphrase for evidence encryption is separate from this password and is never sent to
              the server. If you lose it, encrypted evidence cannot be recovered.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
