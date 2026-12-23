import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { LeaseService } from '../../services/lease.service';
import { UnitService } from '../../services/unit.service';
import { TenantService } from '../../services/tenant.service';
import { ApiErrorResponse, RentalUnit, Tenant } from '../../models/models';
import { FormFieldComponent } from '../../shared/form-field.component';

@Component({
  selector: 'app-lease-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, FormFieldComponent],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/leases">Leases</a> / {{ isEdit ? 'Edit Lease' : 'New Lease' }}
    </div>
    <div class="page-header">
      <h1 class="page-title">{{ isEdit ? 'Edit Lease' : 'Create Lease' }}</h1>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="serverError" role="alert">{{ serverError }}</div>

    <div class="ledger-panel" style="max-width: 720px;">
      <div class="ledger-panel-body">
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="row">
            <div class="col-md-4">
              <app-form-field label="Lease Number" forId="leaseNumber" [required]="true" [control]="form.get('leaseNumber')" [serverError]="fieldErrors['leaseNumber'] || null">
                <input id="leaseNumber" type="text" class="form-control form-control-sm" formControlName="leaseNumber" placeholder="LSE-2026-020">
              </app-form-field>
            </div>
            <div class="col-md-4">
              <app-form-field label="Rental Unit (Active)" forId="unitId" [required]="true" [control]="form.get('unitId')" [serverError]="fieldErrors['unitId'] || null">
                <select id="unitId" class="form-select form-select-sm" formControlName="unitId" (change)="onUnitChange()">
                  <option [ngValue]="null">Select unit...</option>
                  <option *ngFor="let u of units" [ngValue]="u.unitId">
                    {{ u.propertyName }} &middot; {{ u.unitNumber }} ({{ u.unitStatus }})
                  </option>
                </select>
              </app-form-field>
            </div>
            <div class="col-md-4">
              <app-form-field label="Tenant" forId="tenantId" [required]="true" [control]="form.get('tenantId')" [serverError]="fieldErrors['tenantId'] || null">
                <select id="tenantId" class="form-select form-select-sm" formControlName="tenantId">
                  <option [ngValue]="null">Select tenant...</option>
                  <option *ngFor="let t of tenants" [ngValue]="t.tenantId">{{ t.fullName }} ({{ t.tenantCode }})</option>
                </select>
              </app-form-field>
            </div>
          </div>

          <div class="row">
            <div class="col-md-6">
              <app-form-field label="Start Date" forId="startDate" [required]="true" [control]="form.get('startDate')" [serverError]="fieldErrors['startDate'] || null">
                <input id="startDate" type="date" class="form-control form-control-sm tabular" formControlName="startDate">
              </app-form-field>
            </div>
            <div class="col-md-6">
              <app-form-field label="End Date" forId="endDate" [required]="true" [control]="form.get('endDate')" [serverError]="fieldErrors['endDate'] || null">
                <input id="endDate" type="date" class="form-control form-control-sm tabular" formControlName="endDate">
              </app-form-field>
            </div>
          </div>

          <div class="field-error mb-3" *ngIf="dateRangeInvalid">End date must be after start date.</div>

          <div class="row">
            <div class="col-md-6">
              <app-form-field label="Monthly Rent (INR)" forId="monthlyRent" [required]="true" [control]="form.get('monthlyRent')" [serverError]="fieldErrors['monthlyRent'] || null">
                <input id="monthlyRent" type="number" class="form-control form-control-sm tabular" formControlName="monthlyRent" min="1" step="0.01">
              </app-form-field>
            </div>
            <div class="col-md-6">
              <app-form-field label="Deposit Amount (INR)" forId="depositAmount" [required]="true" [control]="form.get('depositAmount')" [serverError]="fieldErrors['depositAmount'] || null">
                <input id="depositAmount" type="number" class="form-control form-control-sm tabular" formControlName="depositAmount" min="0" step="0.01">
              </app-form-field>
            </div>
          </div>

          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-olive btn-sm" [disabled]="saving">
              {{ saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Lease') }}
            </button>
            <a [routerLink]="isEdit ? ['/leases', id] : ['/leases']" class="btn btn-cream btn-sm">Cancel</a>
          </div>
        </form>
      </div>
    </div>
  `
})
export class LeaseFormComponent implements OnInit {
  form: FormGroup;
  units: RentalUnit[] = [];
  tenants: Tenant[] = [];
  isEdit = false;
  id: number | null = null;
  saving = false;
  serverError: string | null = null;
  fieldErrors: Record<string, string> = {};

  constructor(
    private fb: FormBuilder,
    private leaseService: LeaseService,
    private unitService: UnitService,
    private tenantService: TenantService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.form = this.fb.group({
      leaseNumber: ['', [Validators.required, Validators.maxLength(40), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
      unitId: [null, [Validators.required]],
      tenantId: [null, [Validators.required]],
      startDate: ['', [Validators.required]],
      endDate: ['', [Validators.required]],
      monthlyRent: [null, [Validators.required, Validators.min(1)]],
      depositAmount: [0, [Validators.required, Validators.min(0)]]
    });
  }

  get dateRangeInvalid(): boolean {
    const start = this.form.get('startDate')?.value;
    const end = this.form.get('endDate')?.value;
    return !!start && !!end && end <= start;
  }

  ngOnInit(): void {
    this.unitService.getAll({ size: 200 }).subscribe({
      next: (res) => {
        // Show only active units belonging to active properties
        this.units = res.content.filter(u => u.unitStatus !== 'INACTIVE' && u.propertyActive);
        const qpUnit = this.route.snapshot.queryParamMap.get('unitId');
        if (qpUnit && !this.isEdit) {
          this.form.patchValue({ unitId: Number(qpUnit) });
          this.onUnitChange();
        }
      },
      error: () => {}
    });

    this.tenantService.getAll({ size: 200 }).subscribe({
      next: (res) => this.tenants = res.content,
      error: () => {}
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.id = Number(idParam);
      this.leaseService.getById(this.id).subscribe({
        next: (l) => this.form.patchValue({
          leaseNumber: l.leaseNumber,
          unitId: l.unitId,
          tenantId: l.tenantId,
          startDate: l.startDate,
          endDate: l.endDate,
          monthlyRent: l.monthlyRent,
          depositAmount: l.depositAmount
        }),
        error: (err: ApiErrorResponse) => this.serverError = err.message
      });
    }
  }

  onUnitChange(): void {
    const unitId = this.form.get('unitId')?.value;
    const unit = this.units.find(u => u.unitId === unitId);
    if (unit && !this.isEdit) {
      this.form.patchValue({
        monthlyRent: unit.monthlyRent,
        depositAmount: unit.monthlyRent * 3
      });
    }
  }

  submit(): void {
    this.serverError = null;
    this.fieldErrors = {};
    if (this.form.invalid || this.dateRangeInvalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const req = this.isEdit && this.id
      ? this.leaseService.update(this.id, this.form.value)
      : this.leaseService.create(this.form.value);

    req.subscribe({
      next: (saved) => {
        this.saving = false;
        this.router.navigate(['/leases', saved.leaseId]);
      },
      error: (err: ApiErrorResponse) => {
        this.saving = false;
        this.serverError = err.message;
        this.fieldErrors = err.fieldErrors ?? {};
      }
    });
  }
}
