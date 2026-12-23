import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { DashboardService } from '../services/dashboard.service';
import { PropertyService } from '../services/property.service';
import { UnitService } from '../services/unit.service';
import { LeaseService } from '../services/lease.service';
import { MaintenanceService } from '../services/maintenance.service';
import { ApiErrorResponse, DashboardSummary, Lease, MaintenanceRequestItem, Property, RentalUnit } from '../models/models';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { EmptyStateComponent } from '../shared/empty-state.component';
import { InrPipe } from '../pipes/inr.pipe';
import { DateDmyPipe } from '../pipes/date-dmy.pipe';

interface FloorGroup {
  floor: number;
  units: (RentalUnit & { activeTenantName?: string })[];
}

interface PropertyOccRow {
  propertyId: number;
  propertyName: string;
  city: string;
  occupied: number;
  vacant: number;
  inactive: number;
  total: number;
  occupiedPct: number;
}

interface MonthExpiry {
  label: string;
  count: number;
  pct: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, StatusBadgeComponent, EmptyStateComponent, InrPipe, DateDmyPipe],
  template: `
    <div class="alert-danger-flat mb-3" *ngIf="error" role="alert">{{ error }}</div>

    <!-- Skeleton loader -->
    <div class="row g-3 mb-4" *ngIf="loading && !summary">
      <div class="col-6 col-md-4 col-xl-2" *ngFor="let i of [1,2,3,4,5,6]">
        <div class="kpi-tile">
          <div class="skeleton-block mb-3" style="width: 60%; height: 14px;"></div>
          <div class="skeleton-block mb-2" style="width: 50%; height: 42px;"></div>
          <div class="skeleton-block" style="width: 75%; height: 12px;"></div>
        </div>
      </div>
    </div>

    <ng-container *ngIf="summary">
      <!-- 1. Raised 3D KPI Stat Cards (44px numbers) -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-md-4 col-xl-2 stagger-item stagger-1">
          <div class="stat-stage"><div class="kpi-tile accent-olive">
            <div class="kpi-head"><span class="kpi-label">Total Units</span><span class="kpi-icon-wrap is-olive">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 21V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v16"/><path d="M16 10h3a1 1 0 0 1 1 1v10"/><path d="M2 21h20"/></svg>
            </span></div>
            <div class="kpi-value">{{ display.totalUnits }}</div>
            <div class="kpi-foot">{{ properties.length }} properties</div>
          </div></div>
        </div>

        <div class="col-6 col-md-4 col-xl-2 stagger-item stagger-2">
          <div class="stat-stage"><div class="kpi-tile accent-success">
            <div class="kpi-head"><span class="kpi-label">Occupied</span><span class="kpi-icon-wrap is-success">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
            </span></div>
            <div class="kpi-value is-success">{{ display.occupiedUnits }}</div>
            <div class="kpi-foot">{{ occupiedPct }}% occupancy</div>
          </div></div>
        </div>

        <div class="col-6 col-md-4 col-xl-2 stagger-item stagger-3">
          <div class="stat-stage"><div class="kpi-tile accent-terracotta">
            <div class="kpi-head"><span class="kpi-label">Vacant</span><span class="kpi-icon-wrap is-terracotta">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17"/><path d="M3 21h18"/></svg>
            </span></div>
            <div class="kpi-value is-accent">{{ display.vacantUnits }}</div>
            <div class="kpi-foot">Ready to lease</div>
          </div></div>
        </div>

        <div class="col-6 col-md-4 col-xl-2 stagger-item stagger-4">
          <div class="stat-stage"><div class="kpi-tile accent-muted">
            <div class="kpi-head"><span class="kpi-label">Inactive</span><span class="kpi-icon-wrap">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 12h6"/></svg>
            </span></div>
            <div class="kpi-value">{{ display.inactiveUnits }}</div>
            <div class="kpi-foot">Off-market</div>
          </div></div>
        </div>

        <div class="col-6 col-md-4 col-xl-2 stagger-item stagger-5">
          <div class="stat-stage"><div class="kpi-tile accent-olive">
            <div class="kpi-head"><span class="kpi-label">Active Leases</span><span class="kpi-icon-wrap is-olive">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
            </span></div>
            <div class="kpi-value">{{ display.activeLeases }}</div>
            <div class="kpi-foot">{{ summary.expiringLeases.length }} expiring &le;60d</div>
          </div></div>
        </div>

        <div class="col-6 col-md-4 col-xl-2 stagger-item stagger-6">
          <div class="stat-stage"><div class="kpi-tile accent-warning">
            <div class="kpi-head"><span class="kpi-label">Open Requests</span><span class="kpi-icon-wrap is-warning">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4z"/></svg>
            </span></div>
            <div class="kpi-value is-warning">{{ display.openMaintenanceRequests }}</div>
            <div class="kpi-foot">{{ summary.overdueRequests.length }} &gt; 7 days old</div>
          </div></div>
        </div>
      </div>

      <!-- 2. Drag-to-Rotate 3D Isometric Building + Occupancy Donut -->
      <div class="row g-4 mb-4">
        <div class="col-xl-8">
          <section class="ledger-panel h-100 stagger-item stagger-2">
            <div class="ledger-panel-header">
              <div class="panel-heading-group">
                <span>Interactive 3D Building View</span>
                <span class="panel-count-pill" *ngIf="selectedProperty">{{ selectedProperty.city }}</span>
              </div>
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <select class="form-select" style="width: 240px;" [(ngModel)]="selectedPropertyId" (change)="selectProperty(selectedPropertyId!)" aria-label="Select property">
                  <option *ngFor="let p of properties" [ngValue]="p.propertyId">{{ p.propertyName }} ({{ p.city }})</option>
                </select>
                <button type="button" class="btn btn-cream btn-sm" (click)="resetRotation()">Reset View</button>
              </div>
            </div>

            <div class="ledger-panel-body iso-card-body position-relative"
                 (pointerdown)="startDrag($event)"
                 (pointermove)="onDrag($event)"
                 (pointerup)="stopDrag()"
                 (pointerleave)="stopDrag()"
                 [class.is-dragging]="dragging">

              <div class="iso-viewport" *ngIf="floorGroups.length > 0; else noUnits">
                <div class="iso-scene" [style.transform]="'rotateX(' + rotX + 'deg) rotateZ(' + rotZ + 'deg)'">
                  <div class="iso-ground-shadow"></div>
                  <div class="iso-floor" *ngFor="let fg of floorGroups">
                    <div class="iso-floor-label tabular">F{{ fg.floor }}</div>
                    <div class="iso-units-row">
                      <button type="button"
                              *ngFor="let u of fg.units"
                              class="iso-unit"
                              [ngClass]="'status-' + u.unitStatus.toLowerCase()"
                              (mouseenter)="hoveredUnit = u"
                              (mouseleave)="hoveredUnit = null"
                              (focus)="hoveredUnit = u"
                              (blur)="hoveredUnit = null"
                              (click)="onUnitClick($event, u.unitId)">
                        <span class="iso-face iso-top">{{ u.unitNumber }}</span>
                        <span class="iso-face iso-front">{{ formatBedroomsShort(u.bedrooms) }}</span>
                        <span class="iso-face iso-side"></span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <ng-template #noUnits>
                <app-empty-state title="No units in this property" message="Add units to inspect this building in 3D."></app-empty-state>
              </ng-template>

              <div class="iso-inspector" *ngIf="hoveredUnit">
                <div class="inspector-top">
                  <strong class="tabular">Unit {{ hoveredUnit.unitNumber }}</strong>
                  <app-status-badge [value]="hoveredUnit.unitStatus"></app-status-badge>
                </div>
                <div class="inspector-row"><span>Layout</span><strong>{{ formatBedrooms(hoveredUnit.bedrooms) }} &middot; Floor {{ hoveredUnit.floor }}</strong></div>
                <div class="inspector-row" *ngIf="hoveredUnit.activeTenantName"><span>Tenant</span><strong>{{ hoveredUnit.activeTenantName }}</strong></div>
                <div class="inspector-row"><span>Monthly Rent</span><strong class="tabular">{{ hoveredUnit.monthlyRent | inr }}</strong></div>
                <div class="inspector-hint">Click block to open unit page</div>
              </div>

              <div class="iso-legend">
                <span class="legend-item"><span class="legend-swatch is-occupied"></span>Occupied</span>
                <span class="legend-item"><span class="legend-swatch is-vacant"></span>Vacant</span>
                <span class="legend-item"><span class="legend-swatch is-inactive"></span>Inactive</span>
                <span class="ms-auto text-secondary small">Drag background to rotate &middot; Click unit to open</span>
              </div>
            </div>
          </section>
        </div>

        <!-- Occupancy Donut -->
        <div class="col-xl-4">
          <section class="ledger-panel h-100 stagger-item stagger-3">
            <div class="ledger-panel-header">
              <span>Portfolio Occupancy</span>
              <span class="panel-count-pill tabular">{{ summary.totalUnits }} units</span>
            </div>
            <div class="ledger-panel-body d-flex flex-column justify-content-center align-items-center">
              <div class="donut-wrap my-2">
                <svg viewBox="0 0 180 180" class="donut-svg" role="img" [attr.aria-label]="'Occupied ' + occupiedPct + ' percent'">
                  <circle cx="90" cy="90" r="68" fill="none" stroke="#EAE0C9" stroke-width="24"/>
                  <circle cx="90" cy="90" r="68" fill="none" stroke="#3F6B45" stroke-width="24"
                          [attr.stroke-dasharray]="occupiedDash" stroke-dashoffset="0" transform="rotate(-90 90 90)" class="donut-seg"/>
                  <circle cx="90" cy="90" r="68" fill="none" stroke="#A14F2F" stroke-width="24"
                          [attr.stroke-dasharray]="vacantDash" [attr.stroke-dashoffset]="vacantOffset" transform="rotate(-90 90 90)" class="donut-seg"/>
                  <circle cx="90" cy="90" r="68" fill="none" stroke="#948B7C" stroke-width="24"
                          [attr.stroke-dasharray]="inactiveDash" [attr.stroke-dashoffset]="inactiveOffset" transform="rotate(-90 90 90)" class="donut-seg"/>
                </svg>
                <div class="donut-center">
                  <div class="donut-pct tabular">{{ occupiedPct }}%</div>
                  <div class="donut-sub">Occupied</div>
                </div>
              </div>
              <div class="donut-stats w-100 mt-3">
                <div class="donut-stat-row"><span><span class="legend-swatch is-occupied"></span>Occupied</span><strong class="tabular">{{ summary.occupiedUnits }} ({{ occupiedPct }}%)</strong></div>
                <div class="donut-stat-row"><span><span class="legend-swatch is-vacant"></span>Vacant</span><strong class="tabular">{{ summary.vacantUnits }} ({{ vacantPct }}%)</strong></div>
                <div class="donut-stat-row"><span><span class="legend-swatch is-inactive"></span>Inactive</span><strong class="tabular">{{ summary.inactiveUnits }} ({{ inactivePct }}%)</strong></div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <!-- 3. Real Data Charts Row: Occupancy by Property, Expiries by Month, Requests by Status -->
      <div class="row g-4 mb-4">
        <div class="col-xl-5">
          <section class="ledger-panel h-100 stagger-item stagger-3">
            <div class="ledger-panel-header"><span>Occupancy by Property</span><span class="small text-secondary">{{ propertyOccRows.length }} buildings</span></div>
            <div class="ledger-panel-body chart-scroll">
              <div class="prop-occ-row" *ngFor="let row of propertyOccRows">
                <div class="d-flex justify-content-between align-items-baseline mb-1">
                  <a [routerLink]="['/properties', row.propertyId]" class="table-link text-truncate me-2">{{ row.propertyName }}</a>
                  <span class="tabular small fw-semibold">{{ row.occupied }}/{{ row.total }} ({{ row.occupiedPct }}%)</span>
                </div>
                <div class="stacked-bar">
                  <div class="sb-occ" [style.width.%]="(row.occupied / row.total) * 100"></div>
                  <div class="sb-vac" [style.width.%]="(row.vacant / row.total) * 100"></div>
                  <div class="sb-ina" [style.width.%]="(row.inactive / row.total) * 100"></div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div class="col-xl-4">
          <section class="ledger-panel h-100 stagger-item stagger-4">
            <div class="ledger-panel-header"><span>Lease Expiries by Month</span><span class="small text-secondary">Next 12 mo</span></div>
            <div class="ledger-panel-body d-flex flex-column justify-content-end">
              <div class="month-bars">
                <div class="month-col" *ngFor="let m of expiryByMonth" [title]="m.label + ': ' + m.count + ' leases'">
                  <div class="month-val tabular">{{ m.count || '' }}</div>
                  <div class="month-bar-track">
                    <div class="month-bar-fill" [style.height.%]="m.pct"></div>
                  </div>
                  <div class="month-lbl">{{ m.label }}</div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div class="col-xl-3">
          <section class="ledger-panel h-100 stagger-item stagger-5">
            <div class="ledger-panel-header"><span>Requests by Status</span><span class="panel-count-pill tabular">{{ totalRequests }}</span></div>
            <div class="ledger-panel-body d-flex flex-column justify-content-center gap-3">
              <div *ngFor="let st of requestStatusRows">
                <div class="d-flex justify-content-between mb-1">
                  <span class="fw-semibold">{{ st.label }}</span>
                  <span class="tabular fw-bold">{{ st.count }}</span>
                </div>
                <div class="status-track">
                  <div class="status-fill" [style.background]="st.color" [style.width.%]="st.pct"></div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <!-- 4. Expiring Leases Timeline (Next 60 Days) -->
      <section class="ledger-panel mb-4 stagger-item stagger-4">
        <div class="ledger-panel-header">
          <div class="panel-heading-group">
            <span>Expiring Leases (Next 60 Days)</span>
            <span class="panel-count-pill is-warning">{{ summary.expiringLeases.length }}</span>
          </div>
          <a routerLink="/leases" [queryParams]="{ expiringDays: 60 }" class="table-link">View all &rarr;</a>
        </div>
        <div class="ledger-panel-body chart-scroll" *ngIf="summary.expiringLeases.length > 0; else noExpiring">
          <div class="expiry-timeline">
            <a *ngFor="let l of summary.expiringLeases" [routerLink]="['/leases', l.leaseId]" class="timeline-row">
              <div class="timeline-marker" [class.is-urgent]="l.daysRemaining <= 20" [class.is-soon]="l.daysRemaining > 20 && l.daysRemaining <= 40"></div>
              <div class="timeline-main">
                <div class="d-flex justify-content-between align-items-baseline flex-wrap gap-2">
                  <div>
                    <strong class="tabular">{{ l.leaseNumber }}</strong>
                    <span class="text-secondary"> &middot; {{ l.propertyName }} &middot; Unit {{ l.unitNumber }}</span>
                    <span class="text-secondary d-none d-md-inline"> &middot; {{ l.tenantName }}</span>
                  </div>
                  <div class="tabular fw-semibold">Ends {{ l.endDate | dateDmy }} &middot; {{ l.monthlyRent | inr }}/mo</div>
                </div>
                <div class="timeline-bar-wrap">
                  <div class="timeline-bar">
                    <div class="timeline-bar-fill"
                         [class.is-urgent]="l.daysRemaining <= 20"
                         [class.is-soon]="l.daysRemaining > 20 && l.daysRemaining <= 40"
                         [style.width.%]="expiryBarPct(l.daysRemaining)">
                    </div>
                  </div>
                  <span class="timeline-days tabular" [class.text-danger]="l.daysRemaining <= 20">{{ l.daysRemaining }} days left</span>
                </div>
              </div>
            </a>
          </div>
        </div>
        <ng-template #noExpiring>
          <app-empty-state title="No upcoming expiries" message="No active leases expire within the next 60 days."></app-empty-state>
        </ng-template>
      </section>

      <!-- 5. Vacant Units & Overdue Requests -->
      <div class="row g-4">
        <div class="col-lg-6">
          <section class="ledger-panel h-100">
            <div class="ledger-panel-header">
              <div class="panel-heading-group">
                <span>Vacant Units</span>
                <span class="panel-count-pill is-terracotta">{{ summary.vacantUnitList.length }}</span>
              </div>
              <a routerLink="/units" [queryParams]="{ status: 'VACANT' }" class="table-link">All vacant &rarr;</a>
            </div>
            <div class="table-responsive" style="max-height: 420px; overflow: auto;" *ngIf="summary.vacantUnitList.length > 0; else noVacant">
              <table class="table ledger-table">
                <thead><tr><th>Unit</th><th>Property</th><th>Layout</th><th class="text-end">Rent</th><th class="text-end">Action</th></tr></thead>
                <tbody>
                  <tr *ngFor="let u of summary.vacantUnitList.slice(0, 12)">
                    <td><a [routerLink]="['/units', u.unitId]" class="table-link">{{ u.unitNumber }}</a></td>
                    <td>{{ u.propertyName }}</td>
                    <td>{{ formatBedrooms(u.bedrooms) }}</td>
                    <td class="text-end tabular fw-semibold">{{ u.monthlyRent | inr }}</td>
                    <td class="text-end"><a routerLink="/leases/new" [queryParams]="{ unitId: u.unitId }" class="row-action-link">Lease</a></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noVacant><app-empty-state title="No vacant units" message="All active units are occupied."></app-empty-state></ng-template>
          </section>
        </div>

        <div class="col-lg-6">
          <section class="ledger-panel h-100">
            <div class="ledger-panel-header">
              <div class="panel-heading-group">
                <span>Overdue Requests (&gt; 7 Days)</span>
                <span class="panel-count-pill is-danger">{{ summary.overdueRequests.length }}</span>
              </div>
              <a routerLink="/maintenance" class="table-link">Open board &rarr;</a>
            </div>
            <div class="table-responsive" style="max-height: 420px; overflow: auto;" *ngIf="summary.overdueRequests.length > 0; else noOverdue">
              <table class="table ledger-table">
                <thead><tr><th>Unit</th><th>Category</th><th>Priority</th><th>Status</th><th class="text-end">Age</th></tr></thead>
                <tbody>
                  <tr *ngFor="let r of summary.overdueRequests.slice(0, 12)">
                    <td><a [routerLink]="['/maintenance', r.requestId]" class="table-link">{{ r.unitNumber }}</a></td>
                    <td>{{ r.issueCategory }}</td>
                    <td><app-status-badge [value]="r.priority"></app-status-badge></td>
                    <td><app-status-badge [value]="r.status"></app-status-badge></td>
                    <td class="text-end tabular fw-bold" style="color: #9B2C2C;">{{ r.daysOpen }}d</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noOverdue><app-empty-state title="No overdue requests" message="Everything is within SLA."></app-empty-state></ng-template>
          </section>
        </div>
      </div>
    </ng-container>
  `,
  styles: [`
    .iso-card-body {
      min-height: 410px;
      display: flex; flex-direction: column; justify-content: space-between;
      background: radial-gradient(circle at 50% 42%, #FFFEFB 0%, #F5ECD9 100%);
      cursor: grab;
      user-select: none;
    }
    .iso-card-body.is-dragging { cursor: grabbing; }
    .iso-viewport {
      flex: 1; display: flex; align-items: center; justify-content: center;
      padding: 2.5rem 1rem 2rem; perspective: 1300px; overflow: hidden;
    }
    .iso-scene {
      position: relative;
      display: flex; flex-direction: column-reverse; gap: 1.3rem;
      transform-style: preserve-3d;
      transition: transform 90ms linear;
      padding: 0.75rem 1.8rem;
    }
    .iso-ground-shadow {
      position: absolute; inset: -16px;
      background: rgba(74, 56, 32, 0.14);
      border-radius: 20px;
      transform: translateZ(-28px) translate(16px, 20px);
      filter: blur(12px);
      pointer-events: none;
    }
    .iso-floor {
      display: flex; align-items: center; gap: 0.85rem;
      padding: 0.6rem 0.9rem;
      background: #E8DEC7; border: 1px solid #C5B490; border-radius: 10px;
      box-shadow: 10px 12px 0 #D3C3A3, 18px 22px 24px rgba(74, 56, 32, 0.15);
      transform-style: preserve-3d;
    }
    .iso-floor-label { font-size: 13px; font-weight: 700; color: #5C5347; width: 28px; text-align: center; }
    .iso-units-row { display: flex; gap: 0.9rem; transform-style: preserve-3d; }
    .iso-unit {
      position: relative; width: 82px; height: 58px;
      border: 0; padding: 0; background: transparent; cursor: pointer;
      transform-style: preserve-3d; transform: translateZ(20px);
      transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .iso-unit:hover, .iso-unit:focus-visible { transform: translateZ(42px); }
    .iso-face {
      position: absolute; display: flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 700; color: #FFFBF2;
      border: 1px solid rgba(46, 42, 36, 0.18);
    }
    .iso-top { inset: 0; border-radius: 6px; box-shadow: inset 0 2px 0 rgba(255,255,255,0.28); }
    .iso-front {
      left: 0; right: 0; bottom: -20px; height: 20px; font-size: 10px; font-weight: 600;
      transform-origin: top center; transform: rotateX(-90deg);
    }
    .iso-side {
      top: 0; bottom: 0; right: -20px; width: 20px;
      transform-origin: left center; transform: rotateY(90deg);
    }
    .status-occupied .iso-top { background: #4C5A34; }
    .status-occupied .iso-front { background: #3B4728; }
    .status-occupied .iso-side { background: #2D361E; }
    .status-vacant .iso-top { background: #A14F2F; }
    .status-vacant .iso-front { background: #843E23; }
    .status-vacant .iso-side { background: #6A301A; }
    .status-inactive .iso-top { background: #948B7C; }
    .status-inactive .iso-front { background: #7A7265; }
    .status-inactive .iso-side { background: #615B50; }

    .iso-inspector {
      position: absolute; top: 1rem; right: 1rem; width: 255px;
      background: #FFFBF2; border: 1px solid #C5B490; border-radius: 12px;
      padding: 0.85rem 1rem; box-shadow: var(--shadow-3); pointer-events: none; z-index: 6; font-size: 14.5px;
    }
    .inspector-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; }
    .inspector-row { display: flex; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.25rem; color: #6B6255; }
    .inspector-row strong { color: #2E2A24; text-align: right; }
    .inspector-hint { font-size: 12.5px; color: #6B6255; margin-top: 0.4rem; border-top: 1px solid #EAE0C9; padding-top: 0.35rem; }

    .iso-legend {
      display: flex; align-items: center; gap: 1.1rem; flex-wrap: wrap;
      border-top: 1px solid #E5DAC2; padding-top: 0.75rem; font-size: 14.5px; font-weight: 600;
    }
    .legend-item { display: inline-flex; align-items: center; gap: 0.4rem; }
    .legend-swatch { display: inline-block; width: 13px; height: 13px; border-radius: 4px; }
    .legend-swatch.is-occupied { background: #3F6B45; }
    .legend-swatch.is-vacant { background: #A14F2F; }
    .legend-swatch.is-inactive { background: #948B7C; }

    /* Donut */
    .donut-wrap { position: relative; width: 190px; height: 190px; }
    .donut-svg { width: 100%; height: 100%; display: block; }
    .donut-seg { transition: stroke-dasharray 300ms ease-out; }
    .donut-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .donut-pct { font-family: 'Source Serif 4', Georgia, serif; font-size: 36px; font-weight: 700; color: #2E2A24; line-height: 1; }
    .donut-sub { font-size: 13px; color: #6B6255; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 0.2rem; }
    .donut-stats { display: flex; flex-direction: column; gap: 0.55rem; }
    .donut-stat-row {
      display: flex; justify-content: space-between; align-items: center; font-size: 15.5px;
      padding: 0.48rem 0.75rem; background: #F6EFE0; border: 1px solid #E5DAC2; border-radius: 9px;
    }
    .donut-stat-row span { display: inline-flex; align-items: center; gap: 0.5rem; }

    /* Charts */
    .chart-scroll { max-height: 360px; overflow-y: auto; }
    .prop-occ-row { margin-bottom: 0.75rem; font-size: 14.5px; }
    .stacked-bar { display: flex; height: 11px; border-radius: 6px; overflow: hidden; background: #EAE0C9; }
    .sb-occ { background: #3F6B45; }
    .sb-vac { background: #A14F2F; }
    .sb-ina { background: #948B7C; }

    .month-bars { display: grid; grid-template-columns: repeat(12, 1fr); gap: 6px; align-items: end; height: 220px; }
    .month-col { display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
    .month-val { font-size: 12px; font-weight: 700; color: #4C5A34; margin-bottom: 3px; min-height: 16px; }
    .month-bar-track { width: 100%; flex: 1; background: #EFE7D5; border-radius: 5px; display: flex; align-items: flex-end; overflow: hidden; }
    .month-bar-fill { width: 100%; background: linear-gradient(180deg, #5B6D3D 0%, #4C5A34 100%); border-radius: 5px 5px 0 0; transition: height 300ms ease-out; }
    .month-lbl { font-size: 11.5px; font-weight: 600; color: #6B6255; margin-top: 5px; }

    .status-track { height: 12px; background: #EFE7D5; border-radius: 999px; overflow: hidden; }
    .status-fill { height: 100%; border-radius: 999px; transition: width 300ms ease-out; }

    /* Timeline */
    .expiry-timeline { display: flex; flex-direction: column; gap: 0.7rem; }
    .timeline-row {
      display: flex; align-items: center; gap: 0.9rem;
      padding: 0.75rem 1rem; border-radius: 10px;
      border: 1px solid #E5DAC2; background: #FFFDFA;
      text-decoration: none; color: #2E2A24; font-size: 15.5px;
      transition: transform 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
    }
    .timeline-row:hover { background: #F3EBDA; transform: translateX(4px); box-shadow: var(--shadow-1); }
    .timeline-marker { width: 12px; height: 12px; border-radius: 50%; background: #4C5A34; flex-shrink: 0; box-shadow: 0 0 0 4px #ECEFE6; }
    .timeline-marker.is-soon { background: #8A5A0B; box-shadow: 0 0 0 4px #FAF2E0; }
    .timeline-marker.is-urgent { background: #9B2C2C; box-shadow: 0 0 0 4px #F9E8E8; }
    .timeline-main { flex: 1; min-width: 0; }
    .timeline-bar-wrap { display: flex; align-items: center; gap: 0.85rem; margin-top: 0.45rem; }
    .timeline-bar { flex: 1; height: 8px; background: #EAE0C9; border-radius: 999px; overflow: hidden; }
    .timeline-bar-fill { height: 100%; background: #4C5A34; border-radius: 999px; }
    .timeline-bar-fill.is-soon { background: #8A5A0B; }
    .timeline-bar-fill.is-urgent { background: #9B2C2C; }
    .timeline-days { font-size: 14px; font-weight: 700; min-width: 96px; text-align: right; color: #4C5A34; }
  `]
})
export class DashboardComponent implements OnInit {
  summary: DashboardSummary | null = null;
  properties: Property[] = [];
  allUnits: RentalUnit[] = [];
  activeLeases: Lease[] = [];
  allRequests: MaintenanceRequestItem[] = [];
  selectedPropertyId: number | null = null;
  floorGroups: FloorGroup[] = [];
  hoveredUnit: (RentalUnit & { activeTenantName?: string }) | null = null;

  propertyOccRows: PropertyOccRow[] = [];
  expiryByMonth: MonthExpiry[] = [];
  requestStatusRows: { label: string; count: number; pct: number; color: string }[] = [];
  totalRequests = 0;

  // Drag-to-rotate state
  rotX = 56;
  rotZ = -26;
  dragging = false;
  private dragMoved = false;
  private lastX = 0;
  private lastY = 0;

  display = { totalUnits: 0, occupiedUnits: 0, vacantUnits: 0, inactiveUnits: 0, activeLeases: 0, openMaintenanceRequests: 0 };
  loading = true;
  error: string | null = null;
  private readonly circumference = 2 * Math.PI * 68;

  constructor(
    private dashboardService: DashboardService,
    private propertyService: PropertyService,
    private unitService: UnitService,
    private leaseService: LeaseService,
    private maintenanceService: MaintenanceService,
    private router: Router
  ) {}

  ngOnInit(): void {
    forkJoin({
      summary: this.dashboardService.getSummary(),
      properties: this.propertyService.getAll({ size: 50 }),
      units: this.unitService.getAll({ size: 300 }),
      leases: this.leaseService.getAll({ status: 'ACTIVE', size: 300 }),
      requests: this.maintenanceService.getAll({ size: 250 })
    }).subscribe({
      next: ({ summary, properties, units, leases, requests }) => {
        this.summary = summary;
        this.properties = properties.content;
        this.allUnits = units.content;
        this.activeLeases = leases.content;
        this.allRequests = requests.content;
        this.loading = false;

        this.animateCounts(summary);
        this.buildCharts();
        if (this.properties.length > 0) this.selectProperty(this.properties[0].propertyId);
      },
      error: (err: ApiErrorResponse) => { this.error = err.message; this.loading = false; }
    });
  }

  private buildCharts(): void {
    // 1. Occupancy by property
    this.propertyOccRows = this.properties.map((p) => {
      const pu = this.allUnits.filter(u => u.propertyId === p.propertyId);
      const occupied = pu.filter(u => u.unitStatus === 'OCCUPIED').length;
      const vacant = pu.filter(u => u.unitStatus === 'VACANT').length;
      const inactive = pu.filter(u => u.unitStatus === 'INACTIVE').length;
      const total = pu.length || 1;
      return {
        propertyId: p.propertyId,
        propertyName: p.propertyName,
        city: p.city,
        occupied, vacant, inactive, total: pu.length,
        occupiedPct: Math.round((occupied / total) * 100)
      };
    });

    // 2. Lease expiries by month (next 12 months)
    const now = new Date();
    const counts = new Map<string, number>();
    const labels: { key: string; label: string }[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-IN', { month: 'short' });
      labels.push({ key, label });
      counts.set(key, 0);
    }
    for (const l of this.activeLeases) {
      const key = l.endDate.slice(0, 7);
      if (counts.has(key)) counts.set(key, (counts.get(key) || 0) + 1);
    }
    const maxCount = Math.max(1, ...Array.from(counts.values()));
    this.expiryByMonth = labels.map((x) => {
      const c = counts.get(x.key) || 0;
      return { label: x.label, count: c, pct: Math.round((c / maxCount) * 100) };
    });

    // 3. Requests by status
    this.totalRequests = this.allRequests.length;
    const total = this.totalRequests || 1;
    const map: Record<string, number> = { OPEN: 0, ASSIGNED: 0, IN_PROGRESS: 0, RESOLVED: 0 };
    for (const r of this.allRequests) map[r.status] = (map[r.status] || 0) + 1;
    this.requestStatusRows = [
      { label: 'Open', count: map['OPEN'], pct: Math.round((map['OPEN'] / total) * 100), color: '#9B2C2C' },
      { label: 'Assigned', count: map['ASSIGNED'], pct: Math.round((map['ASSIGNED'] / total) * 100), color: '#8A5A0B' },
      { label: 'In Progress', count: map['IN_PROGRESS'], pct: Math.round((map['IN_PROGRESS'] / total) * 100), color: '#A14F2F' },
      { label: 'Resolved', count: map['RESOLVED'], pct: Math.round((map['RESOLVED'] / total) * 100), color: '#3F6B45' }
    ];
  }

  private animateCounts(s: DashboardSummary): void {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      this.display = {
        totalUnits: s.totalUnits, occupiedUnits: s.occupiedUnits, vacantUnits: s.vacantUnits,
        inactiveUnits: s.inactiveUnits, activeLeases: s.activeLeases, openMaintenanceRequests: s.openMaintenanceRequests
      };
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 280);
      const e = 1 - Math.pow(1 - p, 3);
      this.display.totalUnits = Math.round(s.totalUnits * e);
      this.display.occupiedUnits = Math.round(s.occupiedUnits * e);
      this.display.vacantUnits = Math.round(s.vacantUnits * e);
      this.display.inactiveUnits = Math.round(s.inactiveUnits * e);
      this.display.activeLeases = Math.round(s.activeLeases * e);
      this.display.openMaintenanceRequests = Math.round(s.openMaintenanceRequests * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  get selectedProperty(): Property | undefined {
    return this.properties.find(p => p.propertyId === this.selectedPropertyId);
  }

  selectProperty(propertyId: number): void {
    this.selectedPropertyId = propertyId;
    this.hoveredUnit = null;
    const tenantByUnit = new Map<number, string>();
    for (const l of this.activeLeases) tenantByUnit.set(l.unitId, l.tenantName);

    const floorMap = new Map<number, (RentalUnit & { activeTenantName?: string })[]>();
    for (const u of this.allUnits.filter(x => x.propertyId === propertyId)) {
      const list = floorMap.get(u.floor) ?? [];
      list.push({ ...u, activeTenantName: tenantByUnit.get(u.unitId) });
      floorMap.set(u.floor, list);
    }
    this.floorGroups = Array.from(floorMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([floor, list]) => ({ floor, units: list.sort((a, b) => a.unitNumber.localeCompare(b.unitNumber)) }));
  }

  startDrag(e: PointerEvent): void {
    if ((e.target as HTMLElement).closest('button, select')) return;
    this.dragging = true;
    this.dragMoved = false;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
  }

  onDrag(e: PointerEvent): void {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.dragMoved = true;
    this.rotZ = Math.max(-75, Math.min(45, this.rotZ + dx * 0.35));
    this.rotX = Math.max(30, Math.min(72, this.rotX - dy * 0.25));
    this.lastX = e.clientX;
    this.lastY = e.clientY;
  }

  stopDrag(): void { this.dragging = false; }
  resetRotation(): void { this.rotX = 56; this.rotZ = -26; }

  onUnitClick(e: Event, unitId: number): void {
    if (this.dragMoved) { e.preventDefault(); return; }
    this.router.navigate(['/units', unitId]);
  }

  formatBedrooms(b: number): string { return b === 0 ? 'Studio' : `${b} BHK`; }
  formatBedroomsShort(b: number): string { return b === 0 ? 'STD' : `${b}B`; }

  get occupiedPct(): number { return !this.summary?.totalUnits ? 0 : Math.round((this.summary.occupiedUnits / this.summary.totalUnits) * 100); }
  get vacantPct(): number { return !this.summary?.totalUnits ? 0 : Math.round((this.summary.vacantUnits / this.summary.totalUnits) * 100); }
  get inactivePct(): number { return Math.max(0, 100 - this.occupiedPct - this.vacantPct); }

  get occupiedDash(): string { return `${(this.occupiedPct / 100) * this.circumference} ${this.circumference}`; }
  get vacantDash(): string { return `${(this.vacantPct / 100) * this.circumference} ${this.circumference}`; }
  get vacantOffset(): number { return -((this.occupiedPct / 100) * this.circumference); }
  get inactiveDash(): string { return `${(this.inactivePct / 100) * this.circumference} ${this.circumference}`; }
  get inactiveOffset(): number { return -(((this.occupiedPct + this.vacantPct) / 100) * this.circumference); }

  expiryBarPct(daysRemaining: number): number { return Math.round((Math.max(0, Math.min(60, daysRemaining)) / 60) * 100); }
}
