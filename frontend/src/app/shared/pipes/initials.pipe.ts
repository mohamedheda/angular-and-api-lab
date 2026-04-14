import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'initials',
  standalone: true,
})
export class InitialsPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return '?';
    }
    const trimmed = value.trim();
    if (trimmed.includes('@')) {
      const local = trimmed.split('@')[0] ?? '';
      const letters = local.replace(/[^a-zA-Z]/g, '');
      if (letters.length >= 2) {
        return (letters[0]! + letters[1]!).toUpperCase();
      }
      return (letters[0] ?? '?').toUpperCase();
    }
    const parts = trimmed.split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return '?';
    }
    if (parts.length === 1) {
      return parts[0]!.slice(0, 2).toUpperCase();
    }
    return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
  }
}
