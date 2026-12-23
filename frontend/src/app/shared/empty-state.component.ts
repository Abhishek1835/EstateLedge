import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="empty-state">
      <div class="empty-title">{{ title }}</div>
      <div class="empty-message" *ngIf="message">{{ message }}</div>
      <div class="mt-2"><ng-content></ng-content></div>
    </div>
  `,
  styles: [`
    .empty-state {
      text-align: center;
      padding: 2rem 1rem;
      color: #6B6255;
    }
    .empty-title {
      font-weight: 600;
      color: #2E2A24;
      margin-bottom: 0.25rem;
    }
    .empty-message {
      font-size: 0.9rem;
    }
  `]
})
export class EmptyStateComponent {
  @Input() title = 'No records found';
  @Input() message = 'Try adjusting your search or filter criteria.';
}
