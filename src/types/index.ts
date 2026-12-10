export type UserRole = 'user' | 'investigator' | 'admin';

export type EvidenceStatus =
  | 'received'
  | 'encrypted'
  | 'uploaded'
  | 'verified'
  | 'accessed'
  | 'exported'
  | 'denied'
  | 'failed';

export interface Profile {
  id: string;
  display_name: string;
  role: UserRole;
  created_at: string;
}

export interface VaultRecord {
  id: string;
  evidence_id: string;
  owner_id: string;
  storage_path: string;
  original_filename: string;
  file_size: number;
  declared_media_type: string;
  original_sha256: string;
  encrypted_sha256: string;
  encryption_algorithm: string;
  format_version: number;
  encryption_params: Record<string, unknown>;
  metadata_ref: string | null;
  server_receipt_timestamp: string;
  device_timestamp: string | null;
  client_ip: string | null;
  gps_lat: number | null;
  gps_lng: number | null;
  gps_accuracy: number | null;
  gps_status: string | null;
  status: EvidenceStatus;
  created_at: string;
}

export interface EvidenceManifest {
  id: string;
  evidence_id: string;
  manifest_data: Record<string, unknown>;
  manifest_hash: string;
  signature: string | null;
  signing_key_id: string | null;
  verification_status: 'unverified' | 'verified' | 'failed';
  created_at: string;
}

export type AuditEventType =
  | 'evidence_received'
  | 'encryption_completed'
  | 'file_uploaded'
  | 'hash_verified'
  | 'evidence_accessed'
  | 'decryption_performed'
  | 'export_performed'
  | 'report_generated'
  | 'access_denied'
  | 'verification_failed'
  | 'assignment_granted'
  | 'assignment_revoked';

export interface AuditEvent {
  id: string;
  evidence_id: string | null;
  actor_id: string | null;
  event_type: AuditEventType;
  event_details: Record<string, unknown>;
  server_timestamp: string;
  prev_event_hash: string | null;
  event_hash: string;
  signature: string | null;
  signing_key_id: string | null;
  signature_valid: boolean | null;
}

export interface InvestigatorAssignment {
  id: string;
  investigator_id: string;
  evidence_id: string | null;
  scope: string | null;
  granted_by: string;
  granted_at: string;
  revoked_at: string | null;
  revoked_by: string | null;
}

export interface AuthSession {
  user: { id: string; email: string };
  profile: Profile | null;
  accessToken: string;
}
