import { useEffect, useRef, useState } from 'react';
import { ShieldCheck, MapPin, Globe } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { usePreferences } from '@/context/PreferencesContext';

interface ZkvPayload {
  original_filename: string;
  encrypted_filename: string;
  file_size: number;
  encrypted_size: number;
  declared_media_type: string;
  original_sha256: string;
  encrypted_sha256: string;
  encryption_mode: 'rsa-4096' | 'pbkdf2-aes-256-gcm';
  created_at: string;
}

interface CaptureContext {
  gps_lat: number | null;
  gps_lng: number | null;
  gps_accuracy: number | null;
  gps_status: 'captured' | 'denied' | 'timeout' | 'unavailable';
  client_ip: string | null;
}

function requestPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

async function captureForensicContext(authorized: boolean): Promise<CaptureContext> {
  if (!authorized) {
    return {
      gps_lat: null,
      gps_lng: null,
      gps_accuracy: null,
      gps_status: 'denied',
      client_ip: null,
    };
  }

  const ipPromise = fetch('https://api.ipify.org?format=json')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => (typeof d?.ip === 'string' ? d.ip : null))
    .catch(() => null);

  const geoPromise = (async (): Promise<Omit<CaptureContext, 'client_ip'>> => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return { gps_lat: null, gps_lng: null, gps_accuracy: null, gps_status: 'unavailable' };
    }
    try {
      const pos = await requestPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      });
      return {
        gps_lat: pos.coords.latitude,
        gps_lng: pos.coords.longitude,
        gps_accuracy: Math.round(pos.coords.accuracy),
        gps_status: 'captured',
      };
    } catch (err) {
      const geoErr = err as GeolocationPositionError;
      if (geoErr?.code === 1) {
        return { gps_lat: null, gps_lng: null, gps_accuracy: null, gps_status: 'denied' };
      }
      try {
        const fallbackPos = await requestPosition({
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000,
        });
        return {
          gps_lat: fallbackPos.coords.latitude,
          gps_lng: fallbackPos.coords.longitude,
          gps_accuracy: Math.round(fallbackPos.coords.accuracy),
          gps_status: 'captured',
        };
      } catch (fallbackErr) {
        const fb = fallbackErr as GeolocationPositionError;
        return {
          gps_lat: null,
          gps_lng: null,
          gps_accuracy: null,
          gps_status:
            fb?.code === 1 ? 'denied' : fb?.code === 3 ? 'timeout' : 'unavailable',
        };
      }
    }
  })();

  const [client_ip, geo] = await Promise.all([ipPromise, geoPromise]);
  return { ...geo, client_ip };
}

export function VaultToolPage() {
  const { session } = useAuth();
  const { notify } = useToast();
  const { theme, lang, t } = usePreferences();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'ZKV_PREFS', theme, lang },
      window.location.origin
    );
  }, [theme, lang]);

  useEffect(() => {
    const onReady = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'ZKV_READY') {
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'ZKV_PREFS', theme, lang },
          window.location.origin
        );
      }
    };
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
  }, [theme, lang]);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [consentAuthorized, setConsentAuthorized] = useState<boolean>(true);

  useEffect(() => {
    const onMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== 'ZKV_ENCRYPTED' || !session) return;

      const p: ZkvPayload = event.data.payload;
      const deviceTimestamp = p.created_at || new Date().toISOString();
      const ctx = await captureForensicContext(consentAuthorized);
      const evidenceId = `EV-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const algorithm =
        p.encryption_mode === 'rsa-4096'
          ? 'AES-256-GCM + RSA-OAEP-4096'
          : 'AES-256-GCM + PBKDF2-600K';

      const { error } = await supabase.from('vault_records').insert({
        evidence_id: evidenceId,
        owner_id: session.user.id,
        storage_path: `local-client/${p.encrypted_filename}`,
        original_filename: p.original_filename,
        file_size: p.file_size,
        declared_media_type: p.declared_media_type,
        original_sha256: p.original_sha256,
        encrypted_sha256: p.encrypted_sha256,
        encryption_algorithm: algorithm,
        format_version: 1,
        encryption_params: {
          mode: p.encryption_mode,
          encrypted_filename: p.encrypted_filename,
          encrypted_size: p.encrypted_size,
          owner_email: session.user.email,
        },
        device_timestamp: deviceTimestamp,
        server_receipt_timestamp: new Date().toISOString(),
        client_ip: ctx.client_ip,
        gps_lat: ctx.gps_lat,
        gps_lng: ctx.gps_lng,
        gps_accuracy: ctx.gps_accuracy,
        gps_status: ctx.gps_status,
        status: 'uploaded',
      });

      if (error) {
        console.error('Supabase vault_records insert error:', error);
        notify('error', `Metadata save failed: ${error.message}`);
        return;
      }

      setLastSaved(`${p.original_filename} (${evidenceId})`);
      notify('success', `Recorded ${evidenceId} to Forensic Vault.`);
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [session, notify, consentAuthorized]);

  return (
    <div className="w-full">
      <div className="max-w-4xl mx-auto px-4 pt-4">
        <div className="card p-3.5 border-amber-500/35 bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label htmlFor="zkv-forensic-consent" className="flex items-start gap-3 cursor-pointer select-none m-0 normal-case tracking-normal">
            <input
              id="zkv-forensic-consent"
              type="checkbox"
              checked={consentAuthorized}
              onChange={(e) => setConsentAuthorized(e.target.checked)}
              className="mt-1 h-4 w-4 accent-accent-400 rounded border-accent-500/40"
            />
            <span className="text-xs text-ink-300 leading-relaxed">
              <strong className="text-amber-300 font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-400 inline" />
                {t('BSA Section 63 Chain-of-Custody Metadata Capture', '\u092c\u0940\u090f\u0938\u090f \u0927\u093e\u0930\u093e 63 \u091a\u0947\u0928-\u0911\u092b\u093c-\u0915\u0938\u094d\u091f\u0921\u0940 \u092e\u0947\u091f\u093e\u0921\u0947\u091f\u093e \u0915\u0948\u092a\u094d\u091a\u0930')}
              </strong>
              {t('Attach client IP, GPS coordinates, and device timestamp to the forensic audit record when encrypting. Uncheck for local-only hash registration.', '\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u0930\u0924\u0947 \u0938\u092e\u092f \u092b\u093c\u0949\u0930\u0947\u0902\u0938\u093f\u0915 \u0911\u0921\u093f\u091f \u0930\u093f\u0915\u0949\u0930\u094d\u0921 \u092e\u0947\u0902 \u0915\u094d\u0932\u093e\u0907\u0902\u091f IP, GPS \u0928\u093f\u0930\u094d\u0926\u0947\u0936\u093e\u0902\u0915 \u0914\u0930 \u0921\u093f\u0935\u093e\u0907\u0938 \u091f\u093e\u0907\u092e\u0938\u094d\u091f\u0948\u0902\u092a \u0938\u0902\u0932\u0917\u094d\u0928 \u0915\u0930\u0947\u0902\u0964 \u0915\u0947\u0935\u0932 \u0932\u094b\u0915\u0932 \u0939\u0948\u0936 \u092a\u0902\u091c\u0940\u0915\u0930\u0923 \u0915\u0947 \u0932\u093f\u090f \u0905\u0928\u091a\u0947\u0915 \u0915\u0930\u0947\u0902\u0964')}
            </span>
          </label>
          <div className="flex items-center gap-2 text-[11px] font-mono text-accent-300 flex-shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-ink-900/90 border border-accent-500/30">
              <MapPin className="w-3 h-3" /> {consentAuthorized ? t('GPS ON', 'GPS \u091a\u093e\u0932\u0942') : t('GPS OFF', 'GPS \u092c\u0902\u0926')}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-ink-900/90 border border-accent-500/30">
              <Globe className="w-3 h-3" /> {consentAuthorized ? t('IP ON', 'IP \u091a\u093e\u0932\u0942') : t('IP OFF', 'IP \u092c\u0902\u0926')}
            </span>
          </div>
        </div>
      </div>

      {lastSaved && (
        <div className="max-w-4xl mx-auto px-4 pt-3">
          <div className="rounded-lg border border-primary-700/50 bg-primary-950/40 px-4 py-2 text-xs text-primary-200">
            Last recorded to Forensic Vault: <strong className="font-mono">{lastSaved}</strong>
          </div>
        </div>
      )}

      <iframe 
        ref={iframeRef}
        onLoad={() => iframeRef.current?.contentWindow?.postMessage({ type: 'ZKV_PREFS', theme, lang }, window.location.origin)}
        src="/zk-vault/index.html?v=25"
        title="Zero-Knowledge Encrypt & Decrypt Vault"
        className="w-full border-0"
        style={{ height: "calc(100vh - 148px)", background: "transparent", border: "none" }}
      />
    </div>
  );
}
