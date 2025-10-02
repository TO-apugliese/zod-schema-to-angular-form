# 🔄 Schema Composition

**Schema-Komposition für wiederverwendbare und modulare Validation**

## 📋 Inhaltsverzeichnis

- [Schema Erweitern (.extend)](#schema-erweitern-extend)
- [Schema Zusammenführen (.merge)](#schema-zusammenführen-merge)
- [Felder auswählen (.pick)](#felder-auswählen-pick)
- [Felder ausschließen (.omit)](#felder-ausschließen-omit)
- [Optionale Felder (.partial/.required)](#optionale-felder-partialrequired)
- [Nested Schemas (.deepPartial)](#nested-schemas-deeppartial)
- [Praktische Patterns](#praktische-patterns)
- [Versionierte APIs](#versionierte-apis)

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)

---

**Schema-Komposition** ermöglicht es, **bestehende Schemas zu kombinieren, erweitern und modifizieren** ohne Duplikation. Das ist essentiell für **DRY (Don't Repeat Yourself)** Code und **Schema-Wiederverwendung**.

---

## Schema Erweitern (.extend)

**`.extend()`** fügt neue Felder zu einem bestehenden Schema hinzu:

```typescript
// Basis-Schema
const baseUserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(2),
  email: z.string().email()
});

// Schema erweitern (neue Felder hinzufügen)
const adminUserSchema = baseUserSchema.extend({
  permissions: z.array(z.string()).min(1),
  isAdmin: z.literal(true),
  department: z.string(),
  lastLogin: z.date().optional()
});
// Typ: { id, name, email, permissions, isAdmin, department, lastLogin? }

// Felder überschreiben
const restrictedUserSchema = baseUserSchema.extend({
  email: z.string().email().endsWith("@company.com") // Überschreibt email-Validierung
});

// Mehrfach erweitern (Vererbungs-Kette)
const superAdminSchema = adminUserSchema.extend({
  canDeleteUsers: z.boolean(),
  globalPermissions: z.array(z.string())
});
```

### **Praktische Extend Patterns**
```typescript
// Base Entity Pattern
const baseEntitySchema = z.object({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
  version: z.number().default(1)
});

// Domain-spezifische Extensions
const productSchema = baseEntitySchema.extend({
  name: z.string().min(2),
  price: z.number().positive(),
  category: z.string(),
  description: z.string().optional()
});

const userSchema = baseEntitySchema.extend({
  email: z.string().email(),
  username: z.string().min(3),
  isActive: z.boolean().default(true)
});

const orderSchema = baseEntitySchema.extend({
  userId: z.string().uuid(),
  productIds: z.array(z.string().uuid()),
  total: z.number().positive(),
  status: z.enum(["pending", "completed", "cancelled"])
});
```

---

## Schema Zusammenführen (.merge)

**`.merge()`** kombiniert zwei unabhängige Schemas:

```typescript
const personalInfoSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  birthDate: z.date()
});

const contactInfoSchema = z.object({
  email: z.string().email(),
  phone: z.string().optional(),
  address: z.string()
});

// Zwei Schemas mergen
const fullUserSchema = personalInfoSchema.merge(contactInfoSchema);
// Typ: { firstName, lastName, birthDate, email, phone?, address }

// Konflikte bei merge (letztes Schema gewinnt)
const conflictSchema1 = z.object({ name: z.string().min(2) });
const conflictSchema2 = z.object({ name: z.string().max(10) }); // Überschreibt min(2)
const mergedSchema = conflictSchema1.merge(conflictSchema2); // name: max(10), kein min(2)
```

### **Komplexe Merge Scenarios**
```typescript
// Multi-Step Form Merge
const step1Schema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

const step2Schema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  birthDate: z.string().refine(date => !isNaN(Date.parse(date)))
});

const step3Schema = z.object({
  address: z.object({
    street: z.string(),
    city: z.string(),
    postalCode: z.string().regex(/^\d{5}$/)
  }),
  newsletter: z.boolean().default(false)
});

// Final Registration Schema
const registrationSchema = step1Schema
  .merge(step2Schema)
  .merge(step3Schema)
  .refine(data => data.password.length >= 8, {
    message: "Password requirements not met",
    path: ["password"]
  });
```

---

## Felder auswählen (.pick)

**`.pick()`** erstellt ein neues Schema mit nur ausgewählten Feldern:

```typescript
const fullUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  password: z.string(),
  role: z.enum(['user', 'admin']),
  createdAt: z.date()
});

// Nur bestimmte Felder für öffentliche API
const publicUserSchema = fullUserSchema.pick({
  id: true,
  name: true,
  email: true
  // password, role, createdAt werden weggelassen
});

// Für Login-Request
const loginSchema = fullUserSchema.pick({
  email: true,
  password: true
});

// Multiple Picks für verschiedene Use-Cases
const userSummarySchema = fullUserSchema.pick({
  name: true,
  role: true
});
```

### **API Response Patterns mit Pick**
```typescript
// Vollständiges User Model
const userModelSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  hashedPassword: z.string(),
  profile: z.object({
    firstName: z.string(),
    lastName: z.string(),
    avatar: z.string().url().optional(),
    bio: z.string().optional()
  }),
  settings: z.object({
    newsletter: z.boolean(),
    theme: z.enum(['light', 'dark']),
    language: z.string()
  }),
  metadata: z.object({
    createdAt: z.date(),
    lastLogin: z.date().optional(),
    loginCount: z.number()
  })
});

// Verschiedene API Responses
const userListItemSchema = userModelSchema.pick({
  id: true,
  profile: true
}); // Nur ID + Profile für Listen

const userDetailSchema = userModelSchema.pick({
  id: true,
  email: true,
  profile: true,
  settings: true
}); // Detail View ohne sensitive Daten

const userStatsSchema = userModelSchema.pick({
  id: true,
  metadata: true
}); // Admin Statistics
```

---

## Felder ausschließen (.omit)

**`.omit()`** erstellt ein Schema ohne bestimmte Felder:

```typescript
// Alle Felder außer sensitive Daten
const userWithoutSecretsSchema = fullUserSchema.omit({
  password: true,
  createdAt: true
});

// Für Update-Operations (ID nicht änderbar)
const userUpdateSchema = fullUserSchema.omit({
  id: true,
  createdAt: true
});

// Für Registration (ID und createdAt werden generiert)
const userRegistrationSchema = fullUserSchema.omit({
  id: true,
  createdAt: true
});
```

### **Omit für Form Schemas**
```typescript
// Database Model
const productModelSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  price: z.number().positive(),
  category: z.string(),
  description: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
  createdBy: z.string().uuid(),
  isDeleted: z.boolean()
});

// Create Form (ohne Auto-Generated Fields)
const createProductSchema = productModelSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  createdBy: true,
  isDeleted: true
});

// Update Form (ohne ID und Creation Fields)
const updateProductSchema = productModelSchema.omit({
  id: true,
  createdAt: true,
  createdBy: true,
  isDeleted: true
});

// Admin Form (kann alles außer Auto-Generated)
const adminProductSchema = productModelSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true
});
```

---

## Optionale Felder (.partial/.required)

```typescript
const userSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  age: z.number(),
  bio: z.string().optional()
});

// Alle Felder optional (für Updates)
const partialUserSchema = userSchema.partial();
// Typ: { name?, email?, age?, bio? }

// Nur bestimmte Felder optional
const partialNameSchema = userSchema.partial({
  name: true,
  bio: true
});
// Typ: { name?, email, age, bio? }

// Alle optionalen Felder zu required machen
const requiredUserSchema = userSchema.required();
// bio wird von optional zu required

// Nur bestimmte Felder required machen
const requiredBioSchema = userSchema.required({
  bio: true
});
```

### **Conditional Partial Patterns**
```typescript
// Create vs Update Schemas
const baseProductSchema = z.object({
  name: z.string().min(2),
  price: z.number().positive(),
  description: z.string(),
  category: z.string()
});

// Create: Alle Felder required
const createProductSchema = baseProductSchema;

// Update: Alle Felder optional (Partial Update)
const updateProductSchema = baseProductSchema.partial();

// Patch: Nur bestimmte Felder optional
const patchProductSchema = baseProductSchema.partial({
  description: true,
  category: true
}); // name und price bleiben required
```

---

## Nested Schemas (.deepPartial)

```typescript
const nestedUserSchema = z.object({
  name: z.string(),
  contact: z.object({
    email: z.string().email(),
    address: z.object({
      street: z.string(),
      city: z.string(),
      country: z.string()
    })
  }),
  preferences: z.object({
    newsletter: z.boolean(),
    theme: z.enum(['light', 'dark'])
  })
});

// Alle nested Felder auch optional
const deepPartialSchema = nestedUserSchema.deepPartial();
// Typ: { name?, contact?: { email?, address?: { street?, city?, country? } }, preferences?: { newsletter?, theme? } }

// Normal .partial() macht nur top-level optional
const shallowPartialSchema = nestedUserSchema.partial();
// Typ: { name?, contact?, preferences? } - aber contact.email bleibt required
```

### **Deep Partial Use Cases**
```typescript
// Configuration Schema
const configSchema = z.object({
  server: z.object({
    host: z.string(),
    port: z.number(),
    ssl: z.object({
      enabled: z.boolean(),
      cert: z.string(),
      key: z.string()
    })
  }),
  database: z.object({
    host: z.string(),
    port: z.number(),
    credentials: z.object({
      username: z.string(),
      password: z.string()
    })
  }),
  features: z.object({
    auth: z.boolean(),
    logging: z.boolean(),
    monitoring: z.boolean()
  })
});

// Partial Config für Updates (alle Ebenen optional)
const configUpdateSchema = configSchema.deepPartial();
// Ermöglicht: { server: { ssl: { enabled: false } } } ohne andere Felder

// Environment-Override Schema
const envConfigSchema = configSchema.partial({
  server: true,  // Server config aus ENV
  features: true // Feature flags aus ENV
}); // database bleibt required
```

---

## Praktische Patterns

### **API Schema Pattern**
```typescript
// Basis Entity
const baseEntitySchema = z.object({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Domain-spezifische Schemas
const productDataSchema = z.object({
  name: z.string().min(2),
  price: z.number().positive(),
  category: z.string()
});

// Kombinierte Schemas für verschiedene Operations
const productSchema = baseEntitySchema.merge(productDataSchema);
const createProductSchema = productDataSchema; // Ohne ID/timestamps
const updateProductSchema = productDataSchema.partial(); // Alle Felder optional
const productResponseSchema = productSchema.pick({
  id: true,
  name: true,
  price: true
}); // Nur öffentliche Daten
```

### **Form Schema Pattern**
```typescript
// Vollständiges User Model
const userModelSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  password: z.string(),
  profile: z.object({
    firstName: z.string(),
    lastName: z.string(),
    avatar: z.string().url().optional()
  }),
  settings: z.object({
    newsletter: z.boolean(),
    theme: z.enum(['light', 'dark'])
  }),
  createdAt: z.date()
});

// Verschiedene Form-Schemas ableiten
const registrationFormSchema = userModelSchema
  .omit({ id: true, createdAt: true })
  .extend({
    confirmPassword: z.string()
  })
  .refine(data => data.password === data.confirmPassword, {
    message: "Passwörter stimmen nicht überein",
    path: ["confirmPassword"]
  });

const profileUpdateSchema = userModelSchema
  .pick({ profile: true })
  .merge(z.object({
    currentPassword: z.string().optional() // Für Sicherheit
  }));

const settingsUpdateSchema = userModelSchema.pick({ settings: true });
```

---

## Versionierte APIs

```typescript
// API v1
const userV1Schema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string()
});

// API v2 - Erweitert v1
const userV2Schema = userV1Schema.extend({
  firstName: z.string(),
  lastName: z.string(),
  avatar: z.string().optional()
}).omit({
  name: true // name wird durch firstName/lastName ersetzt
});

// API v3 - Weitere Erweiterung
const userV3Schema = userV2Schema.extend({
  preferences: z.object({
    language: z.string(),
    timezone: z.string()
  }),
  lastLoginAt: z.date().optional()
});

// Backwards compatibility
const userV2CompatSchema = userV3Schema.partial({
  preferences: true,
  lastLoginAt: true
}); // v3 Felder sind optional für v2 Clients
```

### **Migration Schema Pattern**
```typescript
// Schema Evolution über Versionen
const baseUserSchema = z.object({
  id: z.string(),
  email: z.string().email()
});

// v1 → v2: Add profile
const userV2MigrationSchema = baseUserSchema.extend({
  profile: z.object({
    firstName: z.string(),
    lastName: z.string()
  }).optional() // Optional für Migration
});

// v2 → v3: Split name fields
const userV3MigrationSchema = userV2MigrationSchema
  .extend({
    firstName: z.string().optional(), // Direct fields
    lastName: z.string().optional()
  })
  .refine(data => {
    // Migration Logic: Entweder profile ODER direct fields
    const hasProfile = data.profile?.firstName && data.profile?.lastName;
    const hasDirectFields = data.firstName && data.lastName;
    return hasProfile || hasDirectFields;
  }, {
    message: "Either profile or direct name fields required"
  });
```

### **Schema Transformation Chains**
```typescript
// Komplexe Schema-Pipeline
const rawApiDataSchema = z.object({
  user_id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  email_address: z.string().email(),
  is_active: z.boolean(),
  created_timestamp: z.string()
});

// 1. Basis-Transformation (snake_case → camelCase)
const normalizedSchema = rawApiDataSchema
  .transform(data => ({
    id: data.user_id,
    firstName: data.first_name,
    lastName: data.last_name,
    email: data.email_address,
    isActive: data.is_active,
    createdAt: new Date(data.created_timestamp)
  }));

// 2. UI Enhancement
const uiUserSchema = normalizedSchema
  .transform(data => ({
    ...data,
    fullName: `${data.firstName} ${data.lastName}`,
    displayName: data.firstName,
    initials: `${data.firstName[0]}${data.lastName[0]}`.toUpperCase()
  }));

// 3. Verschiedene Views ableiten
const userCardSchema = uiUserSchema.pick({
  id: true,
  displayName: true,
  email: true,
  initials: true
});

const userListItemSchema = uiUserSchema.pick({
  id: true,
  fullName: true,
  isActive: true
});
```

---

## Best Practices

**Wichtige Tipps für Schema-Komposition:**

1. **Basis-Schemas klein halten**: Einfacher zu kombinieren
2. **Semantische Namen**: `baseUser`, `adminUser`, `publicUser` statt `user1`, `user2`
3. **Vererbungs-Hierarchien**: Basis → Erweitert → Spezialisiert
4. **API Versionierung**: Neue Versionen durch .extend() erstellen
5. **Performance**: `.pick()` und `.omit()` sind schneller als komplexe Transformationen
6. **Type Safety**: TypeScript kann alle Kompositionen korrekt inferieren

### **Anti-Patterns vermeiden**
```typescript
// ❌ Schlecht: Zu tiefe Verschachtelung
const badSchema = baseSchema
  .extend({...})
  .merge(otherSchema)
  .partial()
  .extend({...})
  .omit({...}); // Schwer nachzuvollziehen

// ✅ Gut: Klare Schritte
const step1 = baseSchema.extend({...});
const step2 = step1.merge(otherSchema);
const finalSchema = step2.partial();

// ❌ Schlecht: Circular Dependencies
const userSchema = z.object({
  friends: z.array(userSchema) // Fehler!
});

// ✅ Gut: Lazy Schema
const userSchema: z.ZodSchema<User> = z.lazy(() => z.object({
  id: z.string(),
  friends: z.array(userSchema).optional()
}));
```

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)