import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { UnitService } from '../../services/unit.service';
import { ApiErrorResponse, Lease, RentalUnit } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { InrPipe } from '../../pipes/inr.pipe';
import { DateDmyPipe } from '../../pipes/date-dmy.pipe';

@Component({
  selector: 'app-unit-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, StatusBadgeComponent, EmptyStateComponent, ConfirmDialogComponent, InrPipe, DateDmyPipe],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/units">Units</a> / {{ unit?.unitNumber || 'Detail' }}
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error">{{ error }}</div>

    <ng-container *ngIf="unit">
      <div class="page-header">
        <div>
          <h1 class="page-title">Unit {{ unit.unitNumber }}</h1>
          <div class="text-secondary small">
            <a [routerLink]="['/properties', unit.propertyId]" class="table-link">{{ unit.propertyName }}</a>
            &middot; Floor {{ unit.floor }}
          </div>
        </div>
        <div class="d-flex gap-2">
          <a routerLink="/leases/new" [queryParams]="{ unitId: unit.unitId }" class="btn btn-olive btn-sm" *ngIf="unit.unitStatus !== 'INACTIVE'">New Lease</a>
          <a [routerLink]="['/units', unit.unitId, 'edit']" class="btn btn-cream btn-sm">Edit</a>
          <button type="button" class="btn btn-cream btn-sm text-danger" (click)="confirmOpen = true">Delete</button>
        </div>
      </div>

      <div class="ledger-panel mb-4">
        <div class="ledger-panel-body">
          <dl class="row detail-dl mb-0">
            <div class="col-md-3"><dt>Status</dt><dd><app-status-badge [value]="unit.unitStatus"></app-status-badge></dd></div>
            <div class="col-md-3"><dt>Monthly Rent</dt><dd class="tabular">{{ unit.monthlyRent | inr }}</dd></div>
            <div class="col-md-3"><dt>Bedrooms</dt><dd class="tabular">{{ unit.bedrooms }} BHK</dd></div>
            <div class="col-md-3"><dt>Floor</dt><dd class="tabular">{{ unit.floor }}</dd></div>
          </dl>
        </div>
      </div>

      <section class="ledger-panel">
        <div class="ledger-panel-header">
          <span>Lease History ({{ leases.length }})</span>
        </div>
        <div class="table-responsive" *ngIf="leases.length > 0; else noLeases">
          <table class="table ledger-table">
            <thead>
              <tr>
                <th>Lease No.</th>
                <th>Tenant</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th class="text-end">Monthly Rent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let l of leases">
                <td><a [routerLink]="['/leases', l.leaseId]" class="table-link tabular">{{ l.leaseNumber }}</a></td>
                <td><a [routerLink]="['/tenants', l.tenantId]" class="table-link">{{ l.tenantName }}</a></td>
                <td class="tabular">{{ l.startDate | dateDmy }}</td>
                <td class="tabular">{{ l.endDate | dateDmy }}</td>
                <td class="text-end tabular">{{ l.monthlyRent | inr }}</td>
                <td><app-status-badge [value]="l.leaseStatus"></app-status-badge></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noLeases>
          <app-empty-state title="No lease history" message="No leases have been recorded for this unit yet."></app-empty-state>
        </ng-template>
      </section>

      <app-confirm-dialog
        [open]="confirmOpen"
        title="Delete Unit"
        message="Units with lease or maintenance history cannot be deleted; set the unit INACTIVE instead."
        confirmLabel="Delete"
        (confirm)="remove()"
        (cancel)="confirmOpen = false">
      </app-confirm-dialog>
    </ng-container>
  `
})
export class UnitDetailComponent implements OnInit {
  unit: RentalUnit | null = null;
  leases: Lease[] = [];
  error: string | null = null;
  confirmOpen = false;

  constructor(private route: ActivatedRoute, private router: Router, private unitService: UnitService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.unitService.getById(id).subscribe({
      next: (u) => this.unit = u,
      error: (err: ApiErrorResponse) => this.error = err.message
    });
    this.unitService.getLeases(id).subscribe({
      next: (l) => this.leases = l,
      error: () => {}
    });
  }

  remove(): void {
    if (!this.unit) return;
    this.confirmOpen = false;
    this.unitService.delete(this.unit.unitId).subscribe({
      next: () => this.router.navigate(['/units']),
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }
}
