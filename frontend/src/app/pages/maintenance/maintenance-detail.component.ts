import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MaintenanceService } from '../../services/maintenance.service';
import { ApiErrorResponse, MaintenanceRequestItem, MaintenanceStatus } from '../../models/models';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { DateDmyPipe } from '../../pipes/date-dmy.pipe';

@Component({
  selector: 'app-maintenance-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, StatusBadgeComponent, ConfirmDialogComponent, DateDmyPipe],
  template: `
    <div class="breadcrumb-bar">
      <a routerLink="/maintenance">Maintenance</a> / Request #{{ request?.requestId }}
    </div>

    <div class="alert-danger-flat mb-3" *ngIf="error" role="alert">{{ error }}</div>
    <div class="alert-success-flat mb-3" *ngIf="notice">{{ notice }}</div>

    <ng-container *ngIf="request">
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ request.issueCategory }} &mdash; Unit {{ request.unitNumber }}</h1>
          <div class="text-secondary small">
            Logged on <span class="tabular">{{ request.requestDate | dateDmy }}</span>
            by {{ request.tenantName }} ({{ request.propertyName }})
          </div>
        </div>
        <button type="button" class="btn btn-cream btn-sm text-danger" *ngIf="request.status === 'OPEN'" (click)="confirmDeleteOpen = true">
          Delete Request
        </button>
      </div>

      <!-- Status progress bar (flat, office-style) -->
      <div class="ledger-panel mb-4">
        <div class="ledger-panel-body">
          <div class="status-steps">
            <div *ngFor="let s of steps" class="status-step"
                 [class.is-done]="stepIndex(s) < stepIndex(request.status)"
                 [class.is-current]="s === request.status">
              {{ s.replace('_', ' ') }}
            </div>
          </div>
        </div>
      </div>

      <div class="ledger-panel mb-4">
        <div class="ledger-panel-body">
          <dl class="row detail-dl mb-0">
            <div class="col-md-3"><dt>Current Status</dt><dd><app-status-badge [value]="request.status"></app-status-badge></dd></div>
            <div class="col-md-3"><dt>Priority</dt><dd><app-status-badge [value]="request.priority"></app-status-badge></dd></div>
            <div class="col-md-3"><dt>Days Open</dt><dd class="tabular">{{ request.daysOpen }}</dd></div>
            <div class="col-md-3"><dt>Unit</dt><dd><a [routerLink]="['/units', request.unitId]" class="table-link">{{ request.unitNumber }}</a></dd></div>
            <div class="col-12"><dt>Description</dt><dd>{{ request.description }}</dd></div>
            <div class="col-12" *ngIf="request.resolutionNotes">
              <dt>Resolution Notes</dt>
              <dd class="mb-0">{{ request.resolutionNotes }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <!-- Advance workflow -->
      <div class="ledger-panel" *ngIf="nextStatus">
        <div class="ledger-panel-header">
          <span>Advance Status to {{ nextStatus.replace('_', ' ') }}</span>
        </div>
        <div class="ledger-panel-body">
          <div class="mb-3" *ngIf="nextStatus === 'RESOLVED'">
            <label class="form-label" for="resolutionNotes">Resolution Notes <span class="text-danger">*</span></label>
            <textarea id="resolutionNotes" rows="3" class="form-control form-control-sm" [(ngModel)]="resolutionNotes"
                      placeholder="Document what was repaired or replaced..."></textarea>
          </div>
          <button type="button" class="btn btn-olive btn-sm" (click)="advance()">
            Move to {{ nextStatus.replace('_', ' ') }}
          </button>
        </div>
      </div>

      <app-confirm-dialog
        [open]="confirmDeleteOpen"
        title="Delete Maintenance Request"
        message="Only OPEN requests can be deleted. Permanently delete this request?"
        confirmLabel="Delete"
        (confirm)="deleteRequest()"
        (cancel)="confirmDeleteOpen = false">
      </app-confirm-dialog>
    </ng-container>
  `,
  styles: [`
    .status-steps {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.5rem;
    }
    .status-step {
      text-align: center;
      padding: 0.5rem;
      border-radius: 4px;
      border: 1px solid #DDD0B3;
      background: #F6F0E1;
      color: #6B6255;
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.03em;
    }
    .status-step.is-done {
      background: #E9F2EA;
      border-color: #B9D4BC;
      color: #3F6B45;
    }
    .status-step.is-current {
      background: #4C5A34;
      border-color: #4C5A34;
      color: #FFFBF2;
    }
    @media (max-width: 575.98px) {
      .status-steps { grid-template-columns: repeat(2, 1fr); }
    }
  `]
})
export class MaintenanceDetailComponent implements OnInit {
  request: MaintenanceRequestItem | null = null;
  steps: MaintenanceStatus[] = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED'];
  resolutionNotes = '';
  error: string | null = null;
  notice: string | null = null;
  confirmDeleteOpen = false;

  constructor(private route: ActivatedRoute, private router: Router, private maintenanceService: MaintenanceService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.maintenanceService.getById(id).subscribe({
      next: (r) => this.request = r,
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }

  stepIndex(status: MaintenanceStatus): number {
    return this.steps.indexOf(status);
  }

  get nextStatus(): MaintenanceStatus | null {
    if (!this.request) return null;
    const idx = this.stepIndex(this.request.status);
    return idx >= 0 && idx < this.steps.length - 1 ? this.steps[idx + 1] : null;
  }

  advance(): void {
    if (!this.request || !this.nextStatus) return;
    this.error = null;
    this.notice = null;
    if (this.nextStatus === 'RESOLVED' && !this.resolutionNotes.trim()) {
      this.error = 'Resolution notes are required to mark a request as RESOLVED.';
      return;
    }
    this.maintenanceService.updateStatus(this.request.requestId, {
      status: this.nextStatus,
      resolutionNotes: this.resolutionNotes.trim() || undefined
    }).subscribe({
      next: (updated) => {
        this.request = updated;
        this.notice = `Status updated to ${updated.status.replace('_', ' ')}.`;
      },
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }

  deleteRequest(): void {
    if (!this.request) return;
    this.confirmDeleteOpen = false;
    this.maintenanceService.delete(this.request.requestId).subscribe({
      next: () => this.router.navigate(['/maintenance']),
      error: (err: ApiErrorResponse) => this.error = err.message
    });
  }
}
