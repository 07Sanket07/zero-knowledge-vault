import { useRef, useState } from 'react';
import { Upload as UploadIcon, Lock, FileCheck2, CloudUpload, ArrowRight } from 'lucide-react';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET } from '@/lib/supabase';
import { navigate } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ErrorBanner, LoadingScreen } from '@/components/ui';
import { encryptFile } from '@/lib/crypto';
import { formatBytes } from '@/lib/format';
import { ENCRYPTION_ALGORITHM, FORMAT_VERSION, MAX_FILE_SIZE } from '@/lib/constants';
import type { VaultRecord } from '@/types';

type Phase = 'select' | 'working' | 'done';

interface DoneInfo {
  evidenceId: string;
  recordId: string;
}

interface GpsPayload {
  gps_lat: number | null;
  gps_lng: number | null;
  gps_accuracy: number | null;
  gps_status: 'captured' | 'denied' | 'unavailable' | 'timeout';
}

function captureGeoPosition(timeoutMs = 8000): Promise<GpsPayload> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({
        gps_lat: null,
        gps_lng: null,
        gps_accuracy: null,
        gps_status: 'unavailable',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          gps_lat: pos.coords.latitude,
          gps_lng: pos.coords.longitude,
          gps_accuracy: pos.coords.accuracy,
          gps_status: 'captured',
        });
      },
      (err) => {
        const status: GpsPayload['gps_status'] =
          err.code === err.PERMISSION_DENIED
            ? 'denied'
            : err.code === err.TIMEOUT
              ? 'timeout'
              : 'unavailable';

        resolve({
          gps_lat: null,
          gps_lng: null,
          gps_accuracy: null,
          gps_status: status,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 0,
      }
    );
  });
}

export function UploadPage() {
  const { session } = useAuth();
  const { notify } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [consentAuthorized, setConsentAuthorized] = useState(false);
  const [consentAuthorized, setConsentAuthorized] = useState(false);
const [file, setFile] = useState<File | null>(null);
  const [consentAuthorized, setConsentAuthorized] = useState(false);
const [passphrase, setPassphrase] = useState('');
  const [consentAuthorized, setConsentAuthorized] = useState(false);
const [passphrase2, setPassphrase2] = useState('');
  const [consentAuthorized, setConsentAuthorized] = useState(false);
const [phase, setPhase] = useState<Phase>('select');
  const [consentAuthorized, setConsentAuthorized] = useState(false);
const [statusText, setStatusText] = useState('');
  const [consentAuthorized, setConsentAuthorized] = useState(false);
const [error, setError] = useState<string | null>(null);
  const [consentAuthorized, setConsentAuthorized] = useState(false);
const [done, setDone] = useState<DoneInfo | null>(null);

  if (!session) return <LoadingScreen />;

  const fileTooBig = file !== null && file.size > MAX_FILE_SIZE;

  const handleUpload = async () => {
    if (!file || !session) return;
    if (passphrase.length < 10) {
      setError('Passphrase must be at least 10 characters.');
      return;
    }
    if (passphrase !== passphrase2) {
      setError('Passphrases do not match.');
      return;
    }

    setError(null);
    setPhase('working');

    try {
      setStatusText('Encrypting your file in the browser…');
      const enc = await encryptFile(file, passphrase);

      setStatusText('Checking device location…');
      const geo = await captureGeoPosition();

      setStatusText('Generating evidence ID…');
      const evidenceId = await generateEvidenceId();
      const objectPath = `${session.user.id}/${evidenceId}/${file.name}`;

      setStatusText('Uploading encrypted file…');
      const blob = new Blob([enc.ciphertext], { type: 'application/octet-stream' });
      const up = await supabase.storage.from(STORAGE_BUCKET).upload(objectPath, blob, {
        contentType: 'application/octet-stream',
      });
      if (up.error) throw new Error(up.error.message);

      setStatusText('Registering evidence record…');
      const fnUrl = `${SUPABASE_URL}/functions/v1/evidence-receipt`;
      const fnRes = await fetch(fnUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${
            (session as typeof session & { access_token?: string }).access_token ??
            session.accessToken
          }`,
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          evidence_id: evidenceId,
          storage_path: objectPath,
          original_filename: file.name,
          file_size: file.size,
          declared_media_type: file.type || 'application/octet-stream',
          original_sha256: enc.originalSha256,
          encrypted_sha256: enc.encryptedSha256,
          encryption_algorithm: ENCRYPTION_ALGORITHM,
          format_version: FORMAT_VERSION,
          encryption_params: {
            kdf: 'PBKDF2-SHA256',
            salt_b64: btoa(String.fromCharCode(...enc.salt)),
            iv_b64: btoa(String.fromCharCode(...enc.iv)),
          },
          device_timestamp: new Date().toISOString(),
          ...geo,
        }),
      });
      const fnBody = (await fnRes.json()) as { record?: VaultRecord; error?: string; warning?: string };
      if (!fnRes.ok || !fnBody.record) {
        await supabase.storage.from(STORAGE_BUCKET).remove([objectPath]);
        throw new Error(fnBody.error ?? 'Evidence service rejected the upload.');
      }
      if (fnBody.warning) notify('info', fnBody.warning);

      setDone({ evidenceId: fnBody.record.evidence_id, recordId: fnBody.record.id });
      setPhase('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : (lang === 'hi' ? '\u0905\u092a\u0932\u094b\u0921 \u0915\u0947 \u0926\u094c\u0930\u093e\u0928 \u0915\u0941\u091b \u0917\u0932\u0924 \u0939\u0941\u0906\u0964' : 'Something went wrong during upload.'));
      setPhase('select');
    }
  };

  if (phase === 'done' && done) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="card p-10 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full bg-primary-950 border border-primary-800 flex items-center justify-center mb-4">
            <FileCheck2 className="w-8 h-8 text-primary-400" />
          </div>
          <h1 className="text-2xl font-semibold text-ink-100 mb-2">Evidence secured</h1>
          <p className="text-sm text-ink-400 mb-1">
            Your file was encrypted in the browser, uploaded, and recorded with an authoritative
            server receipt.
          </p>
          <p className="text-sm font-mono text-primary-300 mb-8">{done.evidenceId}</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              className="btn-primary"
              onClick={() => navigate({ name: 'evidence', id: done.recordId })}
            >
              View evidence <ArrowRight className="w-4 h-4" />
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                setFile(null);
                setPassphrase('');
                setPassphrase2('');
                setDone(null);
                setPhase('select');
              }}
            >
              Upload another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-semibold text-ink-100 mb-1">Upload encrypted evidence</h1>
      <p className="text-sm text-ink-500 mb-8">
        Your file is encrypted in the browser with {ENCRYPTION_ALGORITHM} before upload. The
        passphrase never leaves your device.
      </p>

      {error && <ErrorBanner message={error} />}

      {phase === 'working' ? (
        <div className="card p-12">
          <LoadingScreen message={statusText} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="card p-6">
            <span className="section-title block mb-3">1. Choose file</span>
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setError(null);
              }}
            />
            <button
              onClick={() => inputRef.current?.click()}
              className="w-full border-2 border-dashed border-ink-700 rounded-lg py-10 px-6 flex flex-col items-center gap-3 text-ink-400 hover:border-primary-700 hover:text-ink-300 transition-colors"
            >
              <UploadIcon className="w-8 h-8" />
              {file ? (
                <span className="text-sm text-ink-200">
                  {file.name} <span className="text-ink-500">({formatBytes(file.size)})</span>
                </span>
              ) : (
                <span className="text-sm">Click to select a file (up to 100 MB)</span>
              )}
            </button>
            {fileTooBig && (
              <p className="mt-3 text-sm text-danger-300">
                This file exceeds the 100 MB limit.
              </p>
            )}
          </div>

          <div className="card p-6">
            <span className="section-title block mb-3">2. Choose a passphrase</span>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="pp1">
                  Encryption passphrase
                </label>
                <input
                  id="pp1"
                  type="password"
                  className="input"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="At least 10 characters"
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="label" htmlFor="pp2">
                  Repeat passphrase
                </label>
                <input
                  id="pp2"
                  type="password"
                  className="input"
                  value={passphrase2}
                  onChange={(e) => setPassphrase2(e.target.value)}
                  placeholder="Repeat passphrase"
                  autoComplete="new-password"
                />
              </div>
            </div>
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-warning-800 bg-warning-950/40 px-4 py-3">
              <Lock className="w-4 h-4 text-warning-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-warning-200 leading-relaxed">
                There is no way to recover this passphrase. If you lose it, the evidence can never
                be decrypted — not even by the server. Store it somewhere safe.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              className="btn-primary"
              disabled={!file || fileTooBig || passphrase.length < 10 || passphrase !== passphrase2}
              onClick={handleUpload}
            >
              <CloudUpload className="w-4 h-4" /> Encrypt and upload
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

async function generateEvidenceId(): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const year = new Date().getFullYear();
  return `EV-${year}-${hex.slice(0, 8)}`;
}