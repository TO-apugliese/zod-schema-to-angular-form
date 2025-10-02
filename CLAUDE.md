# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a proof-of-concept Angular application demonstrating TypeScript-first schema validation using Zod with Angular reactive forms. The core concept bridges Zod schemas to Angular FormGroup validation, providing both compile-time type safety and runtime validation.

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
The application uses a centralized `ZodFormService` that automatically converts Zod schemas into Angular reactive forms:

- **ZodFormService** (`src/app/services/zod-form.service.ts`): Core service that creates FormGroups from Zod schemas, handles validation, and provides error management
- **Schema Definitions** (`src/app/schemas/`): Zod schema definitions that serve as both TypeScript types and runtime validators
- **Form Components** (`src/app/user-form/`): Components that consume the ZodFormService for type-safe form handling

### Key Service Methods
```typescript
// Create form with Zod schema
zodFormService.createForm<T>(formId: string, schema: ZodSchema, initialData?: Partial<T>): FormGroup

// Validate form data
zodFormService.validateForm<T>(formId: string): { success: boolean; data?: T; errors?: ValidationErrors }

// Error handling
zodFormService.getFieldErrors(formId: string, fieldPath: string): string[]
zodFormService.hasFieldError(formId: string, fieldPath: string): boolean
```

### Schema-First Development
1. Define Zod schemas in `src/app/schemas/` with validation rules
2. Use `z.infer<typeof Schema>` for TypeScript type generation
3. Create forms via ZodFormService which handles both Angular validators and Zod runtime validation
4. Complex validation logic uses Zod's `.refine()` method for cross-field validation

### Angular Configuration
- Uses standalone components (no NgModules)
- SCSS styling with component-scoped styles
- Angular 20+ with reactive forms
- Prettier configuration for code formatting (100 char width, single quotes)

## Testing Strategy
- Karma + Jasmine setup for unit tests
- Test files follow `.spec.ts` naming convention
- Focus on testing schema validation logic and service integration

## Documentation
- `ZOD_CHEATSHEET.md`: Comprehensive Zod validation patterns and examples
- `docs/`: Advanced Zod topics including schema composition, unions, and performance best practices