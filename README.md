# Zod Channel-Based Form Management Concept

This is a **concept development and experimentation repository** for testing new architectural patterns isolated from production business applications. It demonstrates a Channel-based Form Management System using TypeScript-first schema validation with Zod and Angular reactive forms.

## 🎯 Repository Purpose

This repository serves as a testing ground for innovative approaches before integration into production applications. It allows for rapid prototyping and validation of concepts without the constraints of existing business logic.

## 🏗️ Architecture Concept

### Channel-Based Form System
The core innovation is a multi-channel form management approach where each channel represents a distinct business domain:

- **Login Channel**: Authentication and user login forms
- **Public Channel**: Publicly accessible forms (contact, registration, etc.)
- **Agent Channel**: Internal agent/representative forms and workflows

### Key Benefits
- **Domain Separation**: Each channel maintains its own schema-driven validation rules
- **Type Safety**: Zod schemas provide both compile-time types and runtime validation
- **Library Ready**: Designed for migration to a standalone Angular library
- **Scalable**: Easy to add new channels without affecting existing ones

### ChannelFormService
The `ChannelFormService` is the core innovation that manages multiple channel-specific forms:

```typescript
// Create a channel with schema-driven validation
const userForm = channelFormService.createChannel('user-registration-channel', UserFormSchema);

// Validate channel data with type safety
const result = channelFormService.validateChannel<UserForm>('user-registration-channel');

// Access channel-specific error handling
const errors = channelFormService.getChannelFieldErrors('user-registration-channel', 'email');
```

## 🚀 Quick Start

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.3.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
