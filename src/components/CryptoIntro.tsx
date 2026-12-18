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
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center">
                {/* Left connector line */}
                <div className="hidden md:block w-8 h-[2px] bg-gradient-to-r from-cyan-400 to-amber-400 rounded-full animate-pulse" />

                {/* Pure SVG Logo Box */}
                <div className="relative w-28 h-28 flex items-center justify-center">
                  <svg
                    viewBox="0 0 200 200"
                    className="w-full h-full overflow-visible"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient id="goldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fde047" />
                        <stop offset="50%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#d97706" />
                      </linearGradient>
                      <linearGradient id="goldLock" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#fef08a" />
                        <stop offset="55%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#d97706" />
                      </linearGradient>
                      <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
                        <feGaussianBlur stdDeviation="4.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {/* Dark rounded square with glowing gold border */}
                    <rect
                      x="14"
                      y="14"
                      width="172"
                      height="172"
                      rx="34"
                      fill="#071120"
                      stroke="url(#goldBorder)"
                      strokeWidth="3.5"
                      filter="url(#goldGlow)"
                    />

                    {/* Rotating segmented orbital rings */}
                    <g
                      className="origin-center animate-spin [animation-duration:8s]"
                      style={{ transformOrigin: "100px 100px" }}
                    >
                      <circle
                        cx="100"
                        cy="100"
                        r="68"
                        fill="none"
                        stroke="#b45309"
                        strokeWidth="6"
                        strokeOpacity="0.65"
                        strokeDasharray="115 35 75 40 90 35"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="100"
                        cy="100"
                        r="54"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="3.5"
                        strokeOpacity="0.5"
                        strokeDasharray="65 45 85 55"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Glowing Padlock */}
                    <g filter="url(#goldGlow)">
                      {/* Shackle */}
                      <path
                        d="M76 92 V74 C76 59 86.5 48 100 48 C113.5 48 124 59 124 74 V92"
                        fill="none"
                        stroke="url(#goldLock)"
                        strokeWidth="12"
                        strokeLinecap="round"
                      />
                      {/* Lock Body */}
                      <rect
                        x="60"
                        y="86"
                        width="80"
                        height="62"
                        rx="14"
                        fill="#0f172a"
                        stroke="url(#goldLock)"
                        strokeWidth="8"
                      />
                      {/* Inner keyhole highlight ring */}
                      <circle cx="100" cy="117" r="19" fill="url(#goldLock)" fillOpacity="0.95" />
                      {/* Keyhole cutout */}
                      <circle cx="100" cy="113" r="6" fill="#071120" />
                      <path d="M96.5 117 L103.5 117 L106 130 L94 130 Z" fill="#071120" />
                    </g>
                  </svg>
                </div>

                {/* Right connector line */}
                <div className="hidden md:block w-8 h-[2px] bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full animate-pulse" />
              </div>

              {/* Bold AES-256 label & subtle glow underline below box */}
              <div className="mt-2.5 flex flex-col items-center">
                <span className="text-lg font-mono font-extrabold tracking-widest text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.75)] leading-none">
                  AES-256
                </span>
                <div className="mt-1.5 h-[2px] w-28 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
              </div>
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
