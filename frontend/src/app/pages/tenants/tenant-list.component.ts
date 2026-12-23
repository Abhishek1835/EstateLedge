import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { TenantService } from '../../services/tenant.service';
import { ApiErrorResponse, PageResponse, Tenant } from '../../models/models';
import { AvatarComponent } from '../../shared/avatar.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';

@Component({
  selector: 'app-tenant-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, AvatarComponent, EmptyStateComponent, PaginationComponent, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Tenants</h1>
        <div class="text-secondary">Directory of registered tenant records across all cities.</div>
      </div>
      <a routerLink="/tenants/new" class="btn btn-olive">+ Add Tenant</a>
    </div>

    <div class="row g-3 mb-4">
      <div class="col-md-4"><div class="stat-stage"><div class="kpi-tile accent-olive"><div class="kpi-label">Registered Tenants</div><div class="kpi-value">{{ totalAll }}</div><div class="kpi-foot">Active &amp; historical</div></div></div></div>
      <div class="col-md-4"><div class="stat-stage"><div class="kpi-tile accent-success"><div class="kpi-label">Showing Page</div><div class="kpi-value">{{ page ? page.content.length : 0 }}</div><div class="kpi-foot">25 records per page</div></div></div></div>
      <div class="col-md-4"><div class="stat-stage"><div class="kpi-tile accent-terracotta"><div class="kpi-label">Total Pages</div><div class="kpi-value">{{ page ? page.totalPages : 0 }}</div><div class="kpi-foot">Sortable directory</div></div></div></div>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error">{{ error }}</div>
    <div class="alert-success-flat mb-3" *ngIf="notice">{{ notice }}</div>

    <div class="ledger-panel mb-4">
      <div class="ledger-panel-body">
        <div class="row g-3 align-items-center">
          <div class="col-md-8"><input type="text" class="form-control" placeholder="Search code, name, phone, or email..." [(ngModel)]="search" (keyup.enter)="load(0)"></div>
          <div class="col-md-4 d-flex gap-2 justify-content-md-end">
            <button type="button" class="btn btn-olive" (click)="load(0)">Search</button>
            <button type="button" class="btn btn-cream" (click)="search=''; load(0)">Reset</button>
          </div>
        </div>
      </div>
    </div>

    <div class="ledger-panel">
      <div class="text-secondary p-4" *ngIf="loading">Loading tenants...</div>
      <div class="table-scroll" *ngIf="!loading && page && page.content.length > 0">
        <table class="table ledger-table">
          <thead>
            <tr>
              <th class="sortable" (click)="sort('tenantCode')">Code {{ sortMark('tenantCode') }}</th>
              <th class="sortable" (click)="sort('fullName')">Tenant {{ sortMark('fullName') }}</th>
              <th>Phone</th>
              <th>Email</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let t of page.content">
              <td class="tabular">{{ t.tenantCode }}</td>
              <td>
                <div class="d-flex align-items-center gap-3">
                  <app-avatar [name]="t.fullName" [size]="40"></app-avatar>
                  <a [routerLink]="['/tenants', t.tenantId]" class="table-link">{{ t.fullName }}</a>
                </div>
              </td>
              <td class="tabular">{{ t.phone }}</td>
              <td>{{ t.email }}</td>
              <td class="text-end">
                <a [routerLink]="['/tenants', t.tenantId, 'edit']" class="btn btn-cream btn-sm me-2">Edit</a>
                <button type="button" class="btn btn-cream btn-sm text-danger" (click)="pendingDelete = t">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-empty-state *ngIf="!loading && page && page.content.length === 0" title="No tenants found" message="Register a tenant or adjust your search."></app-empty-state>
      <app-pagination *ngIf="page" [page]="page.page" [totalPages]="page.totalPages" [totalElements]="page.totalElements" (pageChange)="load($event)"></app-pagination>
    </div>

    <app-confirm-dialog
      [open]="!!pendingDelete"
      title="Delete Tenant"
      [message]="'Delete tenant ' + (pendingDelete?.fullName || '') + '? Tenants with lease or maintenance history cannot be deleted.'"
      confirmLabel="Delete"
      (confirm)="confirmDelete()"
      (cancel)="pendingDelete = null">
    </app-confirm-dialog>
  `
})
export class TenantListComponent implements OnInit {
  page: PageResponse<Tenant> | null = null;
  totalAll = 0;
  search = '';
  sortBy = 'fullName';
  sortDir: 'asc' | 'desc' = 'asc';
  loading = true;
  error: string | null = null;
  notice: string | null = null;
  pendingDelete: Tenant | null = null;

  constructor(private tenantService: TenantService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    const qpSearch = this.route.snapshot.queryParamMap.get('search');
    if (qpSearch) this.search = qpSearch;
    this.load(0);
  }

  load(pageIndex: number): void {
    this.loading = true;
    this.tenantService.getAll({ search: this.search, page: pageIndex, size: 25, sortBy: this.sortBy, sortDir: this.sortDir }).subscribe({
      next: (res) => { this.page = res; if (!this.search) this.totalAll = res.totalElements; this.loading = false; },
      error: (err: ApiErrorResponse) => { this.error = err.message; this.loading = false; }
    });
  }

  sort(col: string): void {
    if (this.sortBy === col) this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    else { this.sortBy = col; this.sortDir = 'asc'; }
    this.load(0);
  }

  sortMark(col: string): string { return this.sortBy === col ? (this.sortDir === 'asc' ? '↑' : '↓') : ''; }

  confirmDelete(): void {
    if (!this.pendingDelete) return;
    const t = this.pendingDelete;
    this.pendingDelete = null;
    this.tenantService.delete(t.tenantId).subscribe({
      next: () => { this.notice = `Tenant "${t.fullName}" deleted.`; this.load(this.page?.page ?? 0); },
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }
}
