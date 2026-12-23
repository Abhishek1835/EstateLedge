import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AvatarComponent } from './avatar.component';

interface NavGroup {
  heading: string;
  items: { label: string; path: string; icon: string; exact?: boolean }[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, AvatarComponent],
  template: `
    <div class="mobile-topbar d-lg-none">
      <button type="button" class="btn btn-cream btn-sm" (click)="open.set(!open())" [attr.aria-expanded]="open()">Menu</button>
      <span class="brand-compact">EstateLedger</span>
    </div>

    <div class="sidebar-backdrop d-lg-none" *ngIf="open()" (click)="open.set(false)"></div>

    <aside class="app-sidebar" [class.is-open]="open()">
      <div class="sidebar-brand">
        <div class="brand-row">
          <div class="brand-mark" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square">
              <path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/>
            </svg>
          </div>
          <div>
            <div class="brand-title">EstateLedger</div>
            <div class="brand-subtitle">Lease Administration</div>
          </div>
        </div>
      </div>

      <nav class="sidebar-nav" aria-label="Main navigation">
        <div class="nav-group" *ngFor="let group of navGroups">
          <div class="nav-group-heading">{{ group.heading }}</div>
          <a *ngFor="let item of group.items"
             [routerLink]="item.path"
             routerLinkActive="is-active"
             [routerLinkActiveOptions]="{ exact: !!item.exact }"
             (click)="open.set(false)"
             class="sidebar-link">
            <span class="active-indicator" aria-hidden="true"></span>
            <span class="nav-icon" [ngSwitch]="item.icon" aria-hidden="true">
              <svg *ngSwitchCase="'grid'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
              <svg *ngSwitchCase="'building'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><path d="M4 21V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v16"/><path d="M16 10h3a1 1 0 0 1 1 1v10"/><path d="M2 21h20"/><path d="M8 8h1m3 0h1M8 12h1m3 0h1M8 16h4"/></svg>
              <svg *ngSwitchCase="'door'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17"/><path d="M3 21h18"/><path d="M14.5 12h.01"/></svg>
              <svg *ngSwitchCase="'users'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 11a3 3 0 1 0-1-5.8"/><path d="M18 14.5c2 .5 3.5 2.2 3.5 5"/></svg>
              <svg *ngSwitchCase="'file'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>
              <svg *ngSwitchCase="'wrench'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4z"/></svg>
            </span>
            <span>{{ item.label }}</span>
          </a>
        </div>
      </nav>

      <div class="sidebar-footer">
        <div class="user-card" *ngIf="auth.currentUser() as u">
          <app-avatar [name]="u.name" [size]="40"></app-avatar>
          <div class="user-meta">
            <div class="user-name">{{ u.name }}</div>
            <div class="user-role">{{ u.role }}</div>
          </div>
        </div>
        <button type="button" class="btn btn-cream btn-sm w-100 mt-2" (click)="signOut()">
          Sign Out
        </button>
      </div>
    </aside>
  `,
  styles: [`
    .mobile-topbar {
      position: fixed; top: 0; left: 0; right: 0; height: 62px;
      background: linear-gradient(180deg, #F3EBD8 0%, #EDE3CC 100%);
      border-bottom: 1px solid #C5B490;
      display: flex; align-items: center; gap: 0.75rem; padding: 0 1rem; z-index: 1030;
    }
    .brand-compact { font-family: 'Source Serif 4', Georgia, serif; font-weight: 700; font-size: 20px; color: #2E2A24; }
    .sidebar-backdrop { position: fixed; inset: 0; background: rgba(46, 42, 36, 0.38); z-index: 1035; }
    .app-sidebar {
      position: fixed; top: 0; left: 0; bottom: 0; width: 268px;
      background: linear-gradient(180deg, #F5EFE0 0%, #EDE3CC 60%, #E5D9BD 100%);
      border-right: 1px solid #C5B490;
      box-shadow: 3px 0 16px rgba(74, 56, 32, 0.08);
      display: flex; flex-direction: column; z-index: 1040;
      transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .sidebar-brand { padding: 1.35rem 1.25rem 1.15rem; border-bottom: 1px solid #DCD0B3; flex-shrink: 0; }
    .brand-row { display: flex; align-items: center; gap: 0.75rem; }
    .brand-mark {
      width: 40px; height: 40px; border-radius: 10px;
      background: linear-gradient(180deg, #58683C 0%, #4C5A34 100%);
      color: #FFFBF2; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 3px 8px rgba(76, 90, 52, 0.28), inset 0 1px 0 rgba(255,255,255,0.22);
      flex-shrink: 0;
    }
    .brand-title { font-family: 'Source Serif 4', Georgia, serif; font-size: 21px; font-weight: 700; color: #2E2A24; line-height: 1.1; }
    .brand-subtitle { font-size: 13px; color: #6B6255; margin-top: 2px; }
    .sidebar-nav {
      flex: 1 1 auto; min-height: 0; overflow-y: auto;
      padding: 1.1rem 0.85rem; display: flex; flex-direction: column; gap: 1.15rem;
    }
    .nav-group-heading {
      font-size: 11.5px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.08em; color: #6B6255; padding: 0 0.8rem 0.4rem;
    }
    .sidebar-link {
      position: relative; display: flex; align-items: center; gap: 0.7rem;
      padding: 0.65rem 0.85rem; border-radius: 10px;
      color: #2E2A24; text-decoration: none; font-weight: 600; font-size: 16px;
      margin-bottom: 4px;
      transition: background-color 160ms ease, color 160ms ease;
    }
    .active-indicator {
      position: absolute; left: 0; top: 50%; width: 4px; height: 0;
      border-radius: 0 4px 4px 0; background-color: #4C5A34;
      transform: translateY(-50%); opacity: 0;
      transition: height 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;
    }
    .sidebar-link:hover { background-color: #E2D5B7; }
    .sidebar-link.is-active {
      background: linear-gradient(180deg, #FFFEFB 0%, #FFFBF2 100%);
      color: #4C5A34;
      box-shadow: 0 2px 6px rgba(74, 56, 32, 0.1), inset 0 1px 0 rgba(255,255,255,0.9);
    }
    .sidebar-link.is-active .active-indicator { height: 64%; opacity: 1; }
    .nav-icon { display: inline-flex; width: 20px; align-items: center; justify-content: center; opacity: 0.9; }
    .sidebar-footer {
      flex-shrink: 0; padding: 1rem 1.15rem 1.15rem;
      border-top: 1px solid #C5B490; background: #E4D8BB;
    }
    .user-card { display: flex; align-items: center; gap: 0.7rem; min-width: 0; }
    .user-meta { min-width: 0; }
    .user-name { font-size: 14.5px; font-weight: 700; color: #2E2A24; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-role { font-size: 12.5px; color: #5C5347; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    @media (max-width: 991.98px) {
      .app-sidebar { transform: translateX(-100%); }
      .app-sidebar.is-open { transform: translateX(0); }
    }
  `]
})
export class SidebarComponent {
  auth = inject(AuthService);
  open = signal(false);

  navGroups: NavGroup[] = [
    { heading: 'Overview', items: [{ label: 'Dashboard', path: '/', icon: 'grid', exact: true }] },
    { heading: 'Portfolio', items: [
      { label: 'Properties', path: '/properties', icon: 'building' },
      { label: 'Units', path: '/units', icon: 'door' },
      { label: 'Tenants', path: '/tenants', icon: 'users' }
    ]},
    { heading: 'Operations', items: [
      { label: 'Leases', path: '/leases', icon: 'file' },
      { label: 'Maintenance', path: '/maintenance', icon: 'wrench' }
    ]}
  ];

  constructor(private router: Router) {}

  signOut(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
