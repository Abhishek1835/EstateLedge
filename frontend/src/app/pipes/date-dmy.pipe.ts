import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'dateDmy', standalone: true })
export class DateDmyPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '—';
    const parts = value.split('T')[0].split('-');
    if (parts.length !== 3) return value;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
}
