import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PropertyService } from '../../services/property.service';
import { ApiErrorResponse, Property, RentalUnit } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { InrPipe } from '../../pipes/inr.pipe';

@Component({
  selector: 'app-property-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, StatusBadgeComponent, EmptyStateComponent, ConfirmDialogComponent, InrPipe],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/properties">Properties</a> / {{ property?.propertyName || 'Detail' }}
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error">{{ error }}</div>

    <ng-container *ngIf="property">
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ property.propertyName }}</h1>
          <div class="text-secondary small tabular">{{ property.propertyCode }} &middot; {{ property.city }}</div>
        </div>
        <div class="d-flex gap-2">
          <a routerLink="/units/new" [queryParams]="{ propertyId: property.propertyId }" class="btn btn-olive btn-sm">Add Unit</a>
          <a [routerLink]="['/properties', property.propertyId, 'edit']" class="btn btn-cream btn-sm">Edit</a>
          <button type="button" class="btn btn-cream btn-sm text-danger" (click)="confirmOpen = true">
            {{ property.unitCount > 0 ? 'Deactivate' : 'Delete' }}
          </button>
        </div>
      </div>

      <div class="ledger-panel mb-4">
        <div class="ledger-panel-body">
          <dl class="row detail-dl mb-0">
            <div class="col-md-3"><dt>Status</dt><dd><app-status-badge [value]="property.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge></dd></div>
            <div class="col-md-3"><dt>Property Type</dt><dd>{{ property.propertyType }}</dd></div>
            <div class="col-md-3"><dt>Manager</dt><dd>{{ property.managerName }}</dd></div>
            <div class="col-md-3"><dt>Total Units</dt><dd class="tabular">{{ property.unitCount }}</dd></div>
            <div class="col-12"><dt>Address</dt><dd class="mb-0">{{ property.address }}, {{ property.city }}</dd></div>
          </dl>
        </div>
      </div>

      <section class="ledger-panel">
        <div class="ledger-panel-header">
          <span>Units in this Property ({{ units.length }})</span>
        </div>
        <div class="table-responsive" *ngIf="units.length > 0; else noUnits">
          <table class="table ledger-table">
            <thead>
              <tr>
                <th>Unit No.</th>
                <th class="text-end">Floor</th>
                <th class="text-end">Bedrooms</th>
                <th class="text-end">Monthly Rent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let u of units">
                <td><a [routerLink]="['/units', u.unitId]" class="table-link">{{ u.unitNumber }}</a></td>
                <td class="text-end tabular">{{ u.floor }}</td>
                <td class="text-end tabular">{{ u.bedrooms }}</td>
                <td class="text-end tabular">{{ u.monthlyRent | inr }}</td>
                <td><app-status-badge [value]="u.unitStatus"></app-status-badge></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noUnits>
          <app-empty-state title="No units yet" message="Add rental units to start creating leases for this property."></app-empty-state>
        </ng-template>
      </section>

      <app-confirm-dialog
        [open]="confirmOpen"
        [title]="property.unitCount > 0 ? 'Deactivate Property' : 'Delete Property'"
        [message]="property.unitCount > 0
          ? 'This property has units, so it will be deactivated instead of deleted.'
          : 'Permanently delete this property?'"
        [confirmLabel]="property.unitCount > 0 ? 'Deactivate' : 'Delete'"
        (confirm)="remove()"
        (cancel)="confirmOpen = false">
      </app-confirm-dialog>
    </ng-container>
  `
})
export class PropertyDetailComponent implements OnInit {
  property: Property | null = null;
  units: RentalUnit[] = [];
  error: string | null = null;
  confirmOpen = false;

  constructor(private route: ActivatedRoute, private router: Router, private propertyService: PropertyService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.propertyService.getById(id).subscribe({
      next: (p) => this.property = p,
      error: (err: ApiErrorResponse) => this.error = err.message
    });
    this.propertyService.getUnits(id).subscribe({
      next: (u) => this.units = u,
      error: () => {}
    });
  }

  remove(): void {
    if (!this.property) return;
    this.confirmOpen = false;
    const hadUnits = this.property.unitCount > 0;
    this.propertyService.deleteOrDeactivate(this.property.propertyId).subscribe({
      next: () => {
        if (hadUnits) {
          this.ngOnInit();
        } else {
          this.router.navigate(['/properties']);
        }
      },
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }
}
