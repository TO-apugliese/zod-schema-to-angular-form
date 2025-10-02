import {Component, inject, OnInit} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';
import {CommonModule} from '@angular/common';
import {UserForm as UserFormType, UserFormGroup} from '../../schemas/public-form.schema';
import {PUBLIC_MODEL_TOKEN} from '../../providers/channel-model.provider';

@Component({
  selector: 'app-public-form',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './public-form.html',
  styleUrl: './public-form.scss'
})
export class PublicForm {
  publicForm: UserFormGroup = inject(PUBLIC_MODEL_TOKEN);
  isSubmitting = false;


  onSubmit(): void {
    this.isSubmitting = true;

    try {
      // ✅ Standard Angular validation - much cleaner!
      if (this.publicForm.valid) {
        const formData: UserFormType = this.publicForm.getRawValue();
        console.log('Form validation successful!', formData);
        alert('Form submitted successfully! Check console for data.');
      } else {
        // Mark all fields as touched to show validation errors
        this.publicForm.markAllAsTouched();
        console.log('Form has validation errors');
      }
    } finally {
      this.isSubmitting = false;
    }
  }

  onReset(): void {
    // ✅ Standard Angular reset - no service needed
    this.publicForm.reset();
  }

  // Helper method to get error messages from a control
  getControlErrors(control: any): string[] {
    if (!control || !control.errors) return [];

    const errors: string[] = [];

    // Priority: Zod validation messages over Angular's generic ones
    if (control.errors['zodValidation']) {
      errors.push(control.errors['zodValidation'].message);
    } else {
      // Only show Angular errors if no Zod validation error exists
      Object.keys(control.errors).forEach(errorKey => {
        if (errorKey === 'required') {
          errors.push('This field is required');
        } else if (errorKey !== 'zodValidation') {
          const error = control.errors![errorKey];
          errors.push(typeof error === 'string' ? error : error.message || `Invalid ${errorKey}`);
        }
      });
    }

    return errors;
  }

}
