import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PropertyService } from '../../services/property.service';
import { UnitService } from '../../services/unit.service';
import { ApiErrorResponse, PageResponse, Property, RentalUnit } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';

@Component({
  selector: 'app-property-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, StatusBadgeComponent, EmptyStateComponent, PaginationComponent, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Properties</h1>
        <div class="text-secondary">Buildings, city distribution, and live occupancy across the portfolio.</div>
      </div>
      <a routerLink="/properties/new" class="btn btn-olive">+ Add Property</a>
    </div>

    <!-- Real summary cards -->
    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-olive"><div class="kpi-label">Total Properties</div><div class="kpi-value">{{ totalProperties }}</div><div class="kpi-foot">{{ cityCount }} cities</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-success"><div class="kpi-label">Active Buildings</div><div class="kpi-value is-success">{{ activeProperties }}</div><div class="kpi-foot">Open for leasing</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-terracotta"><div class="kpi-label">Total Units</div><div class="kpi-value">{{ allUnits.length }}</div><div class="kpi-foot">{{ occupiedUnits }} occupied</div></div></div></div>
      <div class="col-6 col-lg-3"><div class="stat-stage"><div class="kpi-tile accent-warning"><div class="kpi-label">Avg Occupancy</div><div class="kpi-value">{{ avgOccupancy }}%</div><div class="kpi-foot">Across active units</div></div></div></div>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error">{{ error }}</div>
    <div class="alert-success-flat mb-3" *ngIf="notice">{{ notice }}</div>

    <div class="ledger-panel mb-4">
      <div class="ledger-panel-body">
        <div class="row g-3 align-items-center">
          <div class="col-md-5"><input type="text" class="form-control" placeholder="Search code, name, city, manager..." [(ngModel)]="search" (keyup.enter)="load(0)"></div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="activeFilter" (change)="load(0)">
              <option value="">All statuses</option>
              <option value="true">Active only</option>
              <option value="false">Inactive only</option>
            </select>
          </div>
          <div class="col-md-4 d-flex gap-2 justify-content-md-end">
            <button type="button" class="btn btn-olive" (click)="load(0)">Search</button>
            <button type="button" class="btn btn-cream" (click)="reset()">Reset</button>
          </div>
        </div>
      </div>
    </div>

    <div class="text-secondary py-4" *ngIf="loading">Loading properties...</div>

    <!-- Property Cards Grid -->
    <div class="row g-4 mb-4" *ngIf="!loading && page && page.content.length > 0">
      <div class="col-md-6 col-xl-4" *ngFor="let p of page.content">
        <div class="prop-card h-100">
          <div class="prop-card-top">
            <div>
              <div class="prop-code tabular">{{ p.propertyCode }} &middot; {{ p.propertyType }}</div>
              <a [routerLink]="['/properties', p.propertyId]" class="prop-name">{{ p.propertyName }}</a>
            </div>
            <app-status-badge [value]="p.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
          </div>

          <div class="prop-meta">
            <div><strong>{{ p.city }}</strong> &mdash; {{ p.address }}</div>
            <div class="text-secondary mt-1">Manager: {{ p.managerName }}</div>
          </div>

          <div class="prop-occ mt-3">
            <div class="d-flex justify-content-between small fw-semibold mb-1 tabular">
              <span>Occupancy</span>
              <span>{{ propStats(p.propertyId).occupied }} / {{ p.unitCount }} units ({{ propStats(p.propertyId).pct }}%)</span>
            </div>
            <div class="occ-track">
              <div class="occ-fill-ok" [style.width.%]="propStats(p.propertyId).occPct"></div>
              <div class="occ-fill-vac" [style.width.%]="propStats(p.propertyId).vacPct"></div>
            </div>
            <div class="d-flex gap-3 mt-2 small text-secondary tabular">
              <span>{{ propStats(p.propertyId).vacant }} vacant</span>
              <span>{{ propStats(p.propertyId).inactive }} inactive</span>
            </div>
          </div>

          <div class="prop-actions">
            <a [routerLink]="['/properties', p.propertyId]" class="btn btn-cream btn-sm flex-fill">View</a>
            <a [routerLink]="['/properties', p.propertyId, 'edit']" class="btn btn-cream btn-sm">Edit</a>
            <button type="button" class="btn btn-cream btn-sm text-danger" (click)="pendingDelete = p">
              {{ p.unitCount > 0 ? 'Deactivate' : 'Delete' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <app-empty-state *ngIf="!loading && page && page.content.length === 0" title="No properties found" message="Add a property or clear your search."></app-empty-state>

    <div class="ledger-panel" *ngIf="page && page.totalPages > 1">
      <app-pagination [page]="page.page" [totalPages]="page.totalPages" [totalElements]="page.totalElements" (pageChange)="load($event)"></app-pagination>
    </div>

    <app-confirm-dialog
      [open]="!!pendingDelete"
      [title]="pendingDelete && pendingDelete.unitCount > 0 ? 'Deactivate Property' : 'Delete Property'"
      [message]="pendingDelete && pendingDelete.unitCount > 0
        ? 'This property has units and will be deactivated instead of deleted. Blocked while any unit has an ACTIVE or UPCOMING lease.'
        : 'Permanently delete ' + (pendingDelete?.propertyName || '') + '?'"
      [confirmLabel]="pendingDelete && pendingDelete.unitCount > 0 ? 'Deactivate' : 'Delete'"
      (confirm)="confirmRemove()"
      (cancel)="pendingDelete = null">
    </app-confirm-dialog>
  `,
  styles: [`
    .prop-card {
      background: linear-gradient(180deg, #FFFEFB 0%, #FAF3E5 100%);
      border: 1px solid #DCD0B3; border-radius: 14px; padding: 1.25rem 1.35rem;
      box-shadow: var(--shadow-1), inset 0 1px 0 rgba(255,255,255,0.85);
      display: flex; flex-direction: column;
      transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease;
    }
    .prop-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-3); }
    .prop-card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem; margin-bottom: 0.75rem; }
    .prop-code { font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #6B6255; }
    .prop-name { font-family: 'Source Serif 4', Georgia, serif; font-size: 22px; font-weight: 700; color: #2E2A24; text-decoration: none; line-height: 1.2; }
    .prop-name:hover { color: #4C5A34; }
    .prop-meta { font-size: 15px; color: #2E2A24; flex: 1; }
    .occ-track { display: flex; height: 10px; border-radius: 999px; overflow: hidden; background: #E6DAC0; }
    .occ-fill-ok { background: #3F6B45; }
    .occ-fill-vac { background: #A14F2F; }
    .prop-actions { display: flex; gap: 0.5rem; margin-top: 1.1rem; padding-top: 0.9rem; border-top: 1px solid #E5DAC2; }
  `]
})
export class PropertyListComponent implements OnInit {
  page: PageResponse<Property> | null = null;
  allUnits: RentalUnit[] = [];
  search = '';
  activeFilter = '';
  loading = true;
  error: string | null = null;
  notice: string | null = null;
  pendingDelete: Property | null = null;
  totalProperties = 0;
  activeProperties = 0;
  cityCount = 0;

  constructor(private propertyService: PropertyService, private unitService: UnitService) {}

  ngOnInit(): void {
    forkJoin({
      props: this.propertyService.getAll({ size: 25 }),
      units: this.unitService.getAll({ size: 300 })
    }).subscribe({
      next: ({ props, units }) => {
        this.page = props;
        this.allUnits = units.content;
        this.totalProperties = props.totalElements;
        this.activeProperties = props.content.filter(p => p.active).length;
        this.cityCount = new Set(props.content.map(p => p.city)).size;
        this.loading = false;
      },
      error: (err: ApiErrorResponse) => { this.error = err.message; this.loading = false; }
    });
  }

  load(pageIndex: number): void {
    this.loading = true;
    const active = this.activeFilter === '' ? null : this.activeFilter === 'true';
    this.propertyService.getAll({ search: this.search, active, page: pageIndex, size: 25 }).subscribe({
      next: (res) => { this.page = res; this.loading = false; },
      error: (err: ApiErrorResponse) => { this.error = err.message; this.loading = false; }
    });
  }

  reset(): void { this.search = ''; this.activeFilter = ''; this.load(0); }

  get occupiedUnits(): number { return this.allUnits.filter(u => u.unitStatus === 'OCCUPIED').length; }
  get avgOccupancy(): number { return this.allUnits.length ? Math.round((this.occupiedUnits / this.allUnits.length) * 100) : 0; }

  propStats(propertyId: number) {
    const units = this.allUnits.filter(u => u.propertyId === propertyId);
    const total = units.length || 1;
    const occupied = units.filter(u => u.unitStatus === 'OCCUPIED').length;
    const vacant = units.filter(u => u.unitStatus === 'VACANT').length;
    const inactive = units.filter(u => u.unitStatus === 'INACTIVE').length;
    return { occupied, vacant, inactive, pct: Math.round((occupied / total) * 100), occPct: (occupied / total) * 100, vacPct: (vacant / total) * 100 };
  }

  confirmRemove(): void {
    if (!this.pendingDelete) return;
    const target = this.pendingDelete;
    this.pendingDelete = null;
    this.propertyService.deleteOrDeactivate(target.propertyId).subscribe({
      next: () => {
        this.notice = target.unitCount > 0 ? `Property "${target.propertyName}" deactivated.` : `Property "${target.propertyName}" deleted.`;
        this.load(this.page?.page ?? 0);
      },
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }
}
