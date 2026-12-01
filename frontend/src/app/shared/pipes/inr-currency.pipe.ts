import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'inrCurrency',
  standalone: true
})
export class InrCurrencyPipe implements PipeTransform {
  transform(value: number | null | undefined, compact: boolean = false): string {
    if (value === null || value === undefined || isNaN(value)) {
      return '₹0';
    }

    if (compact) {
      if (value >= 10000000) {
        return `₹${(value / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
      }
      if (value >= 100000) {
        return `₹${(value / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
      }
      if (value >= 1000) {
        return `₹${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
      }
    }

    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(value);
    } catch (e) {
      return `₹${value.toLocaleString('en-IN')}`;
    }
  }
}
