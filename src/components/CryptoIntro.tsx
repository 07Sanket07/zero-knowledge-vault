import { useEffect, useState } from 'react';
import { Lock, ArrowRight, Disc3 } from 'lucide-react';

interface CryptoIntroProps {
  onEnter: () => void;
}

const TOTAL_LINES = 14;
const HEX_CHARS = '0123456789abcdef';

function generateHexLine(seed: number): string {
  let line = '';
  for (let i = 0; i < 34; i++) {
    const idx = (seed * 17 + i * 31 + Math.floor(Math.random() * 16)) % HEX_CHARS.length;
    line += HEX_CHARS[idx];
  }
  return line;
}

export function CryptoIntro({ onEnter }: CryptoIntroProps) {
  // activeLine runs from 0 -> TOTAL_LINES (0% to 100% top-to-bottom)
  const [activeLine, setActiveLine] = useState(0);
  const [cipherLines, setCipherLines] = useState<string[]>(() =>
    Array.from({ length: TOTAL_LINES }, (_, i) => generateHexLine(i + 1))
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveLine((prev) => {
        if (prev >= TOTAL_LINES) {
          // Regenerate fresh hex noise on each new loop
          setCipherLines(Array.from({ length: TOTAL_LINES }, (_, i) => generateHexLine(i + Date.now())));
          return 0;
        }
        return prev + 1;
      });
    }, 320);
    return () => clearInterval(timer);
  }, []);

  const progressPct = Math.min(100, Math.round((activeLine / TOTAL_LINES) * 100));

  return (
    <div
      onClick={onEnter}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onEnter();
      }}
      className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col items-center justify-center px-4 sm:px-8 py-10 cursor-pointer select-none relative overflow-hidden"
    >
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(16,185,129,0.10),transparent_65%)]" />

      <div className="relative z-10 max-w-5xl w-full flex flex-col items-center">
        {/* Minimal Header */}
        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white mb-2 text-center">
          Zero-Knowledge Encryption
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mb-10 text-center">
          ID Document &rarr; Lock Disk &rarr; Unreadable Ciphertext
        </p>

        {/* Main 3-Part Visual Pipeline: Photo | Lock Disk | Ciphertext */}
        <div className="w-full grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-6 md:gap-4 mb-10">
          {/* LEFT: Real Photo with Top-to-Bottom Line Scanner */}
          <div className="flex flex-col items-center w-full">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400 mb-2">
              Original Document
            </span>
            <div className="relative w-full max-w-[340px] h-[280px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 shadow-2xl">
              <img
                src="/sample-aadhaar.jpg"
                alt="Sample Aadhaar Card"
                className="w-full h-full object-contain bg-slate-100 p-2"
              />

              {/* Dimmed overlay showing already-scanned / encrypted portion */}
              <div
                className="absolute top-0 left-0 right-0 bg-slate-950/60 backdrop-blur-[1.5px] transition-all duration-300 ease-linear border-b-2 border-cyan-400 shadow-[0_4px_20px_rgba(34,211,238,0.85)]"
                style={{ height: `${progressPct}%` }}
              />

              {/* Subtle filename tag */}
              <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-950/75 text-[11px] font-mono text-slate-200 border border-slate-700/80">
                aadhaar_sample.jpg
              </div>
              <div className="absolute bottom-2.5 right-2.5 px-2 py-1 rounded-md bg-cyan-500/20 text-[10px] font-mono text-cyan-300 border border-cyan-500/40">
                {progressPct}%
              </div>
            </div>
          </div>

          {/* CENTER: Small Lock Disk Converter Box */}
          <div className="flex flex-col items-center justify-center px-2">
            {/* Flowing line into the disk */}
            <div className="hidden md:flex items-center gap-2">
              <div className="w-8 h-0.5 bg-gradient-to-r from-cyan-400 to-amber-400 rounded-full animate-pulse" />
              <div className="relative w-24 h-24 rounded-2xl bg-slate-900 border border-amber-500/50 shadow-[0_0_30px_rgba(245,158,11,0.18)] flex flex-col items-center justify-center">
                <Disc3 className="w-20 h-20 text-amber-400/20 animate-spin [animation-duration:4s] absolute" />
                <Lock className="w-11 h-11 text-amber-400 relative z-10 -mt-1" />
                <span className="text-sm font-mono font-bold tracking-wider text-amber-300 mt-1 relative z-10 leading-none">
                  AES-256
                </span>
              </div>
              <div className="w-8 h-0.5 bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full animate-pulse" />
            </div>

            {/* Mobile stacked version */}
            <div className="flex md:hidden flex-col items-center justify-center relative w-20 h-20 rounded-2xl bg-slate-900 border border-amber-500/50 shadow-[0_0_25px_rgba(245,158,11,0.18)]">
              <Disc3 className="w-16 h-16 text-amber-400/20 animate-spin [animation-duration:4s] absolute" />
              <Lock className="w-9 h-9 text-amber-400 relative z-10" />
              <span className="text-xs font-mono font-bold tracking-wide text-amber-300 mt-0.5 relative z-10 leading-none">
                AES-256
              </span>
            </div>
          </div>

          {/* RIGHT: Ciphertext Appearing Line by Line from Top to Bottom */}
          <div className="flex flex-col items-center w-full">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-2">
              Ciphertext Output
            </span>
            <div className="relative w-full max-w-[340px] h-[280px] rounded-2xl overflow-hidden border border-emerald-500/40 bg-slate-950 p-4 font-mono text-[11px] leading-[1.45] shadow-2xl flex flex-col justify-between">
              <div className="flex flex-col gap-[3px]">
                {cipherLines.map((line, idx) => {
                  const isVisible = idx < activeLine;
                  const isCurrent = idx === activeLine - 1;
                  return (
                    <div
                      key={idx}
                      className={`truncate transition-all duration-200 ${
                        isCurrent
                          ? 'text-white bg-emerald-500/25 px-1 -mx-1 rounded'
                          : isVisible
                          ? 'text-emerald-400/90 opacity-100'
                          : 'text-emerald-950 opacity-0'
                      }`}
                    >
                      {line}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[10px] text-slate-500">
                <span>encrypted.enc</span>
                <span className="text-emerald-400">
                  Line {activeLine}/{TOTAL_LINES}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Click anywhere button */}
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-6 py-2.5 text-sm transition-colors shadow-lg shadow-emerald-500/20">
          Click anywhere to open Login
          <ArrowRight className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}
