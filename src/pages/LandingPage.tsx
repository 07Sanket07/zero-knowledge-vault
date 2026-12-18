import { ShieldCheck, Lock, FileClock, Search, Fingerprint, ArrowRight, CheckCircle2 } from 'lucide-react';
import { navigate } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { accessController } from '@/lib/accessControl';

const FEATURES = [
  {
    icon: Lock,
    title: 'Browser-side AES-256-GCM encryption',
    body: 'Files are encrypted in your browser before upload. The passphrase never leaves your device, and plaintext is never sent to the server.',
  },
  {
    icon: Fingerprint,
    title: 'SHA-256 integrity verification',
    body: 'Both the original file and the encrypted blob are hashed. Decryption verifies the GCM authentication tag and the original hash before anything is shown.',
  },
  {
    icon: FileClock,
    title: 'Chain-of-custody audit trail',
    body: 'Every event — receipt, upload, access, export — is recorded with a server timestamp and linked to the previous event for tamper detection.',
  },
  {
    icon: Search,
    title: 'Authorized investigator access',
    body: 'Investigators see only evidence explicitly assigned to them. Access is enforced by database row-level security, not just the UI.',
  },
];

const LIMITATIONS = [
  'Database controls are not true tamper-evidence against privileged administrators.',
  'IP capture reflects the observed connection IP; VPNs and proxies can mask the origin.',
  'GPS coordinates are client-reported and unverified; denied or failed collection is recorded explicitly.',
  'Server timestamps prove receipt time only, not when an event truly occurred.',
  'Metadata is visible to the server, so this is not a complete zero-knowledge system — file contents are.',
];

export function LandingPage() {
  const { session, role } = useAuth();
  const homeRoute = accessController.getHomeRoute(session?.user.email, role);

  return (
    <div className="min-h-screen">
      <header className="border-b border-ink-800/60 bg-ink-950/60 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-900/30">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold text-ink-100 leading-tight">Zero-Knowledge Forensic Vault</div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-ink-500 leading-tight">
                Zero-Knowledge Custody
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {session ? (
              <button onClick={() => navigate({ name: homeRoute })} className="btn-primary">
                Open Vault <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button onClick={() => navigate({ name: 'login' })} className="btn-secondary">
                  Sign in
                </button>
                <button onClick={() => navigate({ name: 'register' })} className="btn-primary">
                  Get started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern bg-[size:40px_40px] opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ink-950/80 to-ink-950" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary-800 bg-primary-950/40 px-3 py-1 text-xs font-mono text-primary-300 mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-pulse-slow" />
              CYBERSECURITY RESEARCH PROTOTYPE
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-ink-100 leading-[1.1] tracking-tight">
              Secure evidence handling with{' '}
              <span className="bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">
                zero-knowledge encryption
              </span>
            </h1>
            <p className="mt-6 text-lg text-ink-400 leading-relaxed max-w-2xl">
              A transparent forensic vault that encrypts evidence in your browser before it ever touches
              the server, records a verifiable chain of custody, and grants investigator access only when
              explicitly authorized. Built as an academic research project — with its limitations stated
              honestly.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => navigate({ name: 'register' })} className="btn-primary text-base px-6 py-3">
                Create an account <ArrowRight className="w-5 h-5" />
              </button>
              <button onClick={() => navigate({ name: 'login' })} className="btn-secondary text-base px-6 py-3">
                I have an account
              </button>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary-500" /> AES-256-GCM
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary-500" /> PBKDF2 / SHA-256
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary-500" /> Row-Level Security
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary-500" /> Signed audit checkpoints
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="card hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-500/15 hover:border-emerald-500/40 p-6 hover:border-ink-700 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-ink-800 border border-ink-700 flex items-center justify-center text-primary-400 mb-4">
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-medium text-ink-100 mb-2">{f.title}</h3>
              <p className="text-sm text-ink-400 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="card hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-500/15 hover:border-emerald-500/40 p-6 sm:p-8 border-warning-800/40 bg-warning-950/10">
          <h2 className="text-lg font-semibold text-warning-200 mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-warning-400" /> Stated limitations
          </h2>
          <ul className="space-y-2.5">
            {LIMITATIONS.map((l) => (
              <li key={l} className="flex gap-2.5 text-sm text-ink-300">
                <span className="text-warning-500 mt-0.5">—</span>
                <span className="leading-relaxed">{l}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-ink-500 leading-relaxed">
            This is a research prototype for an academic competition. It does not claim zero
            vulnerabilities, legal admissibility, or compliance with Section 63 of the Bharatiya Sakshya
            Adhiniyam. Generated reports are research artifacts, not legal evidence.
          </p>
        </div>
      </section>

      <footer className="border-t border-ink-800/60 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-sm text-ink-500 flex flex-col sm:flex-row justify-between gap-4">
          <span>Zero-Knowledge Forensic Vault</span>
          <span className="font-mono text-xs">Web Crypto API · Supabase · React</span>
        </div>
      </footer>
    </div>
  );
}
