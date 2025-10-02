import { Component, OnInit } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { UserFormSchema, UserForm as UserFormType } from '../schemas/user-form.schema';
import { ChannelFormService } from '../services/zod-form.service';

@Component({
  selector: 'app-user-form',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './user-form.html',
  styleUrl: './user-form.scss'
})
export class UserForm implements OnInit {
  private readonly CHANNEL_ID = 'user-registration-channel';

  userForm!: FormGroup;
  isSubmitting = false;

  constructor(private channelFormService: ChannelFormService) {}

  ngOnInit(): void {
    // Create channel form using the service - each channel represents a business domain
    this.userForm = this.channelFormService.createChannelModel(
      this.CHANNEL_ID,
      UserFormSchema
      // Optional initial data: { firstName: 'John', lastName: 'Doe' }
    );
  }


  onSubmit(): void {
    this.isSubmitting = true;

    try {
      const result = this.channelFormService.validateChannelModel<UserFormType>(this.CHANNEL_ID);

      if (result.success) {
        console.log('Channel validation successful!', result.data);
        alert('Form submitted successfully! Check console for data.');
      } else {
        console.log('Channel validation errors:', result.errors);
      }
    } finally {
      this.isSubmitting = false;
    }
  }

  onReset(): void {
    this.channelFormService.resetChannelModel(this.CHANNEL_ID);
  }

  // Convenience methods for template
  getFieldErrors(fieldPath: string): string[] {
    return this.channelFormService.getChannelModelFieldErrors(this.CHANNEL_ID, fieldPath);
  }

  hasFieldError(fieldPath: string): boolean {
    return this.channelFormService.hasChannelModelFieldError(this.CHANNEL_ID, fieldPath);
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
