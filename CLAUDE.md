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
The application uses a centralized `ChannelFormService` that manages multiple channel-specific forms, each automatically converted from Zod schemas into Angular reactive forms:

- **ChannelFormService** (`src/app/services/zod-form.service.ts`): Core service that manages multiple channels, creates channel-specific FormGroups from Zod schemas, handles validation, and provides error management
- **Schema Definitions** (`src/app/schemas/`): Zod schema definitions that serve as both TypeScript types and runtime validators for specific business domains
- **Form Components** (`src/app/user-form/`): Components that consume specific channels via ChannelFormService for type-safe form handling

### Key Service Methods
```typescript
// Create channel with Zod schema
channelFormService.createChannel<T>(channelId: string, schema: ZodSchema, initialData?: Partial<T>): FormGroup

// Validate channel data
channelFormService.validateChannel<T>(channelId: string): { success: boolean; data?: T; errors?: ValidationErrors }

// Channel-specific error handling
channelFormService.getChannelFieldErrors(channelId: string, fieldPath: string): string[]
channelFormService.hasChannelFieldError(channelId: string, fieldPath: string): boolean
channelFormService.resetChannel(channelId: string, newData?: any): void
```

### Library Migration Strategy
This service is designed for eventual migration to a standalone Angular library that can be consumed across multiple applications. Each consuming application can register its own channels with domain-specific schemas while leveraging the shared form management infrastructure.

### Schema-First Development Workflow
1. Define domain-specific Zod schemas in `src/app/schemas/` with business validation rules
2. Use `z.infer<typeof Schema>` for automatic TypeScript type generation
3. Create channels via ChannelFormService which handles both Angular validators and Zod runtime validation
4. Each channel represents a distinct business domain model with its own validation rules
5. Complex validation logic uses Zod's `.refine()` method for cross-field validation
6. Channels can be independently managed and validated without affecting other domains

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