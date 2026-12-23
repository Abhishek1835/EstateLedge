import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-badge" [ngClass]="badgeClass">
      <span class="status-dot" aria-hidden="true"></span>
      <span>{{ displayLabel }}</span>
    </span>
  `,
  styles: [`
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.34rem;
      padding: 0.18rem 0.52rem;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      border-radius: 4px;
      border: 1px solid transparent;
      white-space: nowrap;
      text-transform: uppercase;
      line-height: 1.2;
    }
    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background-color: currentColor;
      flex-shrink: 0;
    }
    .tone-success {
      background: #E9F2EA;
      color: #3F6B45;
      border-color: #B9D4BC;
    }
    .tone-warning {
      background: #FAF2E0;
      color: #8A5A0B;
      border-color: #E0C88F;
    }
    .tone-danger {
      background: #F9E8E8;
      color: #9B2C2C;
      border-color: #DFB2B2;
    }
    .tone-olive {
      background: #ECEFE6;
      color: #4C5A34;
      border-color: #C3CBB2;
    }
    .tone-terracotta {
      background: #F7ECE7;
      color: #A14F2F;
      border-color: #DDB9AA;
    }
    .tone-muted {
      background: #EEE8DA;
      color: #6B6255;
      border-color: #D5C8AC;
    }
  `]
})
export class StatusBadgeComponent {
  @Input({ required: true }) value = '';

  get displayLabel(): string {
    return (this.value || '').replace(/_/g, ' ');
  }

  get badgeClass(): string {
    switch ((this.value || '').toUpperCase()) {
      case 'ACTIVE':
      case 'OCCUPIED':
      case 'RESOLVED':
      case 'TRUE':
        return 'tone-success';
      case 'VACANT':
      case 'UPCOMING':
      case 'LOW':
        return 'tone-olive';
      case 'ASSIGNED':
      case 'IN_PROGRESS':
      case 'MEDIUM':
        return 'tone-warning';
      case 'HIGH':
      case 'TERMINATED':
      case 'OPEN':
        return 'tone-danger';
      case 'EXPIRED':
        return 'tone-terracotta';
      case 'INACTIVE':
      case 'FALSE':
      default:
        return 'tone-muted';
    }
  }
}
