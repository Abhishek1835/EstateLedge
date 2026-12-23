import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MaintenanceService } from '../../services/maintenance.service';
import { UnitService } from '../../services/unit.service';
import { TenantService } from '../../services/tenant.service';
import { ApiErrorResponse, RentalUnit, Tenant } from '../../models/models';
import { FormFieldComponent } from '../../shared/form-field.component';

@Component({
  selector: 'app-maintenance-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, FormFieldComponent],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/maintenance">Maintenance</a> / Log Request
    </div>
    <div class="page-header">
      <h1 class="page-title">Log Maintenance Request</h1>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="serverError" role="alert">{{ serverError }}</div>

    <div class="ledger-panel" style="max-width: 720px;">
      <div class="ledger-panel-body">
        <p class="text-secondary small mb-3">
          Requests are accepted only when the selected tenant holds an ACTIVE lease on the selected unit.
        </p>
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="row">
            <div class="col-md-6">
              <app-form-field label="Rental Unit" forId="unitId" [required]="true" [control]="form.get('unitId')" [serverError]="fieldErrors['unitId'] || null">
                <select id="unitId" class="form-select form-select-sm" formControlName="unitId">
                  <option [ngValue]="null">Select unit...</option>
                  <option *ngFor="let u of units" [ngValue]="u.unitId">{{ u.propertyName }} &middot; {{ u.unitNumber }} ({{ u.unitStatus }})</option>
                </select>
              </app-form-field>
            </div>
            <div class="col-md-6">
              <app-form-field label="Tenant" forId="tenantId" [required]="true" [control]="form.get('tenantId')" [serverError]="fieldErrors['tenantId'] || null">
                <select id="tenantId" class="form-select form-select-sm" formControlName="tenantId">
                  <option [ngValue]="null">Select tenant...</option>
                  <option *ngFor="let t of tenants" [ngValue]="t.tenantId">{{ t.fullName }} ({{ t.tenantCode }})</option>
                </select>
              </app-form-field>
            </div>
          </div>

          <div class="row">
            <div class="col-md-4">
              <app-form-field label="Request Date" forId="requestDate" [required]="true" [control]="form.get('requestDate')" [serverError]="fieldErrors['requestDate'] || null">
                <input id="requestDate" type="date" class="form-control form-control-sm tabular" formControlName="requestDate">
              </app-form-field>
            </div>
            <div class="col-md-4">
              <app-form-field label="Issue Category" forId="issueCategory" [required]="true" [control]="form.get('issueCategory')" [serverError]="fieldErrors['issueCategory'] || null">
                <select id="issueCategory" class="form-select form-select-sm" formControlName="issueCategory">
                  <option value="Plumbing">Plumbing</option>
                  <option value="Electrical">Electrical</option>
                  <option value="Carpentry">Carpentry</option>
                  <option value="Appliance">Appliance</option>
                  <option value="Painting">Painting</option>
                  <option value="Pest Control">Pest Control</option>
                  <option value="General">General</option>
                </select>
              </app-form-field>
            </div>
            <div class="col-md-4">
              <app-form-field label="Priority" forId="priority" [required]="true" [control]="form.get('priority')" [serverError]="fieldErrors['priority'] || null">
                <select id="priority" class="form-select form-select-sm" formControlName="priority">
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                </select>
              </app-form-field>
            </div>
          </div>

          <app-form-field label="Description" forId="description" [required]="true" [control]="form.get('description')" [serverError]="fieldErrors['description'] || null">
            <textarea id="description" rows="3" class="form-control form-control-sm" formControlName="description" placeholder="Describe the issue clearly..."></textarea>
          </app-form-field>

          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-olive btn-sm" [disabled]="saving">
              {{ saving ? 'Submitting...' : 'Log Request' }}
            </button>
            <a routerLink="/maintenance" class="btn btn-cream btn-sm">Cancel</a>
          </div>
        </form>
      </div>
    </div>
  `
})
export class MaintenanceFormComponent implements OnInit {
  form: FormGroup;
  units: RentalUnit[] = [];
  tenants: Tenant[] = [];
  saving = false;
  serverError: string | null = null;
  fieldErrors: Record<string, string> = {};

  constructor(
    private fb: FormBuilder,
    private maintenanceService: MaintenanceService,
    private unitService: UnitService,
    private tenantService: TenantService,
    private router: Router
  ) {
    this.form = this.fb.group({
      unitId: [null, [Validators.required]],
      tenantId: [null, [Validators.required]],
      requestDate: [new Date().toISOString().split('T')[0], [Validators.required]],
      issueCategory: ['Plumbing', [Validators.required, Validators.maxLength(80)]],
      priority: ['MEDIUM', [Validators.required]],
      description: ['', [Validators.required, Validators.maxLength(1000)]]
    });
  }

  ngOnInit(): void {
    this.unitService.getAll({ size: 200 }).subscribe({ next: (res) => this.units = res.content, error: () => {} });
    this.tenantService.getAll({ size: 200 }).subscribe({ next: (res) => this.tenants = res.content, error: () => {} });
  }

  submit(): void {
    this.serverError = null;
    this.fieldErrors = {};
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.maintenanceService.create(this.form.value).subscribe({
      next: (saved) => {
        this.saving = false;
        this.router.navigate(['/maintenance', saved.requestId]);
      },
      error: (err: ApiErrorResponse) => {
        this.saving = false;
        this.serverError = err.message;
        this.fieldErrors = err.fieldErrors ?? {};
      }
    });
  }
}
