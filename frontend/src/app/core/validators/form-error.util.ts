import { AbstractControl, FormGroup } from '@angular/forms';

/**
 * Maps Spring Boot field-level validation errors (`err.error.data`) onto matching Angular FormGroup controls
 * and returns a clear user-facing summary message.
 */
export function applyServerValidationErrors(
  form: FormGroup,
  err: any,
  fieldAliases: Record<string, string> = {}
): string {
  if (!err || err.status === 0) {
    return 'Unable to reach the server. Please check your connection and try again.';
  }

  const serverData = err.error?.data;
  if (serverData && typeof serverData === 'object' && !Array.isArray(serverData)) {
    const entries = Object.entries(serverData as Record<string, string>);
    for (const [rawKey, message] of entries) {
      const targetKey = fieldAliases[rawKey] || rawKey;
      const control = form.get(targetKey);
      if (control && typeof message === 'string') {
        const current = control.errors || {};
        control.setErrors({ ...current, serverError: message });
        control.markAsTouched();
      }
    }
    if (entries.length > 0 && typeof entries[0][1] === 'string') {
      return entries[0][1];
    }
  }

  return err.error?.message || 'Unable to save changes. Please review your input and try again.';
}

/**
 * Returns whether a form control should display its validation error state immediately.
 */
export function showFieldError(control: AbstractControl | null, submitted = false): boolean {
  return !!(control && control.invalid && (control.touched || control.dirty || submitted));
}

/**
 * Resolves a clear human-readable message for a control's current validation errors.
 */
export function getControlErrorMessage(
  control: AbstractControl | null,
  labels: { required?: string; email?: string; minlength?: string; min?: string; max?: string; pattern?: string } = {}
): string {
  if (!control || !control.errors) return '';
  const errors = control.errors;
  if (errors['serverError']) return String(errors['serverError']);
  if (errors['required']) return labels.required || errors['message'] || 'This field is required.';
  if (errors['email']) return labels.email || 'Enter a valid email address.';
  if (errors['mismatch']) return 'Passwords do not match.';
  if (errors['weakPassword']) return errors['weakPassword'].message;
  if (errors['invalidPhone']) return errors['invalidPhone'].message;
  if (errors['invalidPan']) return errors['invalidPan'].message;
  if (errors['invalidGstin']) return errors['invalidGstin'].message;
  if (errors['invalidPincode']) return errors['invalidPincode'].message;
  if (errors['invalidCinLlpin']) return errors['invalidCinLlpin'].message;
  if (errors['invalidUrl']) return errors['invalidUrl'].message;
  if (errors['futureDate']) return errors['futureDate'].message;
  if (errors['pastDate']) return errors['pastDate'].message;
  if (errors['invalidDate']) return errors['invalidDate'].message;
  if (errors['minlength']) {
    return labels.minlength || `Must be at least ${errors['minlength'].requiredLength} characters.`;
  }
  if (errors['min']) {
    return labels.min || `Value must be at least ${errors['min'].min}.`;
  }
  if (errors['max']) {
    return labels.max || `Value must not exceed ${errors['max'].max}.`;
  }
  if (errors['pattern']) return labels.pattern || 'Please enter a valid format.';
  return 'Invalid value.';
}
