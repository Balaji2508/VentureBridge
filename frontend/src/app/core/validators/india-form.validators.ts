import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export class IndiaFormValidators {
  /**
   * 10-character Permanent Account Number (PAN) issued by Income Tax Department.
   * Format: 5 uppercase letters + 4 digits + 1 uppercase letter (e.g. ABCDE1234F).
   */
  static pan(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const value = String(control.value).trim().toUpperCase();
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    return panRegex.test(value) ? null : { invalidPan: { value: control.value, message: 'Enter a valid 10-character PAN (e.g. AABCN1234F).' } };
  }

  /**
   * 15-character Goods and Services Tax Identification Number (GSTIN).
   * Format: 2-digit state code + 10-char PAN + 1 entity code + 'Z' + 1 checksum digit/char.
   */
  static gstin(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const value = String(control.value).trim().toUpperCase();
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    return gstinRegex.test(value) ? null : { invalidGstin: { value: control.value, message: 'Enter a valid 15-character GSTIN (e.g. 29AABCN1234F1Z5).' } };
  }

  /**
   * 6-digit Indian Postal Identification Number (PIN code).
   * Valid: First digit must not be 0.
   */
  static pincode(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const value = String(control.value).trim();
    const pinRegex = /^[1-9][0-9]{5}$/;
    return pinRegex.test(value) ? null : { invalidPincode: { value: control.value, message: 'PIN code must be a valid 6-digit Indian postal code.' } };
  }

  /**
   * 10-digit Indian Mobile Phone Number.
   * Optional prefix: +91, 91, or bare 10-digit number starting with 6, 7, 8, or 9.
   */
  static phone(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const value = String(control.value).trim().replace(/[\s\-]/g, '');
    const phoneRegex = /^(\+91|91)?[6-9][0-9]{9}$/;
    return phoneRegex.test(value) ? null : { invalidPhone: { value: control.value, message: 'Mobile number must contain 10 digits (starting with 6-9).' } };
  }

  /**
   * 21-character Corporate Identity Number (CIN) for Companies, or 8-char LLPIN for LLPs.
   */
  static cinOrLlpin(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const value = String(control.value).trim().toUpperCase();
    const cinRegex = /^[LU]{1}[0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
    const llpinRegex = /^([A-Z]{3}-[0-9]{4}|[A-Z0-9]{8})$/;
    if (cinRegex.test(value) || llpinRegex.test(value)) {
      return null;
    }
    return { invalidCinLlpin: { value: control.value, message: 'Enter a valid 21-character MCA CIN or 8-character LLPIN.' } };
  }

  /**
   * Strong password: min 8 chars, at least 1 uppercase, 1 lowercase, and 1 digit.
   */
  static strongPassword(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const value = String(control.value);
    const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    return strongRegex.test(value)
      ? null
      : { weakPassword: { message: 'Password must be at least 8 characters and include uppercase, lowercase, and a number.' } };
  }

  /**
   * Cross-field validator ensuring confirmControl matches sourceControl.
   */
  static matchField(sourceName: string, targetName: string): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const source = group.get(sourceName);
      const target = group.get(targetName);
      if (!source || !target) return null;
      if (!target.value) return null;
      if (source.value !== target.value) {
        const existing = target.errors || {};
        target.setErrors({ ...existing, mismatch: true });
        return { mismatch: true };
      } else if (target.errors?.['mismatch']) {
        const { mismatch, ...rest } = target.errors;
        target.setErrors(Object.keys(rest).length ? rest : null);
      }
      return null;
    };
  }

  /**
   * Optional HTTP/HTTPS URL format validation.
   */
  static optionalUrl(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const value = String(control.value).trim();
    const urlRegex = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
    return urlRegex.test(value) ? null : { invalidUrl: { message: 'Enter a valid URL starting with http:// or https://.' } };
  }

  /**
   * Past or today date validator (for incorporation date, etc.).
   */
  static pastOrToday(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const inputDate = new Date(control.value);
    if (isNaN(inputDate.getTime())) return { invalidDate: { message: 'Enter a valid date.' } };
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return inputDate <= today ? null : { futureDate: { message: 'Date cannot be in the future.' } };
  }

  /**
   * Future date/time validator (for meeting/pitch/demo scheduling).
   */
  static futureDateTime(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const inputDate = new Date(control.value);
    if (isNaN(inputDate.getTime())) return { invalidDate: { message: 'Enter a valid date and time.' } };
    return inputDate.getTime() > Date.now() ? null : { pastDate: { message: 'Scheduled date and time must be in the future.' } };
  }

  /**
   * Requires non-empty string after trimming whitespace.
   */
  static trimmedRequired(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined) {
      return { required: true };
    }
    const str = String(control.value).trim();
    return str.length > 0 ? null : { required: true, message: 'This field cannot be blank.' };
  }
}
