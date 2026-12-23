import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TenantService } from '../../services/tenant.service';
import { ApiErrorResponse } from '../../models/models';
import { FormFieldComponent } from '../../shared/form-field.component';

@Component({
  selector: 'app-tenant-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, FormFieldComponent],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/tenants">Tenants</a> / {{ isEdit ? 'Edit Tenant' : 'New Tenant' }}
    </div>
    <div class="page-header">
      <h1 class="page-title">{{ isEdit ? 'Edit Tenant' : 'Register Tenant' }}</h1>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="serverError">{{ serverError }}</div>

    <div class="ledger-panel" style="max-width: 680px;">
      <div class="ledger-panel-body">
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="row">
            <div class="col-md-4">
              <app-form-field label="Tenant Code" forId="tenantCode" [required]="true" [control]="form.get('tenantCode')" [serverError]="fieldErrors['tenantCode'] || null">
                <input id="tenantCode" type="text" class="form-control form-control-sm" formControlName="tenantCode" placeholder="TEN-1011">
              </app-form-field>
            </div>
            <div class="col-md-8">
              <app-form-field label="Full Name" forId="fullName" [required]="true" [control]="form.get('fullName')" [serverError]="fieldErrors['fullName'] || null">
                <input id="fullName" type="text" class="form-control form-control-sm" formControlName="fullName">
              </app-form-field>
            </div>
          </div>

          <div class="row">
            <div class="col-md-5">
              <app-form-field label="Phone" forId="phone" [required]="true" [control]="form.get('phone')" [serverError]="fieldErrors['phone'] || null">
                <input id="phone" type="text" class="form-control form-control-sm tabular" formControlName="phone" placeholder="9876543210">
              </app-form-field>
            </div>
            <div class="col-md-7">
              <app-form-field label="Email" forId="email" [required]="true" [control]="form.get('email')" [serverError]="fieldErrors['email'] || null">
                <input id="email" type="email" class="form-control form-control-sm" formControlName="email">
              </app-form-field>
            </div>
          </div>

          <app-form-field label="Current Address" forId="currentAddress" [required]="true" [control]="form.get('currentAddress')" [serverError]="fieldErrors['currentAddress'] || null">
            <textarea id="currentAddress" rows="2" class="form-control form-control-sm" formControlName="currentAddress"></textarea>
          </app-form-field>

          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-olive btn-sm" [disabled]="saving">
              {{ saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Register Tenant') }}
            </button>
            <a [routerLink]="isEdit ? ['/tenants', id] : ['/tenants']" class="btn btn-cream btn-sm">Cancel</a>
          </div>
        </form>
      </div>
    </div>
  `
})
export class TenantFormComponent implements OnInit {
  form: FormGroup;
  isEdit = false;
  id: number | null = null;
  saving = false;
  serverError: string | null = null;
  fieldErrors: Record<string, string> = {};

  constructor(
    private fb: FormBuilder,
    private tenantService: TenantService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.form = this.fb.group({
      tenantCode: ['', [Validators.required, Validators.maxLength(30), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
      fullName: ['', [Validators.required, Validators.maxLength(150)]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s]{10,15}$/)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      currentAddress: ['', [Validators.required, Validators.maxLength(255)]]
    });
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.id = Number(idParam);
      this.tenantService.getById(this.id).subscribe({
        next: (t) => this.form.patchValue(t),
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
    const req = this.isEdit && this.id
      ? this.tenantService.update(this.id, this.form.value)
      : this.tenantService.create(this.form.value);

    req.subscribe({
      next: (saved) => {
        this.saving = false;
        this.router.navigate(['/tenants', saved.tenantId]);
      },
      error: (err: ApiErrorResponse) => {
        this.saving = false;
        this.serverError = err.message;
        this.fieldErrors = err.fieldErrors ?? {};
      }
    });
  }
}
