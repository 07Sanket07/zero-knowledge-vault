import type { UserRole } from '@/types';

const ADMIN_EMAILS = new Set(['sanketkadam018@gmail.com']);
const INVESTIGATOR_EMAILS = new Set(['investigator@vault.local']);

const ADMIN_ONLY_ROUTES = new Set(['dashboard']);
const FORENSIC_STAFF_ROUTES = new Set([
  'evidence',
  'verify',
  'investigator',
  'audit',
  'audit-evidence',
]);
const STANDARD_USER_ONLY_ROUTES = new Set(['upload']);

export class AccessController {
  isAdmin(email?: string | null, role?: UserRole | null): boolean {
    const normalized = (email ?? '').trim().toLowerCase();
    if (normalized && ADMIN_EMAILS.has(normalized)) return true;
    return role === 'admin';
  }

  isInvestigator(email?: string | null, role?: UserRole | null): boolean {
    const normalized = (email ?? '').trim().toLowerCase();
    if (normalized && INVESTIGATOR_EMAILS.has(normalized)) return true;
    return role === 'investigator';
  }

  isForensicStaff(email?: string | null, role?: UserRole | null): boolean {
    return this.isAdmin(email, role) || this.isInvestigator(email, role);
  }

  getHomeRoute(email?: string | null, role?: UserRole | null): 'dashboard' | 'investigator' | 'upload' {
    if (this.isAdmin(email, role)) return 'dashboard';
    if (this.isInvestigator(email, role)) return 'investigator';
    return 'upload';
  }

  canAccessRoute(routeName: string, email?: string | null, role?: UserRole | null): boolean {
    if (ADMIN_ONLY_ROUTES.has(routeName)) {
      return this.isAdmin(email, role);
    }
    if (FORENSIC_STAFF_ROUTES.has(routeName)) {
      return this.isForensicStaff(email, role);
    }
    if (STANDARD_USER_ONLY_ROUTES.has(routeName)) {
      return !this.isForensicStaff(email, role);
    }
    return true;
  }
}

export const accessController = new AccessController();
