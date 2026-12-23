import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MaintenanceService } from '../../services/maintenance.service';
import { ApiErrorResponse, MaintenancePriority, MaintenanceRequestItem, MaintenanceStatus, PageResponse } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { DateDmyPipe } from '../../pipes/date-dmy.pipe';

@Component({
  selector: 'app-maintenance-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, StatusBadgeComponent, EmptyStateComponent, PaginationComponent, DateDmyPipe],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Maintenance</h1>
        <div class="text-secondary">Forward workflow board: OPEN &rarr; ASSIGNED &rarr; IN PROGRESS &rarr; RESOLVED.</div>
      </div>
      <div class="d-flex gap-2">
        <div class="btn-group" role="group" aria-label="View mode">
          <button type="button" class="btn btn-sm" [ngClass]="viewMode === 'board' ? 'btn-olive' : 'btn-cream'" (click)="viewMode = 'board'">Board</button>
          <button type="button" class="btn btn-sm" [ngClass]="viewMode === 'table' ? 'btn-olive' : 'btn-cream'" (click)="viewMode = 'table'">Table</button>
        </div>
        <a routerLink="/maintenance/new" class="btn btn-olive">+ Log Request</a>
      </div>
    </div>

    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-muted"><div class="kpi-label">Open</div><div class="kpi-value" style="color: #9B2C2C;">{{ countBy('OPEN') }}</div><div class="kpi-foot">Awaiting assignment</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-warning"><div class="kpi-label">Assigned</div><div class="kpi-value is-warning">{{ countBy('ASSIGNED') }}</div><div class="kpi-foot">Technician allocated</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-terracotta"><div class="kpi-label">In Progress</div><div class="kpi-value is-accent">{{ countBy('IN_PROGRESS') }}</div><div class="kpi-foot">Work underway</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-success"><div class="kpi-label">Resolved</div><div class="kpi-value is-success">{{ countBy('RESOLVED') }}</div><div class="kpi-foot">Completed with notes</div></div></div></div>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error">{{ error }}</div>
    <div class="alert-success-flat mb-3" *ngIf="notice">{{ notice }}</div>

    <!-- Kanban Board View -->
    <div class="row g-3" *ngIf="viewMode === 'board'">
      <div class="col-md-6 col-xl-3" *ngFor="let col of columns">
        <div class="board-col">
          <div class="board-col-head">
            <span>{{ col.label }}</span>
            <span class="panel-count-pill tabular">{{ itemsFor(col.status).length }}</span>
          </div>
          <div class="board-col-body">
            <div class="ticket-card" *ngFor="let r of itemsFor(col.status).slice(0, 18)">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <a [routerLink]="['/maintenance', r.requestId]" class="table-link">{{ r.unitNumber }}</a>
                <app-status-badge [value]="r.priority"></app-status-badge>
              </div>
              <div class="fw-semibold mb-1">{{ r.issueCategory }}</div>
              <div class="text-secondary small mb-2 text-truncate">{{ r.description }}</div>
              <div class="d-flex justify-content-between align-items-center small text-secondary tabular mb-2">
                <span>{{ r.requestDate | dateDmy }}</span>
                <span [class.text-danger]="r.status !== 'RESOLVED' && r.daysOpen > 7">{{ r.daysOpen }}d</span>
              </div>
              <div *ngIf="nextStep(r.status) as next" class="pt-2 border-top">
                <button *ngIf="next !== 'RESOLVED'" type="button" class="btn btn-cream btn-sm w-100" (click)="advance(r, next)">
                  Move to {{ next.replace('_', ' ') }} &rarr;
                </button>
                <a *ngIf="next === 'RESOLVED'" [routerLink]="['/maintenance', r.requestId]" class="btn btn-olive btn-sm w-100">
                  Resolve with Notes &rarr;
                </a>
              </div>
            </div>
            <div class="text-secondary small text-center py-3" *ngIf="itemsFor(col.status).length === 0">No requests</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Table View -->
    <div class="ledger-panel" *ngIf="viewMode === 'table'">
      <div class="ledger-panel-body border-bottom">
        <div class="row g-3 align-items-center">
          <div class="col-md-4"><input type="text" class="form-control" placeholder="Search category, unit, tenant..." [(ngModel)]="search" (keyup.enter)="load(0)"></div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="status" (change)="load(0)">
              <option value="">All statuses</option>
              <option value="OPEN">Open</option><option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option><option value="RESOLVED">Resolved</option>
            </select>
          </div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="priority" (change)="load(0)">
              <option value="">All priorities</option>
              <option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option>
            </select>
          </div>
          <div class="col-md-2 d-flex gap-2 justify-content-md-end">
            <button type="button" class="btn btn-olive" (click)="load(0)">Filter</button>
            <button type="button" class="btn btn-cream" (click)="reset()">Reset</button>
          </div>
        </div>
      </div>
      <div class="table-scroll" *ngIf="!loading && page && page.content.length > 0">
        <table class="table ledger-table">
          <thead><tr><th>Date</th><th>Unit</th><th>Property</th><th>Tenant</th><th>Category</th><th>Priority</th><th>Status</th><th class="text-end">Days</th></tr></thead>
          <tbody>
            <tr *ngFor="let r of page.content">
              <td class="tabular"><a [routerLink]="['/maintenance', r.requestId]" class="table-link">{{ r.requestDate | dateDmy }}</a></td>
              <td>{{ r.unitNumber }}</td>
              <td>{{ r.propertyName }}</td>
              <td>{{ r.tenantName }}</td>
              <td>{{ r.issueCategory }}</td>
              <td><app-status-badge [value]="r.priority"></app-status-badge></td>
              <td><app-status-badge [value]="r.status"></app-status-badge></td>
              <td class="text-end tabular" [class.text-danger]="r.status !== 'RESOLVED' && r.daysOpen > 7">{{ r.daysOpen }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-empty-state *ngIf="!loading && page && page.content.length === 0" title="No maintenance requests found" message="Log a request or clear filters."></app-empty-state>
      <app-pagination *ngIf="page" [page]="page.page" [totalPages]="page.totalPages" [totalElements]="page.totalElements" (pageChange)="load($event)"></app-pagination>
    </div>
  `,
  styles: [`
    .board-col {
      background: #EFE7D4; border: 1px solid #C5B490; border-radius: 14px;
      display: flex; flex-direction: column; height: 70vh; overflow: hidden;
      box-shadow: var(--shadow-1);
    }
    .board-col-head {
      padding: 0.85rem 1rem; border-bottom: 1px solid #DCD0B3;
      background: #E8DEC7; font-weight: 700; font-size: 15px;
      display: flex; align-items: center; justify-content: space-between;
    }
    .board-col-body { flex: 1; overflow-y: auto; padding: 0.75rem; display: flex; flex-direction: column; gap: 0.75rem; }
    .ticket-card {
      background: #FFFBF2; border: 1px solid #DCD0B3; border-radius: 10px; padding: 0.9rem;
      box-shadow: 0 2px 5px rgba(74, 56, 32, 0.06); font-size: 14.5px;
      transition: transform 160ms ease, box-shadow 160ms ease;
    }
    .ticket-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-2); }
  `]
})
export class MaintenanceListComponent implements OnInit {
  allItems: MaintenanceRequestItem[] = [];
  page: PageResponse<MaintenanceRequestItem> | null = null;
  columns: { label: string; status: MaintenanceStatus }[] = [
    { label: 'Open', status: 'OPEN' },
    { label: 'Assigned', status: 'ASSIGNED' },
    { label: 'In Progress', status: 'IN_PROGRESS' },
    { label: 'Resolved', status: 'RESOLVED' }
  ];
  viewMode: 'board' | 'table' = 'board';
  search = '';
  status: MaintenanceStatus | '' = '';
  priority: MaintenancePriority | '' = '';
  loading = true;
  error: string | null = null;
  notice: string | null = null;

  constructor(private maintenanceService: MaintenanceService) {}

  ngOnInit(): void {
    this.loadAll();
    this.load(0);
  }

  loadAll(): void {
    this.maintenanceService.getAll({ size: 250 }).subscribe({
      next: (res) => this.allItems = res.content,
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }

  load(pageIndex: number): void {
    this.loading = true;
    this.maintenanceService.getAll({ search: this.search, status: this.status, priority: this.priority, page: pageIndex, size: 25 }).subscribe({
      next: (res) => { this.page = res; this.loading = false; },
      error: (err: ApiErrorResponse) => { this.error = err.message; this.loading = false; }
    });
  }

  itemsFor(s: MaintenanceStatus): MaintenanceRequestItem[] { return this.allItems.filter(i => i.status === s); }
  countBy(s: MaintenanceStatus): number { return this.itemsFor(s).length; }
  nextStep(s: MaintenanceStatus): MaintenanceStatus | null {
    if (s === 'OPEN') return 'ASSIGNED';
    if (s === 'ASSIGNED') return 'IN_PROGRESS';
    if (s === 'IN_PROGRESS') return 'RESOLVED';
    return null;
  }

  advance(r: MaintenanceRequestItem, next: MaintenanceStatus): void {
    this.error = null;
    this.notice = null;
    this.maintenanceService.updateStatus(r.requestId, { status: next }).subscribe({
      next: () => {
        this.notice = `Request #${r.requestId} moved to ${next.replace('_', ' ')}.`;
        this.loadAll();
        this.load(this.page?.page ?? 0);
      },
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }

  reset(): void { this.search = ''; this.status = ''; this.priority = ''; this.load(0); }
}
