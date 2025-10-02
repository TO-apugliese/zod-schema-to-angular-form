# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Purpose

This is a **concept development and experimentation repository** used to develop and test new architectural patterns isolated from business application context. It serves as a testing ground for innovative approaches before integration into production applications.

## Project Overview

This proof-of-concept demonstrates a **Channel-based Form Management System** using TypeScript-first schema validation with Zod and Angular reactive forms. The architecture is designed for multi-channel applications where each channel represents a distinct business domain.

### Channel Concept
- **Login Channel**: Authentication and user login forms
- **Public Channel**: Publicly accessible forms (contact, registration, etc.)
- **Agent Channel**: Internal agent/representative forms and workflows

Each channel maintains its own schema-driven form model, enabling domain-specific validation rules and business logic while sharing the same underlying service infrastructure.

## Development Commands

```bash
# Development server (http://localhost:4200)
ng serve
npm start

# Build project
ng build

# Run tests
ng test

# Watch mode development build
ng build --watch --configuration development

# Generate new components
ng generate component component-name
```

## Project Architecture

### Core Service Pattern
The application uses a centralized `ChannelModelService` that manages multiple channel-specific forms, each automatically converted from Zod schemas into Angular reactive forms:

- **ChannelModelService** (`src/app/services/channel-model.service.ts`): Core service that manages multiple channels, creates channel-specific FormGroups from Zod schemas, handles validation, and provides error management
- **Schema Definitions** (`src/app/schemas/`): Zod schema definitions that serve as both TypeScript types and runtime validators for specific business domains
- **Form Components** (`src/app/user-form/`): Components that consume specific channels via ChannelModelService for type-safe form handling

### Key Service Methods
```typescript
// Pure transformation: Zod Schema → FormGroup
channelModelService.createChannelModel<T>(schema: ZodSchema, initialData?: Partial<T>): FormGroup

// All validation is handled by standard Angular API:
const isValid = formGroup.valid;                    // Form-level validation
const formData = formGroup.getRawValue();           // Get typed form data
const hasErrors = control.invalid && control.touched; // Field-level validation
const errors = control.errors;                      // Field-level errors

// Standard Angular form operations:
formGroup.reset();                                  // Reset form
formGroup.patchValue(data);                        // Update values
formGroup.markAllAsTouched();                      // Show all validation errors
```

### Available Channels
```typescript
enum Channel {
  LOGIN = 'login-channel',
  PUBLIC = 'public-channel',
  AGENT = 'agent-channel',
  USER_REGISTRATION = 'user-registration-channel',
  SUPPORT = 'support-channel'
}
```

### Library Migration Strategy
This service is designed for eventual migration to a standalone Angular library. Key benefits for library consumers:

- **Pure Functions**: `createChannelModel()` is a pure transformation function with no side effects
- **Standard Angular**: Uses only native Angular reactive forms API - no custom abstractions
- **Dependency Injection**: Clean provider-based setup for each channel
- **Type Safety**: Full TypeScript support with automatic type inference from schemas
- **Minimal API**: Single method does one thing well - transforms Zod schemas to FormGroups

### Schema-First Development Workflow
1. **Define Schema**: Create Zod schemas with business validation rules
2. **Generate Types**: Use `z.infer<typeof Schema>` and `TypedFormGroup<T>` for full type safety
3. **Register Providers**: Configure channel providers in app.config.ts with schemas
4. **Inject FormGroup**: Use DI to get pre-configured, validated FormGroups
5. **Standard Angular**: Use native Angular APIs (`.valid`, `.errors`, `.reset()`, etc.)
6. **Type-Safe Access**: Access controls with full IntelliSense via `form.controls.fieldName`

### Angular Configuration
- Uses standalone components (no NgModules)
- SCSS styling with component-scoped styles
- Angular 20+ with reactive forms
- Prettier configuration for code formatting (100 char width, single quotes)

## Testing Strategy
- Karma + Jasmine setup for unit tests
- Test files follow `.spec.ts` naming convention
- Focus on testing schema validation logic and service integration

## Type System
The project includes a sophisticated type system for creating fully type-safe Angular reactive forms:

```typescript
// From Zod schema to typed FormGroup
export type PublicForm = z.infer<typeof PublicFormSchema>;
export type UserFormGroup = TypedFormGroup<PublicForm>;

// Type-safe usage
userForm: UserFormGroup;
const firstName = this.userForm.controls.firstName;  // FormControl<string>
const address = this.userForm.controls.address;      // FormGroup<AddressControls>
```

Key type utilities:
- `FormControlsOf<T>`: Converts data interface to FormControl types
- `TypedFormGroup<T>`: Creates fully typed FormGroup interface
- `FormControlValue<T>`: Extracts value type from FormControl
- `FormGroupValue<T>`: Extracts raw value type from FormGroup

## Documentation
- `zod-docs/README.md`: Comprehensive Zod validation patterns and examples
- `zod-docs/`: Advanced Zod topics including schema composition, unions, and performance best practices
