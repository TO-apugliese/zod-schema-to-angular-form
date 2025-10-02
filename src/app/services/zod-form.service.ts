import { Injectable } from '@angular/core';
import { FormControl, FormGroup, AbstractControl, ValidatorFn, Validators } from '@angular/forms';
import { z, ZodSchema, ZodObject, ZodOptional, ZodNullable } from 'zod';

interface FormRegistration<T = any> {
  formGroup: FormGroup;
  schema: ZodSchema<T>;
}

@Injectable({
  providedIn: 'root'
})
export class ZodFormService {
  private forms = new Map<string, FormRegistration>();

  /**
   * Creates a FormGroup from Zod schema
   */
  createForm<T extends z.ZodRawShape>(
    formId: string,
    schema: ZodSchema,
    initialData?: Partial<any>
  ): FormGroup {
    // Extract the inner schema for FormGroup creation
    const baseSchema = schema instanceof z.ZodEffects ? schema._def.schema : schema;
    const formGroup = this.createFormGroup(baseSchema as ZodObject<T>);

    if (initialData) {
      formGroup.patchValue(initialData);
    }

    this.forms.set(formId, { formGroup, schema });

    return formGroup;
  }

  /**
   * Validates form and returns typed result
   */
  validateForm<T>(formId: string): { success: true; data: T } | { success: false; errors: { [key: string]: string[] } } {
    const formState = this.forms.get(formId);
    if (!formState) {
      return { success: false, errors: { form: ['Form not found'] } };
    }

    return this.validateFormWithSchema(formState.formGroup, formState.schema) as any;
  }


  /**
   * Gets validation errors for specific field
   */
  getFieldErrors(formId: string, fieldPath: string): string[] {
    const formState = this.forms.get(formId);
    if (!formState) return [];

    const control = formState.formGroup.get(fieldPath);
    if (!control || !control.errors) return [];

    const errors: string[] = [];

    if (control.errors['required']) {
      errors.push('This field is required');
    }

    if (control.errors['zodValidation']) {
      errors.push(control.errors['zodValidation'].message);
    }

    return errors;
  }

  /**
   * Checks if field has errors and is touched
   */
  hasFieldError(formId: string, fieldPath: string): boolean {
    const formState = this.forms.get(formId);
    if (!formState) return false;

    const control = formState.formGroup.get(fieldPath);
    return control ? control.invalid && control.touched : false;
  }

  /**
   * Resets form to initial values
   */
  resetForm(formId: string, newData?: any): void {
    const formState = this.forms.get(formId);
    if (!formState) return;

    formState.formGroup.reset(newData);
  }

  /**
   * Creates FormGroup from Zod schema
   */
  private createFormGroup<T extends z.ZodRawShape>(schema: ZodObject<T>): FormGroup {
    const controls: { [key: string]: AbstractControl } = {};

    for (const [key, zodField] of Object.entries(schema.shape)) {
      controls[key] = this.createFormControl(zodField as ZodSchema);
    }

    return new FormGroup(controls);
  }

  /**
   * Creates FormControl with Zod validation
   */
  private createFormControl(zodField: ZodSchema): AbstractControl {
    // Handle nested objects
    if (zodField instanceof z.ZodObject) {
      return this.createFormGroup(zodField);
    }

    const validators: ValidatorFn[] = [];
    const isOptional = zodField instanceof ZodOptional || zodField instanceof ZodNullable;

    // Add required validator if not optional
    if (!isOptional) {
      validators.push(Validators.required);
    }

    // Add Zod validator
    validators.push(this.createZodValidator(zodField));

    return new FormControl('', validators);
  }

  /**
   * Creates Zod validator function using safeParse for better performance
   */
  private createZodValidator(zodField: ZodSchema): ValidatorFn {
    return (control: AbstractControl) => {
      const value = control.value;

      // Skip validation for empty values (let required validator handle it)
      if (value === null || value === undefined || value === '') {
        return null;
      }

      const result = zodField.safeParse(value);

      if (result.success) {
        return null; // Valid
      }

      // Return first error message
      return {
        zodValidation: {
          message: result.error.errors[0].message
        }
      };
    };
  }

  /**
   * Validates form with Zod schema using safeParse for better performance and error handling
   */
  private validateFormWithSchema<T>(
    formGroup: FormGroup,
    schema: ZodSchema<T>
  ): { success: true; data: T } | { success: false; errors: { [key: string]: string[] } } {

    formGroup.markAllAsTouched();

    const result = schema.safeParse(formGroup.value);

    if (result.success) {
      return { success: true, data: result.data };
    }

    // Process validation errors
    const errors: { [key: string]: string[] } = {};

    result.error.errors.forEach(err => {
      const path = err.path.join('.');
      if (!errors[path]) {
        errors[path] = [];
      }
      errors[path].push(err.message);
    });

    return { success: false, errors };
  }

}
