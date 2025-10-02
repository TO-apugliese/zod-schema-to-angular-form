import {Injectable} from '@angular/core';
import {AbstractControl, FormControl, FormGroup, ValidatorFn, Validators} from '@angular/forms';
import {z, ZodNullable, ZodObject, ZodOptional, ZodSchema} from 'zod';

@Injectable({
  providedIn: 'root'
})
export class ChannelModelService {

  /**
   * Creates a FormGroup from Zod schema with automatic validation setup
   * This is a pure transformation function - no state management needed
   */
  createChannelModel<T extends z.ZodRawShape>(
    schema: ZodSchema,
    initialData?: Partial<any>
  ): FormGroup {
    // Extract the inner schema for FormGroup creation
    const baseSchema = schema instanceof z.ZodEffects ? schema._def.schema : schema;
    const formGroup = this.transformZodSchemaToFormGroup(baseSchema as ZodObject<T>);

    if (initialData) {
      formGroup.patchValue(initialData);
    }

    return formGroup;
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

    // For required fields: Add both Angular required and Zod validation
    if (!isOptional) {
      validators.push(Validators.required);
    }

    // Always add Zod validator for business logic validation
    validators.push(this.createFormControlValidator(zodField, isOptional));

    return new FormControl('', validators);
  }

  /**
   * Creates Zod validator function using safeParse for better performance
   */
  private createFormControlValidator(zodField: ZodSchema, isOptional: boolean = false): ValidatorFn {
    return (control: AbstractControl) => {
      const value = control.value;

      // For optional fields: skip Zod validation if empty
      if (isOptional && (value === null || value === undefined || value === '')) {
        return null;
      }

      // For required fields: always validate with Zod (including empty values)
      // This allows Zod's .min(1, 'custom message') to work properly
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


}
