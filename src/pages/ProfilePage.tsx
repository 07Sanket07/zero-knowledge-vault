import { User as UserIcon, ShieldCheck, KeyRound, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui';

export function ProfilePage() {
  const { session } = useAuth();
  if (!session) return null;
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-semibold text-ink-100 mb-1">Profile</h1>
      <p className="text-sm text-ink-500 mb-8">Account and role information.</p>

      <div className="card p-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-ink-800 border border-ink-700 flex items-center justify-center text-ink-400">
            <UserIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="text-lg font-medium text-ink-100">
              {session.profile?.display_name ?? 'Unnamed'}
            </div>
            <div className="text-sm text-ink-500">{session.user.email}</div>
          </div>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-4 h-4 text-primary-400" />
          <h2 className="text-sm font-medium text-ink-200">Role</h2>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={session.profile?.role === 'investigator' || session.profile?.role === 'admin' ? 'info' : 'neutral'}>
            {session.profile?.role ?? 'user'}
          </Badge>
          <span className="text-xs text-ink-500">
            Role is a protected field. It can only be changed by an administrator; you cannot escalate your own role.
          </span>
        </div>
      </div>

      <div className="card p-6 border-warning-800/40 bg-warning-950/10">
        <div className="flex items-center gap-2 mb-3">
          <KeyRound className="w-4 h-4 text-warning-400" />
          <h2 className="text-sm font-medium text-warning-200">Passphrase safety</h2>
        </div>
        <div className="flex gap-2.5 text-sm text-ink-300">
          <AlertTriangle className="w-4 h-4 text-warning-500 mt-0.5 flex-shrink-0" />
          <p className="leading-relaxed">
            Your evidence encryption passphrase is separate from your account password and is never sent to
            the server. If you lose it, encrypted evidence cannot be recovered by anyone — including the
            project administrators.
          </p>
        </div>
      </div>
    </div>
  );
}
