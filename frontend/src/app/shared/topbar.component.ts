import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <header class="app-topbar">
      <div class="topbar-left">
        <div class="topbar-title">{{ pageTitle }}</div>
        <div class="topbar-date tabular d-none d-xl-inline-flex">{{ todayLabel }}</div>
      </div>

      <div class="topbar-right">
        <form class="topbar-search" (ngSubmit)="runSearch()" role="search">
          <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>
          </svg>
          <input type="text" class="search-input" [(ngModel)]="query" name="globalSearch"
                 placeholder="Search units, tenants, leases..." aria-label="Global search">
        </form>
        <div class="d-none d-md-flex gap-2">
          <a routerLink="/leases/new" class="btn btn-olive btn-sm">+ New Lease</a>
          <a routerLink="/maintenance/new" class="btn btn-cream btn-sm">Log Request</a>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .app-topbar {
      position: sticky; top: 0; z-index: 1010;
      padding: 0.85rem 2.25rem;
      background: linear-gradient(180deg, #FDF9F0 0%, #F5EFE0 100%);
      border-bottom: 1px solid #DCD0B3;
      box-shadow: 0 3px 10px rgba(74, 56, 32, 0.06);
      display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
    }
    .topbar-left { display: flex; align-items: center; gap: 0.85rem; }
    .topbar-title { font-family: 'Source Serif 4', Georgia, serif; font-size: 24px; font-weight: 700; color: #2E2A24; }
    .topbar-date {
      font-size: 13.5px; font-weight: 600; color: #6B6255;
      background: #FFFBF2; border: 1px solid #DCD0B3; border-radius: 999px; padding: 0.25rem 0.75rem;
    }
    .topbar-right { display: flex; align-items: center; gap: 0.8rem; }
    .topbar-search { position: relative; display: flex; align-items: center; }
    .search-icon { position: absolute; left: 0.85rem; color: #6B6255; pointer-events: none; }
    .search-input {
      width: 270px; height: 46px;
      padding: 0 0.9rem 0 2.45rem;
      border-radius: 10px; border: 1px solid #C5B490;
      background: #FFFDF8; color: #2E2A24; font-size: 15.5px;
      box-shadow: inset 0 1px 2px rgba(74, 56, 32, 0.06);
      transition: width 200ms ease, border-color 160ms ease;
    }
    .search-input:focus { width: 310px; border-color: #4C5A34; }
    @media (max-width: 991.98px) {
      .app-topbar { padding: 0.7rem 1rem; }
      .search-input { width: 190px; }
      .search-input:focus { width: 210px; }
    }
  `]
})
export class TopbarComponent {
  pageTitle = 'Operations Dashboard';
  todayLabel = '';
  query = '';

  constructor(private router: Router) {
    const now = new Date();
    this.todayLabel = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        const u = e.urlAfterRedirects;
        if (u.startsWith('/properties')) this.pageTitle = 'Properties';
        else if (u.startsWith('/units')) this.pageTitle = 'Rental Units';
        else if (u.startsWith('/tenants')) this.pageTitle = 'Tenants';
        else if (u.startsWith('/leases')) this.pageTitle = 'Leases';
        else if (u.startsWith('/maintenance')) this.pageTitle = 'Maintenance';
        else this.pageTitle = 'Operations Dashboard';
      });
  }

  runSearch(): void {
    const q = this.query.trim();
    if (!q) return;
    const upper = q.toUpperCase();
    if (upper.startsWith('TEN')) this.router.navigate(['/tenants'], { queryParams: { search: q } });
    else if (upper.startsWith('LSE')) this.router.navigate(['/leases'], { queryParams: { search: q } });
    else if (upper.startsWith('PROP')) this.router.navigate(['/properties'], { queryParams: { search: q } });
    else this.router.navigate(['/units'], { queryParams: { search: q } });
  }
}
