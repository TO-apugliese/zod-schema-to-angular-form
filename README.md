# 🚀 Schema-First Angular Forms with Zod

**Transform your Angular form development with TypeScript-first schema validation**

This project demonstrates an innovative approach to Angular reactive forms using [Zod](https://zod.dev) - a TypeScript-first schema validation library. Instead of writing separate interfaces, validation rules, and form structures, you define everything once in a Zod schema and automatically generate type-safe Angular FormGroups.

## 🤔 What is Zod and Why Should Angular Developers Care?

**Zod** is a TypeScript-first schema validation library that lets you:

- **Define data structures once** - No more separate interfaces and validation logic
- **Get automatic TypeScript types** - Your schema IS your TypeScript interface
- **Validate at runtime** - Catch data errors before they break your app
- **Custom error messages** - User-friendly validation messages out of the box

### Traditional Angular Approach vs. Zod Approach

**❌ Traditional Way** (Lots of repetition):
```typescript
// 1. Define TypeScript interface
interface User {
  firstName: string;
  lastName?: string;
  email: string;
}

// 2. Create FormGroup manually
const userForm = new FormGroup({
  firstName: new FormControl('', [Validators.required, Validators.minLength(2)]),
  lastName: new FormControl(''),
  email: new FormControl('', [Validators.required, Validators.email])
});

// 3. Write custom validation logic
// 4. Handle error messages manually
// 5. Keep interface and FormGroup in sync manually
```

**✅ Zod Way** (Single source of truth):
```typescript
// 1. Define schema once - this IS your interface AND validation
const UserSchema = z.object({
  firstName: z.string().min(1, 'First name required').min(2, 'At least 2 characters'),
  lastName: z.string().optional(),
  email: z.string().email('Valid email required')
});

// 2. Generate TypeScript type automatically
type User = z.infer<typeof UserSchema>;  // ← Automatic interface!

// 3. Generate FormGroup automatically
const userForm = channelModelService.createChannelModel(UserSchema);  // ← Automatic FormGroup!

// ✨ Everything else is automatic: validation, error messages, type safety
```

## 🏗️ How It Works: From Schema to UI

This project introduces the **ChannelModelService** - a bridge that automatically converts Zod schemas into fully configured Angular FormGroups:

```
Zod Schema → ChannelModelService → Angular FormGroup → UI Components
     ↓               ↓                    ↓              ↓
  Validation    Transformation      Type Safety    Direct Binding
```

### ChannelModelService
The `ChannelModelService` is the core innovation that manages multiple channel-specific forms with type-safe channel definitions:

```typescript
// 1. Register schemas in app.config.ts
import { channelModelProvider } from './providers/channel-model.provider';
import { PublicFormSchema } from './schemas/user-form.schema';

export const appConfig: ApplicationConfig = {
  providers: [
    ...channelModelProvider({ publicSchema: PublicFormSchema })
  ]
};

// 2. Inject pre-configured FormGroup
export class UserFormComponent {
  userForm: UserFormGroup = inject(PUBLIC_MODEL_TOKEN);

  onSubmit() {
    if (this.userForm.valid) {                    // ✅ Standard Angular validation
      const data: PublicForm = this.userForm.getRawValue(); // ✅ Fully typed data
      // Submit logic
    }
  }
}

// 3. Type-safe form access
const emailControl = this.userForm.controls.email;     // FormControl<string>
const addressGroup = this.userForm.controls.address;   // FormGroup<AddressControls>
```

### Type-Safe Channel Definition
```typescript
enum Channel {
  LOGIN = 'login-channel',
  PUBLIC = 'public-channel',
  AGENT = 'agent-channel',
}
```

**Benefits:**
- 🚫 **No Magic Strings**: Compile-time safety for channel names
- 🎯 **IDE Autocomplete**: Full IntelliSense support for forms and channels
- 🔧 **Refactoring Safe**: Easy renaming across the entire codebase
- 📝 **Self-Documenting**: Clear definition of available business domains
- ⚡ **Pure Functions**: No side effects, clean dependency injection
- 🔄 **Standard Angular**: Uses only native Angular reactive forms API
- 🏗️ **Type-Safe Forms**: Complete TypeScript integration from schema to FormGroup
- 🎯 **Single Responsibility**: Service does one thing well - schema transformation

## 🚀 Get Started: Step-by-Step Implementation

### Prerequisites
- **New to Zod?** Read our [comprehensive Zod guide](./zod-docs/README.md) to understand schema validation concepts
- Angular 15+ with Reactive Forms
- TypeScript knowledge

### Step 1: Define Your Zod Schema
Create a schema that defines both validation rules AND TypeScript types:

```typescript
// src/app/schemas/public-form.schema.ts
import { z } from 'zod';

export const PublicFormSchema = z.object({
  firstName: z.string()
    .min(1, 'First name is required')
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must not exceed 50 characters')
    .regex(/^[a-zA-ZÄÖÜäöüß\s-]+$/, 'First name can only contain letters, spaces, and hyphens'),

  lastName: z.string()
    .max(50, 'Last name must not exceed 50 characters')
    .regex(/^[a-zA-ZÄÖÜäöüß\s-]*$/, 'Last name can only contain letters, spaces, and hyphens')
    .optional(), // Explicitly optional field

  birthDate: z.string()
    .min(1, 'Birth date is required')
    .refine(
      (date) => !isNaN(new Date(date).getTime()),
      { message: 'Please enter a valid date' }
    )
    .refine(
      (date) => {
        const parsedDate = new Date(date);
        const today = new Date();
        const hundredYearsAgo = new Date(today.getFullYear() - 100, today.getMonth(), today.getDate());
        return parsedDate >= hundredYearsAgo && parsedDate <= today;
      },
      { message: 'Birth date must be between 100 years ago and today' }
    ),

  address: z.object({
    street: z.string()
      .min(1, 'Street address is required')
      .min(5, 'Street address must be at least 5 characters')
      .max(100, 'Street address must not exceed 100 characters'),

    city: z.string()
      .min(1, 'City is required')
      .min(2, 'City must be at least 2 characters')
      .max(50, 'City must not exceed 50 characters')
      .regex(/^[a-zA-ZÄÖÜäöüß\s-]+$/, 'City can only contain letters, spaces, and hyphens'),

    postalCode: z.string()
      .min(1, 'Postal code is required')
      .regex(/^\d{5}$/, 'Postal code must be exactly 5 digits'),

    country: z.string()
      .min(1, 'Country is required')
      .min(2, 'Country must be at least 2 characters')
      .max(50, 'Country must not exceed 50 characters')
      .regex(/^[a-zA-ZÄÖÜäöüß\s-]+$/, 'Country can only contain letters, spaces, and hyphens')
  })
}).refine((data) => {
  // Cross-field validation: If firstName is empty, lastName must be provided
  if (data.firstName && data.firstName.trim().length > 0) {
    return true; // firstName exists, lastName is optional
  }
  return data.lastName && data.lastName.trim().length >= 2;
}, {
  message: "Last name is required when first name is empty",
  path: ["lastName"] // Error appears on lastName field
});

// 📝 TypeScript type automatically generated from schema
export type UserForm = z.infer<typeof PublicFormSchema>;
```

### Step 2: Register Schema with Channel Provider
Add your schema to the application config using our channel-based system:

```typescript
// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { channelModelProvider } from './providers/channel-model.provider';
import { PublicFormSchema } from './schemas/public-form.schema';

export const appConfig: ApplicationConfig = {
  providers: [
    // Other Angular providers...
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),

    // 🎯 Register schemas for specific business domains (channels)
    ...channelModelProvider({
      publicSchema: PublicFormSchema
      // Add more channels as needed:
      // loginSchema: LoginFormSchema,
      // agentSchema: AgentFormSchema
    })
  ]
};
```

### Step 3: Inject Type-Safe FormGroup in Component
Use dependency injection to get your pre-configured, type-safe FormGroup:

```typescript
// src/app/user-form/public-form.ts
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { UserForm as UserFormType, UserFormGroup } from '../schemas/public-form.schema';
import { PUBLIC_MODEL_TOKEN } from '../providers/channel-model.provider';

@Component({
  selector: 'app-public-form',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './public-form.html',
  styleUrl: './public-form.scss'
})
export class PublicForm {
  // 🔥 Fully typed FormGroup injected automatically
  publicForm: UserFormGroup = inject(PUBLIC_MODEL_TOKEN);
  isSubmitting = false;

  onSubmit(): void {
    this.isSubmitting = true;

    try {
      // ✅ Standard Angular validation - clean and simple!
      if (this.publicForm.valid) {
        // ✅ Type-safe data extraction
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
    // ✅ Standard Angular reset - no custom service needed
    this.publicForm.reset();
  }

  // Helper method to get error messages from any control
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
```

### Step 4: Connect to Angular Template
Use modern Angular syntax with direct FormControl binding:

```html
<!-- src/app/user-form/public-form.html -->
<div class="user-form-container">
  <h2>Public Form</h2>
  <p class="subtitle">Powered by Zod + Angular Reactive Forms Integration</p>

  <div class="user-form">
    <!-- Personal Information Section -->
    <div class="form-section">
      <h3>Personal Information</h3>

      <div class="form-row">
        <div class="form-field">
          <label for="firstName">First Name *</label>
          <input
            id="firstName"
            type="text"
            [formControl]="publicForm.controls.firstName"
            [class.error]="publicForm.controls.firstName.invalid && publicForm.controls.firstName.touched"
            placeholder="Enter your first name" />

          @if (publicForm.controls.firstName.invalid && publicForm.controls.firstName.touched) {
            <div class="error-messages">
              @for (error of getControlErrors(publicForm.controls.firstName); track error) {
                <div class="error-message">{{ error }}</div>
              }
            </div>
          }
        </div>

        <div class="form-field">
          <label for="lastName">Last Name</label>
          <input
            id="lastName"
            type="text"
            [formControl]="publicForm.controls.lastName"
            [class.error]="publicForm.controls.lastName.invalid && publicForm.controls.lastName.touched"
            placeholder="Enter your last name" />

          @if (publicForm.controls.lastName.invalid && publicForm.controls.lastName.touched) {
            <div class="error-messages">
              @for (error of getControlErrors(publicForm.controls.lastName); track error) {
                <div class="error-message">{{ error }}</div>
              }
            </div>
          }
        </div>
      </div>

      <div class="form-field">
        <label for="birthDate">Birth Date *</label>
        <input
          id="birthDate"
          type="date"
          [formControl]="publicForm.controls.birthDate"
          [class.error]="publicForm.controls.birthDate.invalid && publicForm.controls.birthDate.touched" />

        @if (publicForm.controls.birthDate.invalid && publicForm.controls.birthDate.touched) {
          <div class="error-messages">
            @for (error of getControlErrors(publicForm.controls.birthDate); track error) {
              <div class="error-message">{{ error }}</div>
            }
          </div>
        }
      </div>
    </div>

    <!-- Nested Address FormGroup -->
    <div class="form-section">
      <h3>Address Information</h3>

      <div class="form-field">
        <label for="street">Street Address *</label>
        <input
          id="street"
          type="text"
          [formControl]="publicForm.controls.address.controls.street"
          [class.error]="publicForm.controls.address.controls.street.invalid && publicForm.controls.address.controls.street.touched"
          placeholder="Enter your street address" />

        @if (publicForm.controls.address.controls.street.invalid && publicForm.controls.address.controls.street.touched) {
          <div class="error-messages">
            @for (error of getControlErrors(publicForm.controls.address.controls.street); track error) {
              <div class="error-message">{{ error }}</div>
            }
          </div>
        }
      </div>

      <div class="form-row">
        <div class="form-field">
          <label for="city">City *</label>
          <input
            id="city"
            type="text"
            [formControl]="publicForm.controls.address.controls.city"
            [class.error]="publicForm.controls.address.controls.city.invalid && publicForm.controls.address.controls.city.touched"
            placeholder="Enter city" />

          @if (publicForm.controls.address.controls.city.invalid && publicForm.controls.address.controls.city.touched) {
            <div class="error-messages">
              @for (error of getControlErrors(publicForm.controls.address.controls.city); track error) {
                <div class="error-message">{{ error }}</div>
              }
            </div>
          }
        </div>

        <div class="form-field">
          <label for="postalCode">Postal Code *</label>
          <input
            id="postalCode"
            type="text"
            [formControl]="publicForm.controls.address.controls.postalCode"
            [class.error]="publicForm.controls.address.controls.postalCode.invalid && publicForm.controls.address.controls.postalCode.touched"
            placeholder="12345" />

          @if (publicForm.controls.address.controls.postalCode.invalid && publicForm.controls.address.controls.postalCode.touched) {
            <div class="error-messages">
              @for (error of getControlErrors(publicForm.controls.address.controls.postalCode); track error) {
                <div class="error-message">{{ error }}</div>
              }
            </div>
          }
        </div>
      </div>
    </div>

    <!-- Form Actions -->
    <div class="form-actions">
      <button
        type="button"
        (click)="onSubmit()"
        [disabled]="!publicForm.valid || isSubmitting"
        class="submit-button">
        {{ isSubmitting ? 'Submitting...' : 'Submit Form' }}
      </button>

      <button
        type="button"
        (click)="onReset()"
        class="reset-button">
        Reset Form
      </button>
    </div>
  </div>
</div>
```

### Step 5: Available Channels & Type Safety

The system uses a channel-based architecture for organizing forms by business domain:

```typescript
// src/app/enums/channels.ts
export enum Channel {
  LOGIN = 'login-channel',
  PUBLIC = 'public-channel',
  AGENT = 'agent-channel',
  USER_REGISTRATION = 'user-registration-channel',
  SUPPORT = 'support-channel'
}

// src/app/providers/channel-model.provider.ts
// Type-safe injection tokens automatically generated based on channel configuration:
export const PUBLIC_MODEL_TOKEN = new InjectionToken<UserFormGroup>('PUBLIC_MODEL_TOKEN');
// Additional tokens available when registered:
// - LOGIN_MODEL_TOKEN
// - AGENT_MODEL_TOKEN
// - USER_REGISTRATION_MODEL_TOKEN
// - SUPPORT_MODEL_TOKEN

// Usage in any component:
import { PUBLIC_MODEL_TOKEN } from '../providers/channel-model.provider';

export class SomeComponent {
  form = inject(PUBLIC_MODEL_TOKEN); // Fully typed FormGroup!
}
```

### 🎯 What You Get

✅ **Single Source of Truth**: Schema defines validation AND TypeScript types
✅ **Type Safety**: Full IntelliSense from schema to FormGroup to template
✅ **Zero Boilerplate**: No manual FormControl/FormGroup creation
✅ **Automatic Validation**: Zod rules become Angular validators
✅ **Channel Architecture**: Organized by business domains, perfect for libraries
✅ **Standard Angular**: Uses native Reactive Forms API under the hood

## 📚 Learn More About Zod

This project leverages [Zod](https://zod.dev) for schema validation. Check out our [comprehensive Zod documentation](./zod-docs/README.md) to learn:

- Complete validation patterns and best practices
- Advanced schema composition techniques
- Performance optimization tips
- Integration patterns for Angular forms

## 🛠 Development

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.3.

**Development server:**
```bash
ng serve
```

**Building:**
```bash
ng build
```

**Running tests:**
```bash
ng test
```
