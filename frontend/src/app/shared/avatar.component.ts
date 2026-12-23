import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `<span class="avatar-circle" [ngClass]="toneClass" [style.width.px]="size" [style.height.px]="size">{{ initials }}</span>`,
  styles: [`
    .avatar-circle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      font-weight: 700;
      font-size: 13px;
      letter-spacing: 0.03em;
      flex-shrink: 0;
      border: 1px solid rgba(46, 42, 36, 0.12);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.35);
    }
    .tone-olive { background: #E4E9DA; color: #3D4929; }
    .tone-terra { background: #F4E4DC; color: #873F23; }
    .tone-amber { background: #F5EBD4; color: #754C09; }
    .tone-stone { background: #EAE2D0; color: #4A4338; }
  `]
})
export class AvatarComponent {
  @Input({ required: true }) name = '';
  @Input() size = 38;

  get initials(): string {
    const parts = (this.name || '?').trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (parts[0] || '?').slice(0, 2).toUpperCase();
  }

  get toneClass(): string {
    const tones = ['tone-olive', 'tone-terra', 'tone-amber', 'tone-stone'];
    let hash = 0;
    for (let i = 0; i < this.name.length; i++) {
      hash = (hash + this.name.charCodeAt(i)) % tones.length;
    }
    return tones[hash];
  }
}
