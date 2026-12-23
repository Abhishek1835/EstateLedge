import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TenantService } from '../../services/tenant.service';
import { ApiErrorResponse, Lease, MaintenanceRequestItem, Tenant } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { InrPipe } from '../../pipes/inr.pipe';
import { DateDmyPipe } from '../../pipes/date-dmy.pipe';

@Component({
  selector: 'app-tenant-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, StatusBadgeComponent, EmptyStateComponent, ConfirmDialogComponent, InrPipe, DateDmyPipe],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/tenants">Tenants</a> / {{ tenant?.fullName || 'Detail' }}
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error">{{ error }}</div>

    <ng-container *ngIf="tenant">
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ tenant.fullName }}</h1>
          <div class="text-secondary small tabular">{{ tenant.tenantCode }}</div>
        </div>
        <div class="d-flex gap-2">
          <a [routerLink]="['/tenants', tenant.tenantId, 'edit']" class="btn btn-cream btn-sm">Edit</a>
          <button type="button" class="btn btn-cream btn-sm text-danger" (click)="confirmOpen = true">Delete</button>
        </div>
      </div>

      <div class="ledger-panel mb-4">
        <div class="ledger-panel-body">
          <dl class="row detail-dl mb-0">
            <div class="col-md-4"><dt>Phone</dt><dd class="tabular">{{ tenant.phone }}</dd></div>
            <div class="col-md-4"><dt>Email</dt><dd>{{ tenant.email }}</dd></div>
            <div class="col-md-4"><dt>Tenant Code</dt><dd class="tabular">{{ tenant.tenantCode }}</dd></div>
            <div class="col-12"><dt>Current Address</dt><dd class="mb-0">{{ tenant.currentAddress }}</dd></div>
          </dl>
        </div>
      </div>

      <section class="ledger-panel mb-4">
        <div class="ledger-panel-header"><span>Leases ({{ leases.length }})</span></div>
        <div class="table-responsive" *ngIf="leases.length > 0; else noLeases">
          <table class="table ledger-table">
            <thead>
              <tr>
                <th>Lease No.</th>
                <th>Property</th>
                <th>Unit</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th class="text-end">Rent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let l of leases">
                <td><a [routerLink]="['/leases', l.leaseId]" class="table-link tabular">{{ l.leaseNumber }}</a></td>
                <td>{{ l.propertyName }}</td>
                <td><a [routerLink]="['/units', l.unitId]" class="table-link">{{ l.unitNumber }}</a></td>
                <td class="tabular">{{ l.startDate | dateDmy }}</td>
                <td class="tabular">{{ l.endDate | dateDmy }}</td>
                <td class="text-end tabular">{{ l.monthlyRent | inr }}</td>
                <td><app-status-badge [value]="l.leaseStatus"></app-status-badge></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noLeases>
          <app-empty-state title="No leases" message="This tenant has no lease records yet."></app-empty-state>
        </ng-template>
      </section>

      <section class="ledger-panel">
        <div class="ledger-panel-header"><span>Maintenance Requests ({{ requests.length }})</span></div>
        <div class="table-responsive" *ngIf="requests.length > 0; else noReq">
          <table class="table ledger-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Unit</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of requests">
                <td class="tabular"><a [routerLink]="['/maintenance', r.requestId]" class="table-link">{{ r.requestDate | dateDmy }}</a></td>
                <td>{{ r.unitNumber }}</td>
                <td>{{ r.issueCategory }}</td>
                <td><app-status-badge [value]="r.priority"></app-status-badge></td>
                <td><app-status-badge [value]="r.status"></app-status-badge></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noReq>
          <app-empty-state title="No maintenance requests" message="No requests logged for this tenant."></app-empty-state>
        </ng-template>
      </section>

      <app-confirm-dialog
        [open]="confirmOpen"
        title="Delete Tenant"
        message="Tenants with lease or maintenance history cannot be deleted."
        confirmLabel="Delete"
        (confirm)="remove()"
        (cancel)="confirmOpen = false">
      </app-confirm-dialog>
    </ng-container>
  `
})
export class TenantDetailComponent implements OnInit {
  tenant: Tenant | null = null;
  leases: Lease[] = [];
  requests: MaintenanceRequestItem[] = [];
  error: string | null = null;
  confirmOpen = false;

  constructor(private route: ActivatedRoute, private router: Router, private tenantService: TenantService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.tenantService.getById(id).subscribe({
      next: (t) => this.tenant = t,
      error: (err: ApiErrorResponse) => this.error = err.message
    });
    this.tenantService.getLeases(id).subscribe({ next: (l) => this.leases = l, error: () => {} });
    this.tenantService.getRequests(id).subscribe({ next: (r) => this.requests = r, error: () => {} });
  }

  remove(): void {
    if (!this.tenant) return;
    this.confirmOpen = false;
    this.tenantService.delete(this.tenant.tenantId).subscribe({
      next: () => this.router.navigate(['/tenants']),
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }
}
