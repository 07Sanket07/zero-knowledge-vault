import type { UserRole } from '@/types';

const ADMIN_EMAILS = new Set([
  'sanketkadam018@gmail.com',
]);

const ADMIN_ROUTES = new Set([
  'dashboard',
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
    return role === 'admin' || role === 'investigator';
  }

  getHomeRoute(email?: string | null, role?: UserRole | null): 'dashboard' | 'upload' {
    return this.isAdmin(email, role) ? 'dashboard' : 'upload';
  }

  canAccessRoute(routeName: string, email?: string | null, role?: UserRole | null): boolean {
    if (ADMIN_ROUTES.has(routeName)) {
      return this.isAdmin(email, role);
    }
    return true;
  }
}

export const accessController = new AccessController();
