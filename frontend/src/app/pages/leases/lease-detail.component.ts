import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { LeaseService } from '../../services/lease.service';
import { ApiErrorResponse, Lease } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { InrPipe } from '../../pipes/inr.pipe';
import { DateDmyPipe } from '../../pipes/date-dmy.pipe';

@Component({
  selector: 'app-lease-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, StatusBadgeComponent, ConfirmDialogComponent, InrPipe, DateDmyPipe],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/leases">Leases</a> / {{ lease?.leaseNumber || 'Detail' }}
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error">{{ error }}</div>
    <div class="alert-success-flat mb-3" *ngIf="notice">{{ notice }}</div>

    <ng-container *ngIf="lease">
      <div class="page-header">
        <div>
          <h1 class="page-title tabular">{{ lease.leaseNumber }}</h1>
          <div class="text-secondary small">
            {{ lease.propertyName }} &middot; Unit {{ lease.unitNumber }} &middot; {{ lease.tenantName }}
          </div>
        </div>
        <div class="d-flex gap-2 flex-wrap">
          <a [routerLink]="['/leases', lease.leaseId, 'edit']" class="btn btn-cream btn-sm" *ngIf="lease.leaseStatus !== 'TERMINATED'">Edit</a>
          <button type="button" class="btn btn-olive btn-sm" *ngIf="lease.leaseStatus !== 'TERMINATED'" (click)="openRenew()">Renew Lease</button>
          <button type="button" class="btn btn-terracotta btn-sm" *ngIf="lease.leaseStatus === 'ACTIVE' || lease.leaseStatus === 'UPCOMING'" (click)="openTerminate()">Terminate</button>
          <button type="button" class="btn btn-cream btn-sm text-danger" *ngIf="lease.leaseStatus === 'UPCOMING'" (click)="confirmDeleteOpen = true">Delete</button>
        </div>
      </div>

      <div class="ledger-panel mb-4">
        <div class="ledger-panel-body">
          <dl class="row detail-dl mb-0">
            <div class="col-md-3"><dt>Status</dt><dd><app-status-badge [value]="lease.leaseStatus"></app-status-badge></dd></div>
            <div class="col-md-3"><dt>Start Date</dt><dd class="tabular">{{ lease.startDate | dateDmy }}</dd></div>
            <div class="col-md-3"><dt>End Date</dt><dd class="tabular">{{ lease.endDate | dateDmy }}</dd></div>
            <div class="col-md-3"><dt>Days Remaining</dt><dd class="tabular">{{ lease.leaseStatus === 'ACTIVE' ? lease.daysRemaining : '—' }}</dd></div>
            <div class="col-md-3"><dt>Property</dt><dd><a [routerLink]="['/properties', lease.propertyId]" class="table-link">{{ lease.propertyName }}</a></dd></div>
            <div class="col-md-3"><dt>Unit</dt><dd><a [routerLink]="['/units', lease.unitId]" class="table-link">{{ lease.unitNumber }}</a></dd></div>
            <div class="col-md-3"><dt>Tenant</dt><dd><a [routerLink]="['/tenants', lease.tenantId]" class="table-link">{{ lease.tenantName }}</a></dd></div>
            <div class="col-md-3"><dt>Monthly Rent / Deposit</dt><dd class="tabular">{{ lease.monthlyRent | inr }} / {{ lease.depositAmount | inr }}</dd></div>
          </dl>
        </div>
      </div>

      <!-- Renew Panel -->
      <div class="ledger-panel mb-4" *ngIf="showRenew">
        <div class="ledger-panel-header">
          <span>Renew Lease (starts the day after {{ lease.endDate | dateDmy }})</span>
          <button type="button" class="btn btn-cream btn-sm" (click)="showRenew = false">Close</button>
        </div>
        <div class="ledger-panel-body">
          <div class="row g-3">
            <div class="col-md-3">
              <label class="form-label">New Lease Number *</label>
              <input type="text" class="form-control form-control-sm" [(ngModel)]="renewNumber" placeholder="LSE-2027-R01">
            </div>
            <div class="col-md-3">
              <label class="form-label">New End Date *</label>
              <input type="date" class="form-control form-control-sm tabular" [(ngModel)]="renewEndDate">
            </div>
            <div class="col-md-3">
              <label class="form-label">Monthly Rent (INR) *</label>
              <input type="number" class="form-control form-control-sm tabular" [(ngModel)]="renewRent" min="1">
            </div>
            <div class="col-md-3">
              <label class="form-label">Deposit (INR) *</label>
              <input type="number" class="form-control form-control-sm tabular" [(ngModel)]="renewDeposit" min="0">
            </div>
          </div>
          <div class="mt-3">
            <button type="button" class="btn btn-olive btn-sm" (click)="submitRenew()">Create Renewal Lease</button>
          </div>
        </div>
      </div>

      <!-- Terminate Panel -->
      <div class="ledger-panel mb-4" *ngIf="showTerminate">
        <div class="ledger-panel-header">
          <span>Terminate Lease Early</span>
          <button type="button" class="btn btn-cream btn-sm" (click)="showTerminate = false">Close</button>
        </div>
        <div class="ledger-panel-body">
          <div class="row g-3 align-items-end">
            <div class="col-md-4">
              <label class="form-label">Termination Date *</label>
              <input type="date" class="form-control form-control-sm tabular" [(ngModel)]="terminationDate">
            </div>
            <div class="col-md-8">
              <button type="button" class="btn btn-terracotta btn-sm" (click)="submitTerminate()">Confirm Termination</button>
            </div>
          </div>
          <div class="form-text text-secondary small mt-2">
            Early termination sets status to TERMINATED, updates the end date, and recalculates the unit status.
          </div>
        </div>
      </div>

      <app-confirm-dialog
        [open]="confirmDeleteOpen"
        title="Delete Upcoming Lease"
        message="This lease has not started yet and will be permanently deleted."
        confirmLabel="Delete"
        (confirm)="deleteLease()"
        (cancel)="confirmDeleteOpen = false">
      </app-confirm-dialog>
    </ng-container>
  `
})
export class LeaseDetailComponent implements OnInit {
  lease: Lease | null = null;
  error: string | null = null;
  notice: string | null = null;

  showRenew = false;
  renewNumber = '';
  renewEndDate = '';
  renewRent = 0;
  renewDeposit = 0;

  showTerminate = false;
  terminationDate = new Date().toISOString().split('T')[0];

  confirmDeleteOpen = false;

  constructor(private route: ActivatedRoute, private router: Router, private leaseService: LeaseService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.leaseService.getById(id).subscribe({
      next: (l) => this.lease = l,
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }

  openRenew(): void {
    if (!this.lease) return;
    this.showTerminate = false;
    this.showRenew = true;
    this.renewNumber = `${this.lease.leaseNumber}-R`;
    this.renewRent = this.lease.monthlyRent;
    this.renewDeposit = this.lease.depositAmount;
    const nextEnd = new Date(this.lease.endDate);
    nextEnd.setFullYear(nextEnd.getFullYear() + 1);
    this.renewEndDate = nextEnd.toISOString().split('T')[0];
  }

  openTerminate(): void {
    this.showRenew = false;
    this.showTerminate = true;
    this.terminationDate = new Date().toISOString().split('T')[0];
  }

  submitRenew(): void {
    if (!this.lease) return;
    this.error = null;
    this.leaseService.renew(this.lease.leaseId, {
      leaseNumber: this.renewNumber,
      endDate: this.renewEndDate,
      monthlyRent: this.renewRent,
      depositAmount: this.renewDeposit
    }).subscribe({
      next: (renewed) => {
        this.showRenew = false;
        this.notice = `Renewal lease ${renewed.leaseNumber} created starting ${renewed.startDate}.`;
        this.router.navigate(['/leases', renewed.leaseId]);
      },
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }

  submitTerminate(): void {
    if (!this.lease) return;
    this.error = null;
    this.leaseService.terminate(this.lease.leaseId, { terminationDate: this.terminationDate }).subscribe({
      next: (updated) => {
        this.lease = updated;
        this.showTerminate = false;
        this.notice = 'Lease terminated and unit occupancy updated.';
      },
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }

  deleteLease(): void {
    if (!this.lease) return;
    this.confirmDeleteOpen = false;
    this.leaseService.delete(this.lease.leaseId).subscribe({
      next: () => this.router.navigate(['/leases']),
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }
}
