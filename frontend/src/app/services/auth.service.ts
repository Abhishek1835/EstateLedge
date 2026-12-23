import { Injectable, signal } from '@angular/core';

export interface OfficeUser {
  name: string;
  email: string;
  role: 'Property Manager' | 'Leasing Coordinator' | 'Maintenance Coordinator';
  initials: string;
}

const STORAGE_KEY = 'estateledger_office_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal<OfficeUser | null>(this.readStoredUser());

  private readStoredUser(): OfficeUser | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as OfficeUser) : null;
    } catch {
      return null;
    }
  }

  isLoggedIn(): boolean {
    return this.currentUser() !== null;
  }

  login(email: string, role: OfficeUser['role'], displayName?: string): void {
    const cleanName = displayName?.trim() || this.deriveName(email);
    const parts = cleanName.split(/\s+/).filter(Boolean);
    const initials = parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : cleanName.slice(0, 2).toUpperCase();

    const user: OfficeUser = {
      name: cleanName,
      email: email.trim().toLowerCase(),
      role,
      initials
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    this.currentUser.set(user);
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.currentUser.set(null);
  }

  private deriveName(email: string): string {
    const prefix = email.split('@')[0] || 'Office Staff';
    return prefix
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}
