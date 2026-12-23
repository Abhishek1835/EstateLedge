import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="pager-bar" *ngIf="totalElements > 0">
      <span class="pager-info tabular">
        Showing page <strong>{{ page + 1 }}</strong> of <strong>{{ Math.max(totalPages, 1) }}</strong>
        &middot; {{ totalElements }} total record{{ totalElements === 1 ? '' : 's' }}
      </span>
      <div class="pager-controls">
        <button type="button" class="btn btn-cream btn-sm" [disabled]="page <= 0" (click)="pageChange.emit(page - 1)">
          &larr; Prev
        </button>
        <button *ngFor="let p of visiblePages"
                type="button"
                class="btn btn-sm pager-num tabular"
                [ngClass]="p === page ? 'btn-olive' : 'btn-cream'"
                (click)="pageChange.emit(p)">
          {{ p + 1 }}
        </button>
        <button type="button" class="btn btn-cream btn-sm" [disabled]="page + 1 >= totalPages" (click)="pageChange.emit(page + 1)">
          Next &rarr;
        </button>
      </div>
    </div>
  `,
  styles: [`
    .pager-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.75rem;
      padding: 0.85rem 1.2rem;
      border-top: 1px solid #DCD0B3;
      background: linear-gradient(180deg, #F6EFE0 0%, #EDE3CC 100%);
      font-size: 15px;
      color: #5C5347;
    }
    .pager-controls { display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; }
    .pager-num { min-width: 42px; padding: 0 0.6rem; }
  `]
})
export class PaginationComponent {
  Math = Math;
  @Input() page = 0;
  @Input() totalPages = 0;
  @Input() totalElements = 0;
  @Output() pageChange = new EventEmitter<number>();

  get visiblePages(): number[] {
    const total = Math.max(this.totalPages, 1);
    const start = Math.max(0, this.page - 2);
    const end = Math.min(total, start + 5);
    const pages: number[] = [];
    for (let i = start; i < end; i++) pages.push(i);
    return pages;
  }
}
