import type { UserRole } from '@/types';

const ADMIN_EMAILS = new Set([
  'sanketkadam018@gmail.com',
]);

const ADMIN_ONLY_ROUTES = new Set([
  'dashboard',
]);

const STAFF_ROUTES = new Set([
  'evidence',
  'verify',
  'investigator',
  'audit',
  'audit-evidence',
]);

export class AccessController {
  private adminEmails: Set<string>;

  constructor(extraAdmins: string[] = []) {
    this.adminEmails = new Set([
      ...ADMIN_EMAILS,
      ...extraAdmins.map((e) => e.trim().toLowerCase()),
    ]);
  }

  isAdmin(email?: string | null, role?: UserRole | null): boolean {
    const normalized = (email ?? '').trim().toLowerCase();
    if (normalized && this.adminEmails.has(normalized)) return true;
    return role === 'admin';
  }

  isInvestigator(email?: string | null, role?: UserRole | null): boolean {
    return !this.isAdmin(email, role) && role === 'investigator';
  }

  isStaff(email?: string | null, role?: UserRole | null): boolean {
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
    if (STAFF_ROUTES.has(routeName)) {
      return this.isStaff(email, role);
    }
    return true;
  }
}

export const accessController = new AccessController();
