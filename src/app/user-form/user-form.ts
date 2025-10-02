import { Component, OnInit } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { UserFormSchema, UserForm as UserFormType } from '../schemas/user-form.schema';
import { ZodFormService } from '../services/zod-form.service';

@Component({
  selector: 'app-user-form',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './user-form.html',
  styleUrl: './user-form.scss'
})
export class UserForm implements OnInit {
  private readonly FORM_ID = 'user-registration-form';

  userForm!: FormGroup;
  isSubmitting = false;

  constructor(private zodFormService: ZodFormService) {}

  ngOnInit(): void {
    // Create form using the service - get FormGroup directly
    this.userForm = this.zodFormService.createForm(
      this.FORM_ID,
      UserFormSchema
      // Optional initial data: { firstName: 'John', lastName: 'Doe' }
    );
  }


  onSubmit(): void {
    this.isSubmitting = true;

    try {
      const result = this.zodFormService.validateForm<UserFormType>(this.FORM_ID);

      if (result.success) {
        console.log('Form is valid!', result.data);
        alert('Form submitted successfully! Check console for data.');
      } else {
        console.log('Form has errors:', result.errors);
      }
    } finally {
      this.isSubmitting = false;
    }
  }

  onReset(): void {
    this.zodFormService.resetForm(this.FORM_ID);
  }

  // Convenience methods for template
  getFieldErrors(fieldPath: string): string[] {
    return this.zodFormService.getFieldErrors(this.FORM_ID, fieldPath);
  }

  hasFieldError(fieldPath: string): boolean {
    return this.zodFormService.hasFieldError(this.FORM_ID, fieldPath);
  }

  // Debug helpers
  get currentFormValue(): any {
    return this.userForm?.value;
  }

  get formValidationState(): any {
    if (!this.userForm) return {};

    return {
      isValid: this.userForm.valid,
      isDirty: this.userForm.dirty,
      isTouched: this.userForm.touched,
      value: this.userForm.value,
      status: this.userForm.status,
      errors: this.userForm.errors || {}
    };
  }

  // Helper methods for template
  get isValid(): boolean {
    return this.userForm ? this.userForm.valid : false;
  }

  get isDirty(): boolean {
    return this.userForm ? this.userForm.dirty : false;
  }

  get isTouched(): boolean {
    return this.userForm ? this.userForm.touched : false;
  }
}
