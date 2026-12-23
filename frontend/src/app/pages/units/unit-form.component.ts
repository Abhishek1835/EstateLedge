import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { UnitService } from '../../services/unit.service';
import { PropertyService } from '../../services/property.service';
import { ApiErrorResponse, Property, UnitStatus } from '../../models/models';
import { FormFieldComponent } from '../../shared/form-field.component';

@Component({
  selector: 'app-unit-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, FormFieldComponent],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/units">Units</a> / {{ isEdit ? 'Edit Unit' : 'New Unit' }}
    </div>
    <div class="page-header">
      <h1 class="page-title">{{ isEdit ? 'Edit Rental Unit' : 'Add Rental Unit' }}</h1>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="serverError">{{ serverError }}</div>

    <div class="ledger-panel" style="max-width: 680px;">
      <div class="ledger-panel-body">
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="row">
            <div class="col-md-6">
              <app-form-field label="Property" forId="propertyId" [required]="true" [control]="form.get('propertyId')" [serverError]="fieldErrors['propertyId'] || null">
                <select id="propertyId" class="form-select form-select-sm" formControlName="propertyId">
                  <option [ngValue]="null">Select property...</option>
                  <option *ngFor="let p of properties" [ngValue]="p.propertyId">{{ p.propertyName }} ({{ p.propertyCode }})</option>
                </select>
              </app-form-field>
            </div>
            <div class="col-md-6">
              <app-form-field label="Unit Number" forId="unitNumber" [required]="true" [control]="form.get('unitNumber')" [serverError]="fieldErrors['unitNumber'] || null">
                <input id="unitNumber" type="text" class="form-control form-control-sm" formControlName="unitNumber" placeholder="A-204">
              </app-form-field>
            </div>
          </div>

          <div class="row">
            <div class="col-md-4">
              <app-form-field label="Floor" forId="floor" [required]="true" [control]="form.get('floor')" [serverError]="fieldErrors['floor'] || null">
                <input id="floor" type="number" class="form-control form-control-sm tabular" formControlName="floor" min="0">
              </app-form-field>
            </div>
            <div class="col-md-4">
              <app-form-field label="Bedrooms" forId="bedrooms" [required]="true" [control]="form.get('bedrooms')" [serverError]="fieldErrors['bedrooms'] || null">
                <input id="bedrooms" type="number" class="form-control form-control-sm tabular" formControlName="bedrooms" min="0">
              </app-form-field>
            </div>
            <div class="col-md-4">
              <app-form-field label="Monthly Rent (INR)" forId="monthlyRent" [required]="true" [control]="form.get('monthlyRent')" [serverError]="fieldErrors['monthlyRent'] || null">
                <input id="monthlyRent" type="number" class="form-control form-control-sm tabular" formControlName="monthlyRent" min="1" step="0.01">
              </app-form-field>
            </div>
          </div>

          <app-form-field label="Status" forId="unitStatus" [control]="form.get('unitStatus')" [serverError]="fieldErrors['unitStatus'] || null">
            <select id="unitStatus" class="form-select form-select-sm" formControlName="unitStatus" [disabled]="currentStatus === 'OCCUPIED'">
              <option value="VACANT">VACANT</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="OCCUPIED" *ngIf="currentStatus === 'OCCUPIED'">OCCUPIED (managed by active lease)</option>
            </select>
            <div class="form-text text-secondary small">OCCUPIED cannot be set manually; it is updated automatically from active leases.</div>
          </app-form-field>

          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-olive btn-sm" [disabled]="saving">
              {{ saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Unit') }}
            </button>
            <a [routerLink]="isEdit ? ['/units', id] : ['/units']" class="btn btn-cream btn-sm">Cancel</a>
          </div>
        </form>
      </div>
    </div>
  `
})
export class UnitFormComponent implements OnInit {
  form: FormGroup;
  properties: Property[] = [];
  isEdit = false;
  id: number | null = null;
  currentStatus: UnitStatus | null = null;
  saving = false;
  serverError: string | null = null;
  fieldErrors: Record<string, string> = {};

  constructor(
    private fb: FormBuilder,
    private unitService: UnitService,
    private propertyService: PropertyService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.form = this.fb.group({
      propertyId: [null, [Validators.required]],
      unitNumber: ['', [Validators.required, Validators.maxLength(30), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
      floor: [1, [Validators.required, Validators.min(0)]],
      bedrooms: [2, [Validators.required, Validators.min(0)]],
      monthlyRent: [null, [Validators.required, Validators.min(1)]],
      unitStatus: ['VACANT']
    });
  }

  ngOnInit(): void {
    this.propertyService.getAll({ size: 100 }).subscribe({
      next: (res) => this.properties = res.content,
      error: () => {}
    });

    const qpProp = this.route.snapshot.queryParamMap.get('propertyId');
    if (qpProp) this.form.patchValue({ propertyId: Number(qpProp) });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.id = Number(idParam);
      this.unitService.getById(this.id).subscribe({
        next: (u) => {
          this.currentStatus = u.unitStatus;
          this.form.patchValue({
            propertyId: u.propertyId,
            unitNumber: u.unitNumber,
            floor: u.floor,
            bedrooms: u.bedrooms,
            monthlyRent: u.monthlyRent,
            unitStatus: u.unitStatus
          });
        },
        error: (err: ApiErrorResponse) => this.serverError = err.message
      });
    }
  }

  submit(): void {
    this.serverError = null;
    this.fieldErrors = {};
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const payload = { ...this.form.getRawValue() };
    if (this.currentStatus === 'OCCUPIED') {
      delete payload.unitStatus;
    }
    const req = this.isEdit && this.id
      ? this.unitService.update(this.id, payload)
      : this.unitService.create(payload);

    req.subscribe({
      next: (saved) => {
        this.saving = false;
        this.router.navigate(['/units', saved.unitId]);
      },
      error: (err: ApiErrorResponse) => {
        this.saving = false;
        this.serverError = err.message;
        this.fieldErrors = err.fieldErrors ?? {};
      }
    });
  }
}
