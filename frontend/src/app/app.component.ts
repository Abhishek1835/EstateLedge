import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { SidebarComponent } from './shared/sidebar.component';
import { TopbarComponent } from './shared/topbar.component';
import { LoadingService } from './services/loading.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <div class="global-loading-bar" *ngIf="loading.isLoading()" role="progressbar" aria-label="Loading"></div>
    <ng-container *ngIf="!isLoginRoute; else loginOnly">
      <div class="app-shell">
        <app-sidebar></app-sidebar>
        <div class="app-content-wrap">
          <app-topbar></app-topbar>
          <main class="app-main">
            <router-outlet></router-outlet>
          </main>
        </div>
      </div>
    </ng-container>
    <ng-template #loginOnly>
      <router-outlet></router-outlet>
    </ng-template>
  `
})
export class AppComponent {
  loading = inject(LoadingService);
  isLoginRoute = false;

  constructor(private router: Router) {
    this.isLoginRoute = this.router.url.startsWith('/login');
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.isLoginRoute = e.urlAfterRedirects.startsWith('/login');
      });
  }
}
