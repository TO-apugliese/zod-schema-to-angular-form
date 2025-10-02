# 🚀 Performance & Best Practices

**Optimierungstipps und bewährte Patterns für Zod in Production**

## 📋 Inhaltsverzeichnis

- [Performance Optimierungen](#performance-optimierungen)
- [Schema Design Patterns](#schema-design-patterns)
- [Error Handling Strategies](#error-handling-strategies)
- [Caching & Memoization](#caching--memoization)
- [Bundle Size Optimization](#bundle-size-optimization)
- [Testing Strategies](#testing-strategies)
- [Production Considerations](#production-considerations)
- [Common Anti-Patterns](#common-anti-patterns)

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)

---

## Performance Optimierungen

### **Schema Creation & Reuse**
```typescript
// ❌ Schlecht: Schema in jeder Funktion neu erstellen
function validateUser(data: unknown) {
  const schema = z.object({
    name: z.string(),
    email: z.string().email()
  });
  return schema.safeParse(data);
}

// ✅ Gut: Schema einmal definieren, mehrfach verwenden
const userSchema = z.object({
  name: z.string(),
  email: z.string().email()
});

function validateUser(data: unknown) {
  return userSchema.safeParse(data);
}

// ✅ Besser: Schema-Factory für Varianten
const createUserSchema = (includeId = false) => {
  const baseSchema = z.object({
    name: z.string(),
    email: z.string().email()
  });

  return includeId
    ? baseSchema.extend({ id: z.string().uuid() })
    : baseSchema;
};

// Cache verschiedene Varianten
const userSchemaWithId = createUserSchema(true);
const userSchemaWithoutId = createUserSchema(false);
```

### **Validation Chain Optimization**
```typescript
// ❌ Ineffizient: Teure Operationen zuerst
const badPasswordSchema = z.string()
  .refine(async (pw) => await checkPasswordDatabase(pw)) // Teuer!
  .min(8) // Billig, aber kommt zu spät
  .regex(/[A-Z]/) // Billig, aber kommt zu spät
  .max(128); // Billig, aber kommt zu spät

// ✅ Effizient: Billige Checks zuerst, teure zuletzt
const goodPasswordSchema = z.string()
  .min(8, "Mindestens 8 Zeichen")           // Billig
  .max(128, "Maximal 128 Zeichen")          // Billig
  .regex(/[A-Z]/, "Mindestens ein Großbuchstabe") // Billig
  .regex(/[a-z]/, "Mindestens ein Kleinbuchstabe") // Billig
  .regex(/\d/, "Mindestens eine Zahl")      // Billig
  .refine(async (pw) => {                   // Teuer - als letztes
    return await checkPasswordDatabase(pw);
  }, "Passwort bereits verwendet");

// ✅ Noch besser: Separate Schemas für verschiedene Phasen
const basicPasswordSchema = z.string()
  .min(8)
  .max(128)
  .regex(/[A-Z]/)
  .regex(/[a-z]/)
  .regex(/\d/);

const advancedPasswordSchema = basicPasswordSchema
  .refine(async (pw) => await checkPasswordDatabase(pw));

// Verwendung: Erst basic, dann advanced
async function validatePassword(password: string) {
  // Phase 1: Schnelle Validierung
  const basicResult = basicPasswordSchema.safeParse(password);
  if (!basicResult.success) {
    return basicResult; // Sofort zurück bei Basic-Fehlern
  }

  // Phase 2: Teure Validierung nur wenn Basic erfolgreich
  return await advancedPasswordSchema.safeParseAsync(password);
}
```

### **Lazy Schema Loading**
```typescript
// Für sehr große oder rekursive Schemas
const lazyUserSchema = z.lazy(() => z.object({
  id: z.string(),
  name: z.string(),
  friends: z.array(lazyUserSchema).optional() // Rekursion
}));

// Conditional Schema Loading
const getValidationSchema = (userType: string) => {
  switch (userType) {
    case 'basic':
      return basicUserSchema; // Bereits geladen
    case 'premium':
      return import('./premium-user-schema').then(m => m.premiumUserSchema); // Lazy load
    case 'enterprise':
      return import('./enterprise-user-schema').then(m => m.enterpriseUserSchema);
    default:
      return basicUserSchema;
  }
};
```

### **Discriminated Union Performance**
```typescript
// ✅ Schnell: Discriminated Unions
const fastEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("click"), element: z.string() }),
  z.object({ type: z.literal("scroll"), position: z.number() })
]);

// ❌ Langsam: Regular Union
const slowEventSchema = z.union([
  z.object({ element: z.string() }), // Muss beide testen
  z.object({ position: z.number() })
]);

// ✅ Optimierte Discriminated Union Structure
const optimizedApiResponseSchema = z.discriminatedUnion("status", [
  // Häufigste Fälle zuerst
  z.object({
    status: z.literal("success"), // 80% der Fälle
    data: z.any()
  }),
  z.object({
    status: z.literal("error"),   // 15% der Fälle
    error: z.string()
  }),
  z.object({
    status: z.literal("loading")  // 5% der Fälle
  })
]);
```

---

## Schema Design Patterns

### **Composition über Inheritance**
```typescript
// ✅ Komponierbare Basis-Schemas
const timestampFields = z.object({
  createdAt: z.date(),
  updatedAt: z.date()
});

const identityFields = z.object({
  id: z.string().uuid(),
  version: z.number().default(1)
});

const auditFields = z.object({
  createdBy: z.string().uuid(),
  updatedBy: z.string().uuid()
});

// Flexibel kombinieren
const basicEntitySchema = identityFields.merge(timestampFields);
const auditableEntitySchema = basicEntitySchema.merge(auditFields);

// Domain-spezifische Erweiterung
const userSchema = basicEntitySchema.extend({
  name: z.string(),
  email: z.string().email()
});

const productSchema = auditableEntitySchema.extend({
  name: z.string(),
  price: z.number().positive()
});
```

### **Schema Registry Pattern**
```typescript
// Central Schema Registry
class SchemaRegistry {
  private static schemas = new Map<string, z.ZodSchema>();

  static register<T extends z.ZodSchema>(name: string, schema: T): void {
    this.schemas.set(name, schema);
  }

  static get<T extends z.ZodSchema>(name: string): T | undefined {
    return this.schemas.get(name) as T;
  }

  static validate<T>(schemaName: string, data: unknown): T {
    const schema = this.get(schemaName);
    if (!schema) {
      throw new Error(`Schema '${schemaName}' not found`);
    }
    return schema.parse(data);
  }
}

// Registration
SchemaRegistry.register('user', userSchema);
SchemaRegistry.register('product', productSchema);

// Usage
const validUser = SchemaRegistry.validate('user', userData);
```

### **Environment-Aware Schemas**
```typescript
// Different validation levels per environment
const createUserSchema = (environment: 'development' | 'production' = 'production') => {
  const baseSchema = z.object({
    name: z.string(),
    email: z.string().email()
  });

  if (environment === 'development') {
    // Relaxed validation for dev
    return baseSchema.extend({
      debugInfo: z.any().optional()
    }).passthrough(); // Allow extra fields
  }

  // Strict validation for production
  return baseSchema
    .strict() // No extra fields
    .refine(async (data) => {
      // Additional security checks in production
      return await checkEmailDomain(data.email);
    });
};

// Environment-based error handling
const getErrorHandler = (env: string) => {
  return env === 'development'
    ? (error: z.ZodError) => {
        console.log('Detailed validation error:', error);
        return { error: error.errors }; // Full details
      }
    : (error: z.ZodError) => {
        console.error('Validation failed'); // Minimal logging
        return { error: 'Invalid input' }; // Generic message
      };
};
```

---

## Error Handling Strategies

### **Structured Error Processing**
```typescript
// Error transformation for UI display
interface FieldError {
  field: string;
  message: string;
  code: string;
}

interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: FieldError[];
  summary?: string;
}

function processValidationResult<T>(
  result: z.SafeParseReturnType<unknown, T>
): ValidationResult<T> {
  if (result.success) {
    return {
      success: true,
      data: result.data
    };
  }

  const errors: FieldError[] = result.error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message,
    code: err.code
  }));

  // Group errors by field
  const errorsByField = errors.reduce((acc, error) => {
    if (!acc[error.field]) acc[error.field] = [];
    acc[error.field].push(error);
    return acc;
  }, {} as Record<string, FieldError[]>);

  // Generate summary
  const fieldCount = Object.keys(errorsByField).length;
  const errorCount = errors.length;
  const summary = `${errorCount} error${errorCount > 1 ? 's' : ''} in ${fieldCount} field${fieldCount > 1 ? 's' : ''}`;

  return {
    success: false,
    errors,
    summary
  };
}

// Usage
const result = processValidationResult(userSchema.safeParse(userData));
if (!result.success) {
  console.log(result.summary); // "3 errors in 2 fields"
  result.errors?.forEach(error => {
    showFieldError(error.field, error.message);
  });
}
```

### **Error Recovery Strategies**
```typescript
// Partial validation with error recovery
function validateWithRecovery<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  fallbackData?: Partial<T>
): { data: Partial<T>; errors: z.ZodError[] } {
  const result = schema.safeParse(data);

  if (result.success) {
    return { data: result.data, errors: [] };
  }

  // Attempt field-by-field validation
  const partialData: Partial<T> = { ...fallbackData };
  const errors: z.ZodError[] = [];

  if (schema instanceof z.ZodObject) {
    const shape = schema.shape;
    const inputData = data as Record<string, unknown>;

    for (const [key, fieldSchema] of Object.entries(shape)) {
      const fieldResult = (fieldSchema as z.ZodSchema).safeParse(inputData[key]);

      if (fieldResult.success) {
        (partialData as any)[key] = fieldResult.data;
      } else {
        errors.push(fieldResult.error);
        // Keep fallback value or undefined
      }
    }
  }

  return { data: partialData, errors };
}

// Usage
const { data, errors } = validateWithRecovery(
  userSchema,
  userData,
  { name: 'Unknown User' } // Fallback
);

// Process with partial data
if (data.name && data.email) {
  // Can still process with valid fields
  processUser(data as { name: string; email: string });
}
```

### **Custom Error Messages with Context**
```typescript
// Context-aware error messages
const createContextualErrorMessage = (
  error: z.ZodIssue,
  context: { fieldLabel?: string; formName?: string }
): string => {
  const fieldName = context.fieldLabel || error.path.join('.');
  const form = context.formName || 'Form';

  switch (error.code) {
    case z.ZodIssueCode.too_small:
      if (error.type === 'string') {
        return `${fieldName} muss mindestens ${error.minimum} Zeichen haben`;
      }
      if (error.type === 'number') {
        return `${fieldName} muss mindestens ${error.minimum} sein`;
      }
      break;

    case z.ZodIssueCode.too_big:
      if (error.type === 'string') {
        return `${fieldName} darf maximal ${error.maximum} Zeichen haben`;
      }
      break;

    case z.ZodIssueCode.invalid_string:
      if (error.validation === 'email') {
        return `Bitte geben Sie eine gültige E-Mail-Adresse ein`;
      }
      if (error.validation === 'url') {
        return `Bitte geben Sie eine gültige URL ein`;
      }
      break;

    case z.ZodIssueCode.custom:
      return error.message; // Use custom message as-is

    default:
      return `${fieldName}: ${error.message}`;
  }

  return error.message;
};

// Usage in form validation
const validateFormWithContext = (
  schema: z.ZodSchema,
  data: unknown,
  context: { formName: string; fieldLabels: Record<string, string> }
) => {
  const result = schema.safeParse(data);

  if (!result.success) {
    const contextualErrors = result.error.errors.map(error => ({
      ...error,
      message: createContextualErrorMessage(error, {
        fieldLabel: context.fieldLabels[error.path.join('.')],
        formName: context.formName
      })
    }));

    return {
      success: false,
      error: new z.ZodError(contextualErrors)
    };
  }

  return result;
};
```

---

## Caching & Memoization

### **Schema Result Caching**
```typescript
// Simple memoization for validation results
const createValidationCache = <T>() => {
  const cache = new Map<string, z.SafeParseReturnType<unknown, T>>();

  return {
    get: (key: string) => cache.get(key),
    set: (key: string, result: z.SafeParseReturnType<unknown, T>) => {
      // Limit cache size
      if (cache.size > 1000) {
        const firstKey = cache.keys().next().value;
        cache.delete(firstKey);
      }
      cache.set(key, result);
    },
    clear: () => cache.clear()
  };
};

// Cached validation function
const createCachedValidator = <T>(schema: z.ZodSchema<T>) => {
  const cache = createValidationCache<T>();

  return (data: unknown): z.SafeParseReturnType<unknown, T> => {
    const key = JSON.stringify(data); // Simple key strategy

    const cached = cache.get(key);
    if (cached) {
      return cached;
    }

    const result = schema.safeParse(data);
    cache.set(key, result);
    return result;
  };
};

// Usage
const cachedUserValidator = createCachedValidator(userSchema);

// Repeated validations are cached
const result1 = cachedUserValidator(userData); // Validation performed
const result2 = cachedUserValidator(userData); // Returned from cache
```

### **Smart Cache Invalidation**
```typescript
// Time-based cache with TTL
class TTLValidationCache<T> {
  private cache = new Map<string, { result: z.SafeParseReturnType<unknown, T>; timestamp: number }>();
  private ttl: number; // milliseconds

  constructor(ttl = 60000) { // 1 minute default
    this.ttl = ttl;
  }

  get(key: string): z.SafeParseReturnType<unknown, T> | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;

    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      return undefined;
    }

    return entry.result;
  }

  set(key: string, result: z.SafeParseReturnType<unknown, T>): void {
    this.cache.set(key, { result, timestamp: Date.now() });
  }

  clear(): void {
    this.cache.clear();
  }
}

// Hash-based caching for complex objects
const createSmartHash = (obj: unknown): string => {
  // Use a more sophisticated hashing for better performance
  return btoa(JSON.stringify(obj)).substring(0, 32);
};

const createHashedValidator = <T>(schema: z.ZodSchema<T>) => {
  const cache = new TTLValidationCache<T>(30000); // 30 second TTL

  return (data: unknown): z.SafeParseReturnType<unknown, T> => {
    const hash = createSmartHash(data);

    const cached = cache.get(hash);
    if (cached) {
      return cached;
    }

    const result = schema.safeParse(data);
    cache.set(hash, result);
    return result;
  };
};
```

---

## Bundle Size Optimization

### **Tree Shaking & Selective Imports**
```typescript
// ❌ Imports entire Zod library
import { z } from 'zod';

// ✅ Import only what you need (if supported)
import { ZodString, ZodNumber, ZodObject } from 'zod/lib/types';

// Dynamic imports for large schemas
const loadComplexSchema = async () => {
  const { complexValidationSchema } = await import('./complex-schemas');
  return complexValidationSchema;
};

// Conditional loading based on features
const getValidationSchema = async (feature: string) => {
  switch (feature) {
    case 'user-management':
      return (await import('./user-schemas')).userSchemas;
    case 'product-catalog':
      return (await import('./product-schemas')).productSchemas;
    default:
      return (await import('./basic-schemas')).basicSchemas;
  }
};
```

### **Schema Splitting Strategies**
```typescript
// Split schemas by feature/module
// basic-schemas.ts
export const basicUserSchema = z.object({
  id: z.string(),
  name: z.string()
});

// advanced-schemas.ts (lazy loaded)
export const advancedUserSchema = basicUserSchema.extend({
  // Complex validations that might not always be needed
  socialSecurityNumber: z.string().regex(/^\d{3}-\d{2}-\d{4}$/),
  creditScore: z.number().min(300).max(850)
});

// Progressive schema loading
class SchemaLoader {
  private loadedSchemas = new Set<string>();

  async ensureLoaded(schemaName: string) {
    if (this.loadedSchemas.has(schemaName)) {
      return;
    }

    switch (schemaName) {
      case 'advanced-user':
        await import('./advanced-schemas');
        break;
      case 'financial':
        await import('./financial-schemas');
        break;
    }

    this.loadedSchemas.add(schemaName);
  }
}
```

---

## Testing Strategies

### **Schema Testing Patterns**
```typescript
// Comprehensive schema testing
describe('UserSchema', () => {
  const validUser = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    name: 'John Doe',
    email: 'john@example.com'
  };

  // Positive test cases
  it('should accept valid user data', () => {
    const result = userSchema.safeParse(validUser);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(validUser);
    }
  });

  // Negative test cases
  describe('validation errors', () => {
    it('should reject invalid email', () => {
      const invalidUser = { ...validUser, email: 'not-an-email' };
      const result = userSchema.safeParse(invalidUser);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              path: ['email'],
              code: 'invalid_string'
            })
          ])
        );
      }
    });

    it('should reject missing required fields', () => {
      const { name, ...incompleteUser } = validUser;
      const result = userSchema.safeParse(incompleteUser);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              path: ['name'],
              code: 'invalid_type'
            })
          ])
        );
      }
    });
  });

  // Edge cases
  describe('edge cases', () => {
    it('should handle empty strings', () => {
      const userWithEmptyName = { ...validUser, name: '' };
      const result = userSchema.safeParse(userWithEmptyName);
      // Define expected behavior for empty strings
    });

    it('should handle null values', () => {
      const userWithNull = { ...validUser, name: null };
      const result = userSchema.safeParse(userWithNull);
      expect(result.success).toBe(false);
    });
  });

  // Performance tests
  it('should validate within acceptable time limits', () => {
    const start = performance.now();

    // Run validation many times
    for (let i = 0; i < 1000; i++) {
      userSchema.safeParse(validUser);
    }

    const duration = performance.now() - start;
    expect(duration).toBeLessThan(100); // Should complete in <100ms
  });
});

// Property-based testing
describe('UserSchema property tests', () => {
  it('should maintain consistency across multiple validations', () => {
    // Generate test data
    const testCases = Array.from({ length: 100 }, () => ({
      id: randomUUID(),
      name: randomString(10),
      email: `${randomString(5)}@${randomString(5)}.com`
    }));

    testCases.forEach(testCase => {
      const result1 = userSchema.safeParse(testCase);
      const result2 = userSchema.safeParse(testCase);

      // Results should be identical
      expect(result1.success).toBe(result2.success);
      if (result1.success && result2.success) {
        expect(result1.data).toEqual(result2.data);
      }
    });
  });
});
```

### **Integration Testing with Zod**
```typescript
// Testing API endpoints with Zod validation
describe('API Integration Tests', () => {
  it('should validate request and response schemas', async () => {
    // Request validation
    const requestData = { name: 'John', email: 'john@example.com' };
    const requestResult = createUserRequestSchema.safeParse(requestData);
    expect(requestResult.success).toBe(true);

    // API call
    const response = await fetch('/api/users', {
      method: 'POST',
      body: JSON.stringify(requestData)
    });
    const responseData = await response.json();

    // Response validation
    const responseResult = createUserResponseSchema.safeParse(responseData);
    expect(responseResult.success).toBe(true);

    if (responseResult.success) {
      expect(responseResult.data.user.name).toBe(requestData.name);
      expect(responseResult.data.user.email).toBe(requestData.email);
    }
  });
});

// Mock data generation for testing
const createMockUser = (): z.infer<typeof userSchema> => {
  return userSchema.parse({
    id: randomUUID(),
    name: 'Test User',
    email: 'test@example.com'
  });
};
```

---

## Production Considerations

### **Error Monitoring & Logging**
```typescript
// Production error handling with monitoring
interface ValidationMetrics {
  schemaName: string;
  fieldErrors: Record<string, number>;
  totalValidations: number;
  failureRate: number;
  averageValidationTime: number;
}

class ValidationMonitor {
  private metrics = new Map<string, ValidationMetrics>();

  recordValidation(
    schemaName: string,
    success: boolean,
    duration: number,
    errors?: z.ZodError
  ) {
    let metric = this.metrics.get(schemaName) || {
      schemaName,
      fieldErrors: {},
      totalValidations: 0,
      failureRate: 0,
      averageValidationTime: 0
    };

    metric.totalValidations++;
    metric.averageValidationTime =
      (metric.averageValidationTime * (metric.totalValidations - 1) + duration) /
      metric.totalValidations;

    if (!success && errors) {
      errors.errors.forEach(error => {
        const field = error.path.join('.');
        metric.fieldErrors[field] = (metric.fieldErrors[field] || 0) + 1;
      });
    }

    metric.failureRate =
      (metric.totalValidations - (success ? 1 : 0)) / metric.totalValidations;

    this.metrics.set(schemaName, metric);
  }

  getMetrics(): ValidationMetrics[] {
    return Array.from(this.metrics.values());
  }

  reportAnomalies() {
    for (const metric of this.metrics.values()) {
      if (metric.failureRate > 0.1) { // >10% failure rate
        console.warn(`High failure rate for ${metric.schemaName}: ${metric.failureRate * 100}%`);
      }

      if (metric.averageValidationTime > 10) { // >10ms average
        console.warn(`Slow validation for ${metric.schemaName}: ${metric.averageValidationTime}ms`);
      }
    }
  }
}

// Production validation wrapper
const monitor = new ValidationMonitor();

const createMonitoredValidator = <T>(
  schema: z.ZodSchema<T>,
  schemaName: string
) => {
  return (data: unknown): z.SafeParseReturnType<unknown, T> => {
    const start = performance.now();
    const result = schema.safeParse(data);
    const duration = performance.now() - start;

    monitor.recordValidation(
      schemaName,
      result.success,
      duration,
      result.success ? undefined : result.error
    );

    return result;
  };
};
```

### **Security Considerations**
```typescript
// Input sanitization before validation
const sanitizeInput = (data: unknown): unknown => {
  if (typeof data === 'string') {
    // Remove potentially dangerous characters
    return data.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  }

  if (Array.isArray(data)) {
    return data.map(sanitizeInput);
  }

  if (data && typeof data === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      // Sanitize keys and values
      const cleanKey = key.replace(/[^a-zA-Z0-9_]/g, '');
      sanitized[cleanKey] = sanitizeInput(value);
    }
    return sanitized;
  }

  return data;
};

// Security-aware validation
const secureValidation = <T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  options: {
    maxSize?: number;
    sanitize?: boolean;
  } = {}
): z.SafeParseReturnType<unknown, T> => {
  // Size check
  const dataStr = JSON.stringify(data);
  if (options.maxSize && dataStr.length > options.maxSize) {
    return {
      success: false,
      error: new z.ZodError([{
        code: z.ZodIssueCode.too_big,
        type: 'string',
        maximum: options.maxSize,
        message: 'Input data too large',
        path: []
      }])
    };
  }

  // Sanitization
  const processedData = options.sanitize ? sanitizeInput(data) : data;

  return schema.safeParse(processedData);
};
```

---

## Common Anti-Patterns

### **Vermeiden Sie diese Patterns**

```typescript
// ❌ Anti-Pattern 1: Schema in Loops erstellen
for (const item of items) {
  const schema = z.object({ name: z.string() }); // Ineffizient!
  schema.parse(item);
}

// ✅ Schema außerhalb der Loop
const itemSchema = z.object({ name: z.string() });
for (const item of items) {
  itemSchema.parse(item);
}

// ❌ Anti-Pattern 2: Unnötige .refine() für einfache Checks
const badSchema = z.string().refine(s => s.length > 5); // Verwende .min()!

// ✅ Built-in Validierungen verwenden
const goodSchema = z.string().min(6);

// ❌ Anti-Pattern 3: Synchrone API Calls in .refine()
const badAsyncSchema = z.string().refine(async (email) => {
  const response = await fetch(`/check-email/${email}`);
  return response.ok;
});

// ✅ Separate async validation
const basicEmailSchema = z.string().email();
const asyncEmailSchema = basicEmailSchema.refine(async (email) => {
  // Async check only after basic validation passes
});

// ❌ Anti-Pattern 4: Zu komplexe Schemas
const tooComplexSchema = z.object({
  // 50+ fields with complex nested validations
}).refine(/* complex business logic */);

// ✅ Schema aufteilen
const baseSchema = z.object({ /* basic fields */ });
const extendedSchema = baseSchema.extend({ /* additional fields */ });
const finalSchema = extendedSchema.refine(/* focused business logic */);

// ❌ Anti-Pattern 5: .transform() für Validation verwenden
const misusedTransform = z.string().transform((val, ctx) => {
  if (val.length < 5) {
    ctx.addIssue({ /* error */ });
    return z.NEVER;
  }
  return val;
});

// ✅ .refine() für Validation
const correctValidation = z.string()
  .min(5, "Too short")
  .transform(val => val.toLowerCase()); // Transform only for transformation
```

### **Performance Anti-Patterns**
```typescript
// ❌ Anti-Pattern: Blocking async validations
const blockingSchema = z.object({
  field1: z.string().refine(async () => await slowCheck1()),
  field2: z.string().refine(async () => await slowCheck2()),
  field3: z.string().refine(async () => await slowCheck3())
});

// ✅ Batch async operations
const optimizedAsyncSchema = z.object({
  field1: z.string(),
  field2: z.string(),
  field3: z.string()
}).refine(async (data) => {
  // Parallel async checks
  const [check1, check2, check3] = await Promise.all([
    slowCheck1(data.field1),
    slowCheck2(data.field2),
    slowCheck3(data.field3)
  ]);

  return check1 && check2 && check3;
});

// ❌ Anti-Pattern: Memory leaks in caching
const leakyCache = new Map(); // Never cleared!

// ✅ Proper cache management
const managedCache = new Map();
setInterval(() => {
  if (managedCache.size > 1000) {
    managedCache.clear();
  }
}, 60000); // Clean every minute
```

---

## Zusammenfassung

**🎯 Key Performance Guidelines:**

1. **Schema Reuse**: Erstelle Schemas einmal, verwende sie oft
2. **Validation Order**: Billige Validierungen zuerst, teure zuletzt
3. **Discriminated Unions**: Für bessere Performance bei Unions
4. **Caching**: Cache Validierungsergebnisse für wiederholte Daten
5. **Bundle Splitting**: Lade komplexe Schemas lazy
6. **Error Handling**: Strukturierte Error-Verarbeitung für bessere UX
7. **Monitoring**: Überwache Validation-Performance in Production
8. **Security**: Sanitize Inputs und limitiere Datengröße

**🚫 Wichtige Anti-Patterns vermeiden:**

- Schema-Erstellung in Loops
- Sync API-Calls in .refine()
- .transform() für Validation missbrauchen
- Überkomplexe Schemas ohne Aufteilung
- Memory Leaks durch unbegrenzte Caches

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)