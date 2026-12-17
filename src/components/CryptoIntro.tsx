import { useEffect, useState } from 'react';
import { Lock, Image as ImageIcon, KeyRound, ArrowRight, ShieldCheck } from 'lucide-react';

interface CryptoIntroProps {
  onEnter: () => void;
}

const SAMPLE_CIPHER = [
  '9f86d081884c7d659a2feaa0c55ad015',
  'a3bf4f1b2b0b822cd15d6c15b0f00a08',
  'e3b0c44298fc1c149afbf4c8996fb924',
  '27ae41e4649b934ca495991b7852b855',
  '7c4a8d09ca3762af61e59520943dc264',
  '94f8941b22026c8c3a5d1c6b77f80a1e',
];

export function CryptoIntro({ onEnter }: CryptoIntroProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [cipherLines, setCipherLines] = useState(SAMPLE_CIPHER);

  // Automatically cycle through the 3 visual stages for non-tech viewers
  useEffect(() => {
    const timer = setInterval(() => {
      setStep((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  // Scramble hex digits slightly while in the "Ciphertext" stage
  useEffect(() => {
    if (step !== 2) return;
    const chars = '0123456789abcdef';
    const scramble = setInterval(() => {
      setCipherLines((prev) =>
        prev.map((line) =>
          line
            .split('')
            .map((ch) => (Math.random() < 0.12 ? chars[Math.floor(Math.random() * chars.length)] : ch))
            .join('')
        )
      );
    }, 180);
    return () => clearInterval(scramble);
  }, [step]);

  return (
    <div
      onClick={onEnter}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onEnter();
      }}
      className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col items-center justify-center px-6 py-12 cursor-pointer select-none relative overflow-hidden"
    >
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(16,185,129,0.12),transparent_60%)]" />

      <div className="relative z-10 max-w-4xl w-full flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-300 mb-6">
          <ShieldCheck className="w-4 h-4" />
          Zero-Knowledge Forensic Vault • Visual Demo
        </div>

        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4">
          How Encryption Protects Your Photo
        </h1>
        <p className="text-sm sm:text-base text-slate-400 max-w-2xl mb-10">
          Before your file ever leaves your device, it is locked with a secret key and scrambled into unreadable ciphertext.
          Even the server cannot see what is inside.
        </p>

        {/* 3-Stage Visual Pipeline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full items-center mb-10">
          {/* Stage 1: Normal Photo */}
          <div
            className={`rounded-2xl border p-6 transition-all duration-500 ${
              step === 0
                ? 'border-cyan-400/70 bg-slate-900 shadow-lg shadow-cyan-500/10 scale-[1.03]'
                : 'border-slate-800 bg-slate-900/50 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">1. Normal Photo</span>
              <ImageIcon className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="h-32 rounded-xl bg-gradient-to-br from-sky-500/30 via-indigo-500/20 to-emerald-500/30 border border-slate-700 flex flex-col items-center justify-center relative overflow-hidden">
              <div className="w-10 h-10 rounded-full bg-amber-300/80 absolute top-4 right-6 shadow-md" />
              <div className="w-0 h-0 border-l-[36px] border-l-transparent border-r-[36px] border-r-transparent border-b-[52px] border-b-emerald-600/80 translate-y-6 -translate-x-4" />
              <div className="w-0 h-0 border-l-[42px] border-l-transparent border-r-[42px] border-r-transparent border-b-[64px] border-b-slate-700/90 translate-y-2 translate-x-6 absolute" />
              <span className="relative z-10 text-xs font-medium bg-slate-950/70 px-2.5 py-1 rounded-md text-slate-200 mt-16">
                evidence_photo.jpg
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-4">Readable by anyone who gets the file.</p>
          </div>

          {/* Stage 2: AES-256 Key Locking */}
          <div
            className={`rounded-2xl border p-6 transition-all duration-500 ${
              step === 1
                ? 'border-amber-400/70 bg-slate-900 shadow-lg shadow-amber-500/10 scale-[1.03]'
                : 'border-slate-800 bg-slate-900/50 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">2. Secret Key</span>
              <KeyRound className="w-5 h-5 text-amber-400" />
            </div>
            <div className="h-32 rounded-xl bg-slate-950 border border-amber-500/30 flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/40 flex items-center justify-center">
                <Lock className={`w-6 h-6 text-amber-400 transition-transform duration-500 ${step === 1 ? 'scale-110' : ''}`} />
              </div>
              <div className="text-[11px] font-mono text-amber-300 bg-amber-500/10 px-3 py-1 rounded-full">
                AES-256-GCM Encryption
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-4">Your password locks the pixels mathematically inside your browser.</p>
          </div>

          {/* Stage 3: Ciphertext */}
          <div
            className={`rounded-2xl border p-6 transition-all duration-500 ${
              step === 2
                ? 'border-emerald-400/70 bg-slate-900 shadow-lg shadow-emerald-500/10 scale-[1.03]'
                : 'border-slate-800 bg-slate-900/50 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">3. Ciphertext</span>
              <Lock className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="h-32 rounded-xl bg-slate-950 border border-emerald-500/30 p-3 font-mono text-[10px] leading-relaxed text-emerald-400/90 overflow-hidden flex flex-col justify-center text-left">
              {cipherLines.map((line, i) => (
                <div key={i} className="truncate">
                  {line}
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-4">Looks like random noise. Only the right key can turn it back.</p>
          </div>
        </div>

        {/* Click anywhere prompt */}
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-6 py-3 text-sm transition-colors shadow-lg shadow-emerald-500/20">
          Click anywhere to open Login
          <ArrowRight className="w-4 h-4" />
        </div>
        <p className="text-xs text-slate-500 mt-3">Tap or click anywhere on the screen to continue</p>
      </div>
    </div>
  );
}
