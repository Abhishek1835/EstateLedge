import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { UnitService } from '../../services/unit.service';
import { PropertyService } from '../../services/property.service';
import { ApiErrorResponse, PageResponse, Property, RentalUnit, UnitStatus } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { InrPipe } from '../../pipes/inr.pipe';

@Component({
  selector: 'app-unit-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, StatusBadgeComponent, EmptyStateComponent, PaginationComponent, ConfirmDialogComponent, InrPipe],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Rental Units</h1>
        <div class="text-secondary">0 BHK units display as Studio. Occupancy updates automatically from active leases.</div>
      </div>
      <div class="d-flex gap-2">
        <div class="btn-group" role="group" aria-label="View mode">
          <button type="button" class="btn btn-sm" [ngClass]="viewMode === 'table' ? 'btn-olive' : 'btn-cream'" (click)="viewMode = 'table'">Table</button>
          <button type="button" class="btn btn-sm" [ngClass]="viewMode === 'grid' ? 'btn-olive' : 'btn-cream'" (click)="viewMode = 'grid'">Grid</button>
        </div>
        <a routerLink="/units/new" class="btn btn-olive">+ Add Unit</a>
      </div>
    </div>

    <!-- Real summary cards -->
    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-olive"><div class="kpi-label">Total Units</div><div class="kpi-value">{{ stats.total }}</div><div class="kpi-foot">All buildings</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-success"><div class="kpi-label">Occupied</div><div class="kpi-value is-success">{{ stats.occupied }}</div><div class="kpi-foot">Active lease today</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-terracotta"><div class="kpi-label">Vacant</div><div class="kpi-value is-accent">{{ stats.vacant }}</div><div class="kpi-foot">Available now</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-muted"><div class="kpi-label">Inactive</div><div class="kpi-value">{{ stats.inactive }}</div><div class="kpi-foot">Off-market</div></div></div></div>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error">{{ error }}</div>
    <div class="alert-success-flat mb-3" *ngIf="notice">{{ notice }}</div>

    <div class="ledger-panel mb-4">
      <div class="ledger-panel-body">
        <div class="row g-3 align-items-center">
          <div class="col-md-4"><input type="text" class="form-control" placeholder="Search unit no. or property..." [(ngModel)]="search" (keyup.enter)="load(0)"></div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="propertyId" (change)="load(0)">
              <option [ngValue]="null">All properties</option>
              <option *ngFor="let p of properties" [ngValue]="p.propertyId">{{ p.propertyName }}</option>
            </select>
          </div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="status" (change)="load(0)">
              <option value="">All statuses</option>
              <option value="VACANT">Vacant</option>
              <option value="OCCUPIED">Occupied</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <div class="col-md-2 d-flex gap-2 justify-content-md-end">
            <button type="button" class="btn btn-olive" (click)="load(0)">Filter</button>
            <button type="button" class="btn btn-cream" (click)="reset()">Reset</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table view -->
    <div class="ledger-panel" *ngIf="viewMode === 'table'">
      <div class="text-secondary p-4" *ngIf="loading">Loading units...</div>
      <div class="table-scroll" *ngIf="!loading && page && page.content.length > 0">
        <table class="table ledger-table">
          <thead>
            <tr>
              <th class="sortable" (click)="sort('unitNumber')">Unit No. {{ sortMark('unitNumber') }}</th>
              <th>Property</th>
              <th class="sortable text-end" (click)="sort('floor')">Floor {{ sortMark('floor') }}</th>
              <th class="sortable" (click)="sort('bedrooms')">Layout {{ sortMark('bedrooms') }}</th>
              <th class="sortable text-end" (click)="sort('monthlyRent')">Monthly Rent {{ sortMark('monthlyRent') }}</th>
              <th>Status</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let u of page.content">
              <td><a [routerLink]="['/units', u.unitId]" class="table-link tabular">{{ u.unitNumber }}</a></td>
              <td><a [routerLink]="['/properties', u.propertyId]" class="table-link">{{ u.propertyName }}</a></td>
              <td class="text-end tabular">{{ u.floor }}</td>
              <td>{{ u.bedrooms === 0 ? 'Studio' : u.bedrooms + ' BHK' }}</td>
              <td class="text-end tabular fw-semibold">{{ u.monthlyRent | inr }}</td>
              <td><app-status-badge [value]="u.unitStatus"></app-status-badge></td>
              <td class="text-end">
                <a [routerLink]="['/units', u.unitId, 'edit']" class="btn btn-cream btn-sm me-2">Edit</a>
                <button type="button" class="btn btn-cream btn-sm text-danger" (click)="pendingDelete = u">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-empty-state *ngIf="!loading && page && page.content.length === 0" title="No units found" message="Add a unit or clear the filters."></app-empty-state>
      <app-pagination *ngIf="page" [page]="page.page" [totalPages]="page.totalPages" [totalElements]="page.totalElements" (pageChange)="load($event)"></app-pagination>
    </div>

    <!-- Grid view -->
    <ng-container *ngIf="viewMode === 'grid'">
      <div class="row g-3 mb-4" *ngIf="!loading && page && page.content.length > 0">
        <div class="col-sm-6 col-lg-4 col-xl-3" *ngFor="let u of page.content">
          <div class="unit-grid-card">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <a [routerLink]="['/units', u.unitId]" class="unit-grid-num tabular">{{ u.unitNumber }}</a>
              <app-status-badge [value]="u.unitStatus"></app-status-badge>
            </div>
            <div class="text-secondary small mb-2">{{ u.propertyName }} &middot; Floor {{ u.floor }}</div>
            <div class="d-flex justify-content-between align-items-baseline mt-auto pt-2 border-top">
              <span class="fw-semibold">{{ u.bedrooms === 0 ? 'Studio' : u.bedrooms + ' BHK' }}</span>
              <strong class="tabular">{{ u.monthlyRent | inr }}/mo</strong>
            </div>
          </div>
        </div>
      </div>
      <div class="ledger-panel" *ngIf="page">
        <app-pagination [page]="page.page" [totalPages]="page.totalPages" [totalElements]="page.totalElements" (pageChange)="load($event)"></app-pagination>
      </div>
    </ng-container>

    <app-confirm-dialog
      [open]="!!pendingDelete"
      title="Delete Unit"
      [message]="'Delete unit ' + (pendingDelete?.unitNumber || '') + '? Units with lease or maintenance history cannot be deleted.'"
      confirmLabel="Delete"
      (confirm)="confirmDelete()"
      (cancel)="pendingDelete = null">
    </app-confirm-dialog>
  `,
  styles: [`
    .unit-grid-card {
      background: linear-gradient(180deg, #FFFEFB 0%, #FAF3E5 100%);
      border: 1px solid #DCD0B3; border-radius: 12px; padding: 1.1rem;
      box-shadow: var(--shadow-1); display: flex; flex-direction: column; height: 100%;
      transition: transform 180ms ease, box-shadow 180ms ease;
    }
    .unit-grid-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-2); }
    .unit-grid-num { font-family: 'Source Serif 4', Georgia, serif; font-size: 22px; font-weight: 700; color: #4C5A34; text-decoration: none; }
  `]
})
export class UnitListComponent implements OnInit {
  page: PageResponse<RentalUnit> | null = null;
  properties: Property[] = [];
  stats = { total: 0, occupied: 0, vacant: 0, inactive: 0 };
  search = '';
  propertyId: number | null = null;
  status: UnitStatus | '' = '';
  sortBy = 'unitNumber';
  sortDir: 'asc' | 'desc' = 'asc';
  viewMode: 'table' | 'grid' = 'table';
  loading = true;
  error: string | null = null;
  notice: string | null = null;
  pendingDelete: RentalUnit | null = null;

  constructor(private unitService: UnitService, private propertyService: PropertyService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    const qpStatus = this.route.snapshot.queryParamMap.get('status') as UnitStatus | null;
    if (qpStatus) this.status = qpStatus;
    const qpSearch = this.route.snapshot.queryParamMap.get('search');
    if (qpSearch) this.search = qpSearch;

    forkJoin({
      props: this.propertyService.getAll({ size: 100 }),
      all: this.unitService.getAll({ size: 300 })
    }).subscribe({
      next: ({ props, all }) => {
        this.properties = props.content;
        this.stats = {
          total: all.totalElements,
          occupied: all.content.filter(u => u.unitStatus === 'OCCUPIED').length,
          vacant: all.content.filter(u => u.unitStatus === 'VACANT').length,
          inactive: all.content.filter(u => u.unitStatus === 'INACTIVE').length
        };
      },
      error: () => {}
    });
    this.load(0);
  }

  load(pageIndex: number): void {
    this.loading = true;
    this.unitService.getAll({ search: this.search, propertyId: this.propertyId, status: this.status, page: pageIndex, size: 25, sortBy: this.sortBy, sortDir: this.sortDir }).subscribe({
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
  reset(): void { this.search = ''; this.propertyId = null; this.status = ''; this.load(0); }

  confirmDelete(): void {
    if (!this.pendingDelete) return;
    const u = this.pendingDelete;
    this.pendingDelete = null;
    this.unitService.delete(u.unitId).subscribe({
      next: () => { this.notice = `Unit "${u.unitNumber}" deleted.`; this.load(this.page?.page ?? 0); },
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }
}
