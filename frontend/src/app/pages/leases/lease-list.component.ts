import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { LeaseService } from '../../services/lease.service';
import { ApiErrorResponse, Lease, LeaseStatus, PageResponse } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { AvatarComponent } from '../../shared/avatar.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { InrPipe } from '../../pipes/inr.pipe';
import { DateDmyPipe } from '../../pipes/date-dmy.pipe';

@Component({
  selector: 'app-lease-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, StatusBadgeComponent, AvatarComponent, EmptyStateComponent, PaginationComponent, InrPipe, DateDmyPipe],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Leases</h1>
        <div class="text-secondary">Overlap-protected rental agreements, renewals, and expiries.</div>
      </div>
      <a routerLink="/leases/new" class="btn btn-olive">+ New Lease</a>
    </div>

    <!-- Summary cards from real counts -->
    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-success"><div class="kpi-label">Active</div><div class="kpi-value is-success">{{ counts.active }}</div><div class="kpi-foot">Currently running</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-warning"><div class="kpi-label">Expiring &le;60d</div><div class="kpi-value is-warning">{{ counts.expiring }}</div><div class="kpi-foot">Action needed</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-olive"><div class="kpi-label">Upcoming</div><div class="kpi-value">{{ counts.upcoming }}</div><div class="kpi-foot">Scheduled move-in</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-terracotta"><div class="kpi-label">Expired</div><div class="kpi-value is-accent">{{ counts.expired }}</div><div class="kpi-foot">Historical records</div></div></div></div>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error">{{ error }}</div>

    <div class="ledger-panel mb-4">
      <div class="ledger-panel-body">
        <div class="row g-3 align-items-center">
          <div class="col-md-4"><input type="text" class="form-control" placeholder="Search lease no., unit, property, tenant..." [(ngModel)]="search" (keyup.enter)="load(0)"></div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="status" (change)="load(0)">
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="UPCOMING">Upcoming</option>
              <option value="EXPIRED">Expired</option>
              <option value="TERMINATED">Terminated</option>
            </select>
          </div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="expiringDays" (change)="load(0)">
              <option [ngValue]="null">Any expiry window</option>
              <option [ngValue]="30">Expiring in 30 days</option>
              <option [ngValue]="60">Expiring in 60 days</option>
              <option [ngValue]="90">Expiring in 90 days</option>
            </select>
          </div>
          <div class="col-md-2 d-flex gap-2 justify-content-md-end">
            <button type="button" class="btn btn-olive" (click)="load(0)">Filter</button>
            <button type="button" class="btn btn-cream" (click)="reset()">Reset</button>
          </div>
        </div>
      </div>
    </div>

    <div class="ledger-panel">
      <div class="text-secondary p-4" *ngIf="loading">Loading leases...</div>
      <div class="table-scroll" *ngIf="!loading && page && page.content.length > 0">
        <table class="table ledger-table">
          <thead>
            <tr>
              <th class="sortable" (click)="sort('leaseNumber')">Lease No. {{ sortMark('leaseNumber') }}</th>
              <th>Property &middot; Unit</th>
              <th>Tenant</th>
              <th class="sortable" (click)="sort('startDate')">Start {{ sortMark('startDate') }}</th>
              <th class="sortable" (click)="sort('endDate')">End {{ sortMark('endDate') }}</th>
              <th class="sortable text-end" (click)="sort('monthlyRent')">Rent {{ sortMark('monthlyRent') }}</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let l of page.content">
              <td><a [routerLink]="['/leases', l.leaseId]" class="table-link tabular">{{ l.leaseNumber }}</a></td>
              <td>{{ l.propertyName }} &middot; <a [routerLink]="['/units', l.unitId]" class="table-link">{{ l.unitNumber }}</a></td>
              <td>
                <div class="d-flex align-items-center gap-2">
                  <app-avatar [name]="l.tenantName" [size]="34"></app-avatar>
                  <a [routerLink]="['/tenants', l.tenantId]" class="table-link">{{ l.tenantName }}</a>
                </div>
              </td>
              <td class="tabular">{{ l.startDate | dateDmy }}</td>
              <td class="tabular">{{ l.endDate | dateDmy }}</td>
              <td class="text-end tabular fw-semibold">{{ l.monthlyRent | inr }}</td>
              <td><app-status-badge [value]="l.leaseStatus"></app-status-badge></td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-empty-state *ngIf="!loading && page && page.content.length === 0" title="No leases found" message="Create a lease or adjust your filters."></app-empty-state>
      <app-pagination *ngIf="page" [page]="page.page" [totalPages]="page.totalPages" [totalElements]="page.totalElements" (pageChange)="load($event)"></app-pagination>
    </div>
  `
})
export class LeaseListComponent implements OnInit {
  page: PageResponse<Lease> | null = null;
  counts = { active: 0, expiring: 0, upcoming: 0, expired: 0 };
  search = '';
  status: LeaseStatus | '' = '';
  expiringDays: number | null = null;
  sortBy = 'endDate';
  sortDir: 'asc' | 'desc' = 'asc';
  loading = true;
  error: string | null = null;

  constructor(private leaseService: LeaseService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    const qpExp = this.route.snapshot.queryParamMap.get('expiringDays');
    if (qpExp) this.expiringDays = Number(qpExp);
    const qpSearch = this.route.snapshot.queryParamMap.get('search');
    if (qpSearch) this.search = qpSearch;

    this.leaseService.getAll({ size: 500 }).subscribe({
      next: (all) => {
        const list = all.content;
        this.counts = {
          active: list.filter(l => l.leaseStatus === 'ACTIVE').length,
          expiring: list.filter(l => l.leaseStatus === 'ACTIVE' && l.daysRemaining <= 60).length,
          upcoming: list.filter(l => l.leaseStatus === 'UPCOMING').length,
          expired: list.filter(l => l.leaseStatus === 'EXPIRED').length
        };
      },
      error: () => {}
    });
    this.load(0);
  }

  load(pageIndex: number): void {
    this.loading = true;
    this.leaseService.getAll({ search: this.search, status: this.status, expiringDays: this.expiringDays, page: pageIndex, size: 25, sortBy: this.sortBy, sortDir: this.sortDir }).subscribe({
      next: (res) => { this.page = res; this.loading = false; },
      error: (err: ApiErrorResponse) => { this.error = err.message; this.loading = false; }
    });
  }

  sort(col: string): void {
    if (this.sortBy === col) this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    else { this.sortBy = col; this.sortDir = 'asc'; }
    this.load(0);
  }

  sortMark(col: string): string { return this.sortBy === col ? (this.sortDir === 'asc' ? '↑' : '↓') : ''; }
  reset(): void { this.search = ''; this.status = ''; this.expiringDays = null; this.load(0); }
}
