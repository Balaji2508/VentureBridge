import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'istDate',
  standalone: true
})
export class IstDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined, format: 'date' | 'datetime' | 'time' = 'datetime'): string {
    if (!value) return '';

    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);

    const options: Intl.DateTimeFormatOptions = {
      timeZone: 'Asia/Kolkata'
    };

    if (format === 'date') {
      options.day = '2-digit';
      options.month = '2-digit';
      options.year = 'numeric';
      return new Intl.DateTimeFormat('en-IN', options).format(date);
    }

    if (format === 'time') {
      options.hour = '2-digit';
      options.minute = '2-digit';
      options.hour12 = true;
      return new Intl.DateTimeFormat('en-IN', options).format(date);
    }

    // Default: 'datetime'
    options.day = '2-digit';
    options.month = 'short';
    options.year = 'numeric';
    options.hour = '2-digit';
    options.minute = '2-digit';
    options.hour12 = true;
    return new Intl.DateTimeFormat('en-IN', options).format(date);
  }
}
