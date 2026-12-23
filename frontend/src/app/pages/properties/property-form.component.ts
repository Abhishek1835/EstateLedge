import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PropertyService } from '../../services/property.service';
import { ApiErrorResponse } from '../../models/models';
import { FormFieldComponent } from '../../shared/form-field.component';

@Component({
  selector: 'app-property-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, FormFieldComponent],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/properties">Properties</a> / {{ isEdit ? 'Edit Property' : 'New Property' }}
    </div>
    <div class="page-header">
      <h1 class="page-title">{{ isEdit ? 'Edit Property' : 'Add Property' }}</h1>
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="serverError">{{ serverError }}</div>

    <div class="ledger-panel" style="max-width: 720px;">
      <div class="ledger-panel-body">
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="row">
            <div class="col-md-4">
              <app-form-field label="Property Code" forId="propertyCode" [required]="true" [control]="form.get('propertyCode')" [serverError]="fieldErrors['propertyCode'] || null">
                <input id="propertyCode" type="text" class="form-control form-control-sm" formControlName="propertyCode" placeholder="PROP-BLR-02">
              </app-form-field>
            </div>
            <div class="col-md-8">
              <app-form-field label="Property Name" forId="propertyName" [required]="true" [control]="form.get('propertyName')" [serverError]="fieldErrors['propertyName'] || null">
                <input id="propertyName" type="text" class="form-control form-control-sm" formControlName="propertyName" placeholder="Banyan Courtyard">
              </app-form-field>
            </div>
          </div>

          <div class="row">
            <div class="col-md-4">
              <app-form-field label="Property Type" forId="propertyType" [required]="true" [control]="form.get('propertyType')" [serverError]="fieldErrors['propertyType'] || null">
                <select id="propertyType" class="form-select form-select-sm" formControlName="propertyType">
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Mixed Use">Mixed Use</option>
                </select>
              </app-form-field>
            </div>
            <div class="col-md-4">
              <app-form-field label="City" forId="city" [required]="true" [control]="form.get('city')" [serverError]="fieldErrors['city'] || null">
                <input id="city" type="text" class="form-control form-control-sm" formControlName="city" placeholder="Bengaluru">
              </app-form-field>
            </div>
            <div class="col-md-4">
              <app-form-field label="Manager Name" forId="managerName" [required]="true" [control]="form.get('managerName')" [serverError]="fieldErrors['managerName'] || null">
                <input id="managerName" type="text" class="form-control form-control-sm" formControlName="managerName">
              </app-form-field>
            </div>
          </div>

          <app-form-field label="Address" forId="address" [required]="true" [control]="form.get('address')" [serverError]="fieldErrors['address'] || null">
            <textarea id="address" rows="2" class="form-control form-control-sm" formControlName="address"></textarea>
          </app-form-field>

          <div class="form-check mb-3" *ngIf="isEdit">
            <input id="active" type="checkbox" class="form-check-input" formControlName="active">
            <label for="active" class="form-check-label">Property is active</label>
          </div>

          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-olive btn-sm" [disabled]="saving">
              {{ saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Property') }}
            </button>
            <a [routerLink]="isEdit ? ['/properties', id] : ['/properties']" class="btn btn-cream btn-sm">Cancel</a>
          </div>
        </form>
      </div>
    </div>
  `
})
export class PropertyFormComponent implements OnInit {
  form: FormGroup;
  isEdit = false;
  id: number | null = null;
  saving = false;
  serverError: string | null = null;
  fieldErrors: Record<string, string> = {};

  constructor(
    private fb: FormBuilder,
    private propertyService: PropertyService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.form = this.fb.group({
      propertyCode: ['', [Validators.required, Validators.maxLength(30), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
      propertyName: ['', [Validators.required, Validators.maxLength(150)]],
      propertyType: ['Residential', [Validators.required, Validators.maxLength(50)]],
      address: ['', [Validators.required, Validators.maxLength(255)]],
      city: ['', [Validators.required, Validators.maxLength(100)]],
      managerName: ['', [Validators.required, Validators.maxLength(120)]],
      active: [true]
    });
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.id = Number(idParam);
      this.propertyService.getById(this.id).subscribe({
        next: (p) => this.form.patchValue(p),
        error: (err: ApiErrorResponse) => { this.serverError = err.message; }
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
      ? this.propertyService.update(this.id, this.form.value)
      : this.propertyService.create(this.form.value);

    req.subscribe({
      next: (saved) => {
        this.saving = false;
        this.router.navigate(['/properties', saved.propertyId]);
      },
      error: (err: ApiErrorResponse) => {
        this.saving = false;
        this.serverError = err.message;
        this.fieldErrors = err.fieldErrors ?? {};
      }
    });
  }
}
