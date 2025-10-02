import { Injectable } from '@angular/core';
import { FormControl, FormGroup, AbstractControl, ValidatorFn, Validators } from '@angular/forms';
import { z, ZodSchema, ZodObject, ZodOptional, ZodNullable } from 'zod';

interface ChannelRegistration<T = any> {
  formGroup: FormGroup;
  schema: ZodSchema<T>;
}

@Injectable({
  providedIn: 'root'
})
export class ChannelFormService {
  private channelModels = new Map<string, ChannelRegistration>();

  /**
   * Creates a channel-specific FormGroup from Zod schema
   * Each channel represents a business domain (login, public area, agent area)
   */
  createChannelModel<T extends z.ZodRawShape>(
    channelId: string,
    schema: ZodSchema,
    initialData?: Partial<any>
  ): FormGroup {
    // Extract the inner schema for FormGroup creation
    const baseSchema = schema instanceof z.ZodEffects ? schema._def.schema : schema;
    const formGroup = this.transformZodSchemaToFormGroup(baseSchema as ZodObject<T>);

    if (initialData) {
      formGroup.patchValue(initialData);
    }

    this.channelModels.set(channelId, { formGroup, schema });

    return formGroup;
  }

  /**
   * Validates channel data and returns typed result
   */
  validateChannelModel<T>(channelId: string): { success: true; data: T } | { success: false; errors: { [key: string]: string[] } } {
    const channelState = this.channelModels.get(channelId);
    if (!channelState) {
      return { success: false, errors: { channel: ['Channel not found'] } };
    }

    return this.validateChannelModelWithSchema(channelState.formGroup, channelState.schema) as any;
  }


  /**
   * Gets validation errors for specific field in channel
   */
  getChannelModelFieldErrors(channelId: string, fieldPath: string): string[] {
    const channelState = this.channelModels.get(channelId);
    if (!channelState) return [];

    const control = channelState.formGroup.get(fieldPath);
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
   * Checks if field has errors and is touched in channel
   */
  hasChannelModelFieldError(channelId: string, fieldPath: string): boolean {
    const channelState = this.channelModels.get(channelId);
    if (!channelState) return false;

    const control = channelState.formGroup.get(fieldPath);
    return control ? control.invalid && control.touched : false;
  }

  /**
   * Resets channel form to initial values
   */
  resetChannelModel(channelId: string, newData?: any): void {
    const channelState = this.channelModels.get(channelId);
    if (!channelState) return;

    channelState.formGroup.reset(newData);
  }

  /**
   * Creates FormGroup from Zod schema
   */
  private transformZodSchemaToFormGroup<T extends z.ZodRawShape>(schema: ZodObject<T>): FormGroup {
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
      return this.transformZodSchemaToFormGroup(zodField);
    }

    const validators: ValidatorFn[] = [];
    const isOptional = zodField instanceof ZodOptional || zodField instanceof ZodNullable;

    // Add required validator if not optional
    if (!isOptional) {
      validators.push(Validators.required);
    }

    // Add Zod validator
    validators.push(this.createFormControlValidator(zodField));

    return new FormControl('', validators);
  }

  /**
   * Creates Zod validator function using safeParse for better performance
   */
  private createFormControlValidator(zodField: ZodSchema): ValidatorFn {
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
   * Validates channel form with Zod schema using safeParse for better performance and error handling
   */
  private validateChannelModelWithSchema<T>(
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
