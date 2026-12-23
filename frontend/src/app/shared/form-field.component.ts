import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl } from '@angular/forms';

@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="mb-3">
      <label class="form-label" [attr.for]="forId || null">
        {{ label }} <span class="text-danger" *ngIf="required">*</span>
      </label>
      <ng-content></ng-content>
      <div class="field-error" *ngIf="errorText">{{ errorText }}</div>
    </div>
  `
})
export class FormFieldComponent {
  @Input({ required: true }) label = '';
  @Input() forId = '';
  @Input() required = false;
  @Input() control: AbstractControl | null = null;
  @Input() serverError: string | null = null;

  get errorText(): string | null {
    if (this.serverError) return this.serverError;
    const c = this.control;
    if (!c || !c.invalid || (!c.touched && !c.dirty)) return null;
    if (c.errors?.['required']) return `${this.label} is required.`;
    if (c.errors?.['email']) return 'Enter a valid email address.';
    if (c.errors?.['maxlength']) return `Must be at most ${c.errors['maxlength'].requiredLength} characters.`;
    if (c.errors?.['minlength']) return `Must be at least ${c.errors['minlength'].requiredLength} characters.`;
    if (c.errors?.['min']) return `Value must be at least ${c.errors['min'].min}.`;
    if (c.errors?.['pattern']) return `Invalid format for ${this.label.toLowerCase()}.`;
    return 'Please check this field.';
  }
}
