import { Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';

/**
 * Dates show and type as DD/MM/YYYY (Indian format) in every datepicker. The native adapter can only read the
 * browser's own format, so typed values like 28/09/2026, 28-9-26 or 28.09.2026 are read day-first here.
 */
@Injectable()
export class AppDateAdapter extends NativeDateAdapter {
  override parse(value: unknown, parseFormat?: unknown): Date | null {
    if (typeof value === 'string') {
      const match = value.trim().match(/^(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{2}|\d{4})$/);
      if (match) {
        const day = Number(match[1]), month = Number(match[2]) - 1;
        let year = Number(match[3]);
        if (match[3].length === 2) year += 2000;
        const date = this.createDateSafe(year, month, day);
        return date ?? this.invalid();
      }
    }
    return super.parse(value, parseFormat);
  }

  override format(date: Date, displayFormat: object): string {
    // The input box: always 28/09/2026. Calendar headers and labels keep the adapter's own formats.
    if (displayFormat && (displayFormat as Intl.DateTimeFormatOptions).year === 'numeric' && (displayFormat as Intl.DateTimeFormatOptions).month === 'numeric') {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
    }
    return super.format(date, displayFormat);
  }

  private createDateSafe(year: number, month: number, day: number): Date | null {
    if (month < 0 || month > 11 || day < 1 || day > 31) return null;
    const date = new Date(year, month, day);
    return date.getMonth() === month ? date : null;
  }
}
