import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="dialog-backdrop" *ngIf="open" (click)="cancel.emit()">
      <div class="dialog-panel" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <h3 class="dialog-title">{{ title }}</h3>
        <p class="dialog-message">{{ message }}</p>
        <div class="dialog-actions">
          <button type="button" class="btn btn-cream btn-sm" (click)="cancel.emit()">Cancel</button>
          <button type="button" class="btn btn-sm" [ngClass]="danger ? 'btn-terracotta' : 'btn-olive'" (click)="confirm.emit()">
            {{ confirmLabel }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dialog-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(46, 42, 36, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      z-index: 1100;
    }
    .dialog-panel {
      width: 100%;
      max-width: 440px;
      background: #FFFBF2;
      border: 1px solid #DDD0B3;
      border-radius: 6px;
      padding: 1.25rem;
      box-shadow: 0 4px 14px rgba(46, 42, 36, 0.14);
    }
    .dialog-title {
      font-family: 'Source Serif 4', Georgia, serif;
      font-size: 1.2rem;
      margin: 0 0 0.5rem;
      color: #2E2A24;
    }
    .dialog-message {
      font-size: 0.94rem;
      color: #6B6255;
      margin-bottom: 1.25rem;
    }
    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
    }
  `]
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirm action';
  @Input() message = 'Are you sure you want to continue?';
  @Input() confirmLabel = 'Confirm';
  @Input() danger = true;
  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
}
