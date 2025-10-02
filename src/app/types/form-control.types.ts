import { FormControl, FormGroup } from '@angular/forms';

/**
 * Converts a type to FormControl types recursively
 * - Primitive types become FormControl<T>
 * - Objects become FormGroup<FormControlsOf<T>>
 * - Optional fields become REQUIRED FormControls (always exist) but with optional value types
 */
export type FormControlsOf<T> = {
  [K in keyof T]-?: T[K] extends object
    ? T[K] extends (infer U)[] // Handle arrays
      ? FormControl<T[K]>
      : FormGroup<FormControlsOf<T[K]>> // Handle nested objects
    : FormControl<T[K]> // Handle primitives
};

/**
 * Creates a typed FormGroup from a Zod inferred type
 */
export type TypedFormGroup<T> = FormGroup<FormControlsOf<T>>;
