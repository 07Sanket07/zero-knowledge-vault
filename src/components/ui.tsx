import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export function Spinner({ className = '' }: { className?: string }) {
  return <Loader2 className={`w-5 h-5 animate-spin ${className}`} />;
}

export function LoadingScreen({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-ink-400">
      <Spinner className="w-8 h-8 text-primary-500" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4">
      <div className="w-14 h-14 rounded-full bg-ink-800 flex items-center justify-center text-ink-500 mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-medium text-ink-100 mb-1">{title}</h3>
      <p className="text-sm text-ink-400 max-w-md mb-4">{description}</p>
      {action}
    </div>
  );
}

export function Badge({
  children,
  variant = 'neutral',
}: {
  children: ReactNode;
  variant?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}) {
  const styles = {
    neutral: 'bg-ink-800 text-ink-300 border border-ink-700',
    success: 'bg-primary-950 text-primary-300 border border-primary-800',
    warning: 'bg-warning-950 text-warning-300 border border-warning-800',
    danger: 'bg-danger-950 text-danger-300 border border-danger-800',
    info: 'bg-accent-950 text-accent-300 border border-accent-800',
  };
  return <span className={`badge ${styles[variant]}`}>{children}</span>;
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-danger-800 bg-danger-950/60 px-4 py-3 text-sm text-danger-200">
      {message}
    </div>
  );
}

export function StatusDot({ status }: { status: 'online' | 'offline' | 'pending' }) {
  const colors = {
    online: 'bg-primary-400 shadow-primary-400/50',
    offline: 'bg-ink-500',
    pending: 'bg-warning-400 shadow-warning-400/50',
  };
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full shadow-glow ${colors[status]}`}
      aria-hidden
    />
  );
}
