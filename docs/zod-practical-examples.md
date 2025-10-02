# 🎪 Praktische Zod Beispiele

**Real-World Use Cases und komplexe Validierungsszenarien**

## 📋 Inhaltsverzeichnis

- [Benutzerregistrierung](#benutzerregistrierung)
- [E-Commerce Schemas](#e-commerce-schemas)
- [API Response Validierung](#api-response-validierung)
- [Konfiguration & Settings](#konfiguration--settings)
- [File Upload Validation](#file-upload-validation)
- [Multi-Step Forms](#multi-step-forms)
- [Banking & Finance](#banking--finance)
- [CMS & Content Validation](#cms--content-validation)
- [Integration Patterns](#integration-patterns)

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)

---

## Benutzerregistrierung

### **Vollständige Registration mit Business Rules**
```typescript
const registrationSchema = z.object({
  // Basic Info
  username: z.string()
    .min(3, "Benutzername muss mindestens 3 Zeichen haben")
    .max(20, "Benutzername darf maximal 20 Zeichen haben")
    .regex(/^[a-zA-Z0-9_]+$/, "Nur Buchstaben, Zahlen und _ erlaubt"),

  email: z.string()
    .email("Gültige E-Mail erforderlich")
    .transform(email => email.toLowerCase()),

  password: z.string()
    .min(8, "Passwort muss mindestens 8 Zeichen haben")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Passwort muss Groß-, Kleinbuchstaben und Zahl enthalten"),

  confirmPassword: z.string(),

  // Personal Data
  firstName: z.string().min(2, "Vorname muss mindestens 2 Zeichen haben"),
  lastName: z.string().min(2, "Nachname muss mindestens 2 Zeichen haben"),

  birthDate: z.string()
    .refine(date => !isNaN(Date.parse(date)), "Ungültiges Datum")
    .transform(str => new Date(str))
    .refine(date => {
      const age = new Date().getFullYear() - date.getFullYear();
      return age >= 16;
    }, "Sie müssen mindestens 16 Jahre alt sein"),

  // Legal
  terms: z.boolean()
    .refine(val => val === true, "Sie müssen den AGB zustimmen"),

  newsletter: z.boolean().default(false),

  // Optional Data
  phone: z.string()
    .regex(/^\+?[1-9]\d{1,14}$/, "Ungültige Telefonnummer")
    .optional(),

  referralCode: z.string().length(8).optional()

}).refine(data => data.password === data.confirmPassword, {
  message: "Passwörter stimmen nicht überein",
  path: ["confirmPassword"]
}).refine(async (data) => {
  // Username availability check
  const isAvailable = await checkUsernameAvailability(data.username);
  return isAvailable;
}, {
  message: "Benutzername bereits vergeben",
  path: ["username"]
}).refine(async (data) => {
  // Email uniqueness check
  const emailExists = await checkEmailExists(data.email);
  return !emailExists;
}, {
  message: "E-Mail bereits registriert",
  path: ["email"]
});

type Registration = z.infer<typeof registrationSchema>;

// Usage in Angular Component
async function handleRegistration(formData: unknown) {
  const result = await registrationSchema.safeParseAsync(formData);

  if (result.success) {
    // All validations passed, including async checks
    const user = await createUser(result.data);
    return { success: true, user };
  } else {
    // Handle validation errors
    const errors = result.error.errors.reduce((acc, err) => {
      const field = err.path.join('.');
      if (!acc[field]) acc[field] = [];
      acc[field].push(err.message);
      return acc;
    }, {} as Record<string, string[]>);

    return { success: false, errors };
  }
}
```

### **Age-Based Conditional Registration**
```typescript
const ageBasedRegistrationSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  birthDate: z.string().transform(str => new Date(str)),

  // Age-dependent fields
  parentalConsent: z.boolean().optional(),
  parentEmail: z.string().email().optional(),
  schoolName: z.string().optional(),
  driversLicense: z.string().optional()

}).superRefine((data, ctx) => {
  const age = new Date().getFullYear() - data.birthDate.getFullYear();

  // Under 18: Parental consent required
  if (age < 18) {
    if (!data.parentalConsent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Elterliche Zustimmung erforderlich für Nutzer unter 18",
        path: ["parentalConsent"]
      });
    }

    if (!data.parentEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Eltern-E-Mail erforderlich für Nutzer unter 18",
        path: ["parentEmail"]
      });
    }
  }

  // Under 16: School name required
  if (age < 16) {
    if (!data.schoolName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Schulname erforderlich für Nutzer unter 16",
        path: ["schoolName"]
      });
    }

    // No driver's license possible
    if (data.driversLicense) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Führerschein erst ab 16 Jahren möglich",
        path: ["driversLicense"]
      });
    }
  }
});
```

---

## E-Commerce Schemas

### **Product Catalog Schema**
```typescript
const productSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(2).max(200),
  slug: z.string().regex(/^[a-z0-9-]+$/),

  // Pricing
  pricing: z.object({
    basePrice: z.number().positive(),
    salePrice: z.number().positive().optional(),
    currency: z.enum(["EUR", "USD", "GBP"]),
    taxRate: z.number().min(0).max(1) // 0-100%
  }).refine(data => {
    // Sale price must be lower than base price
    if (data.salePrice) {
      return data.salePrice < data.basePrice;
    }
    return true;
  }, {
    message: "Angebotspreis muss niedriger als Grundpreis sein",
    path: ["salePrice"]
  }),

  // Inventory
  inventory: z.object({
    stock: z.number().nonnegative().int(),
    trackInventory: z.boolean(),
    allowBackorders: z.boolean(),
    sku: z.string().min(3),
    barcode: z.string().optional()
  }).refine(data => {
    // If tracking inventory, stock must be defined
    if (data.trackInventory && data.stock === undefined) {
      return false;
    }
    return true;
  }, {
    message: "Lagerbestand erforderlich wenn Bestandsverfolgung aktiv",
    path: ["stock"]
  }),

  // Content
  content: z.object({
    shortDescription: z.string().max(500),
    longDescription: z.string().max(5000),
    images: z.array(z.object({
      url: z.string().url(),
      alt: z.string(),
      isPrimary: z.boolean()
    })).min(1, "Mindestens ein Bild erforderlich"),
    videos: z.array(z.object({
      url: z.string().url(),
      thumbnail: z.string().url(),
      duration: z.number().positive()
    })).optional()
  }),

  // Categories & Tags
  categorization: z.object({
    primaryCategory: z.string().uuid(),
    additionalCategories: z.array(z.string().uuid()).max(5),
    tags: z.array(z.string()).max(20),
    brand: z.string().optional()
  }),

  // Shipping
  shipping: z.object({
    weight: z.number().positive(),
    dimensions: z.object({
      length: z.number().positive(),
      width: z.number().positive(),
      height: z.number().positive()
    }),
    shippingClass: z.enum(["standard", "express", "oversized"]),
    freeShippingEligible: z.boolean()
  }),

  // SEO
  seo: z.object({
    metaTitle: z.string().max(60).optional(),
    metaDescription: z.string().max(160).optional(),
    ogImage: z.string().url().optional()
  }).optional(),

  // Status
  status: z.enum(["draft", "active", "inactive", "archived"]),
  publishedAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date()

}).refine(data => {
  // Published products must have primary image
  if (data.status === "active") {
    const hasPrimaryImage = data.content.images.some(img => img.isPrimary);
    return hasPrimaryImage;
  }
  return true;
}, {
  message: "Aktive Produkte benötigen ein Hauptbild",
  path: ["content", "images"]
});
```

### **Shopping Cart & Checkout**
```typescript
const shoppingCartSchema = z.object({
  id: z.string().uuid(),
  customerId: z.string().uuid().optional(),
  sessionId: z.string(),

  items: z.array(z.object({
    productId: z.string().uuid(),
    variantId: z.string().uuid().optional(),
    quantity: z.number().positive().int().max(999),
    unitPrice: z.number().positive(),

    // Customizations
    customizations: z.record(z.string(), z.string()).optional(),
    giftMessage: z.string().max(500).optional(),

    // Metadata
    addedAt: z.date(),
    reservedUntil: z.date().optional()
  })).min(1, "Warenkorb darf nicht leer sein"),

  // Discounts
  discounts: z.array(z.object({
    code: z.string(),
    type: z.enum(["percentage", "fixed", "shipping"]),
    value: z.number().positive(),
    appliedTo: z.array(z.string().uuid()) // Item IDs
  })).optional(),

  // Delivery
  delivery: z.object({
    method: z.enum(["standard", "express", "pickup"]),
    address: z.object({
      firstName: z.string(),
      lastName: z.string(),
      company: z.string().optional(),
      street: z.string(),
      city: z.string(),
      postalCode: z.string(),
      country: z.string(),
      phone: z.string().optional()
    }).optional(), // Not required for pickup
    estimatedDate: z.date(),
    instructions: z.string().max(500).optional()
  }),

  // Totals
  totals: z.object({
    subtotal: z.number().nonnegative(),
    discountTotal: z.number().nonnegative(),
    shippingTotal: z.number().nonnegative(),
    taxTotal: z.number().nonnegative(),
    grandTotal: z.number().positive()
  }),

  // Metadata
  currency: z.enum(["EUR", "USD", "GBP"]),
  updatedAt: z.date(),
  expiresAt: z.date()

}).superRefine((data, ctx) => {
  // Validate totals calculation
  const itemsSubtotal = data.items.reduce((sum, item) =>
    sum + (item.unitPrice * item.quantity), 0
  );

  const expectedGrandTotal = itemsSubtotal
    - data.totals.discountTotal
    + data.totals.shippingTotal
    + data.totals.taxTotal;

  if (Math.abs(data.totals.grandTotal - expectedGrandTotal) > 0.01) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Gesamtsumme stimmt nicht mit Einzelposten überein",
      path: ["totals", "grandTotal"]
    });
  }

  // Validate delivery address for shipping methods
  if (data.delivery.method !== "pickup" && !data.delivery.address) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Lieferadresse erforderlich für Versand",
      path: ["delivery", "address"]
    });
  }

  // Validate item quantities against reservations
  const now = new Date();
  data.items.forEach((item, index) => {
    if (item.reservedUntil && item.reservedUntil < now) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Artikel-Reservierung abgelaufen",
        path: ["items", index, "reservedUntil"]
      });
    }
  });
});
```

---

## API Response Validierung

### **RESTful API Responses**
```typescript
// Generic API Response Wrapper
const apiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.discriminatedUnion("success", [
    z.object({
      success: z.literal(true),
      data: dataSchema,
      meta: z.object({
        timestamp: z.string().datetime(),
        requestId: z.string().uuid(),
        version: z.string()
      })
    }),
    z.object({
      success: z.literal(false),
      error: z.object({
        code: z.string(),
        message: z.string(),
        details: z.record(z.any()).optional(),
        field: z.string().optional() // For field-specific errors
      }),
      meta: z.object({
        timestamp: z.string().datetime(),
        requestId: z.string().uuid(),
        version: z.string()
      })
    })
  ]);

// Usage for different endpoints
const userListResponseSchema = apiResponseSchema(
  z.object({
    users: z.array(z.object({
      id: z.string().uuid(),
      name: z.string(),
      email: z.string().email(),
      isActive: z.boolean()
    })),
    pagination: z.object({
      page: z.number().min(1),
      limit: z.number().min(1).max(100),
      total: z.number().nonnegative(),
      totalPages: z.number().min(1)
    })
  })
);

const productDetailResponseSchema = apiResponseSchema(
  z.object({
    id: z.string().uuid(),
    name: z.string(),
    price: z.number().positive(),
    inStock: z.boolean(),
    images: z.array(z.string().url())
  })
);

// Type-safe API client
async function fetchUsers(page: number = 1, limit: number = 20) {
  const response = await fetch(`/api/users?page=${page}&limit=${limit}`);
  const rawData = await response.json();

  const result = userListResponseSchema.safeParse(rawData);

  if (!result.success) {
    throw new Error(`Invalid API response: ${result.error.message}`);
  }

  if (!result.data.success) {
    throw new Error(`API error: ${result.data.error.message}`);
  }

  return result.data.data; // Type-safe user list with pagination
}
```

### **GraphQL Response Validation**
```typescript
const graphqlResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    data: dataSchema.optional(),
    errors: z.array(z.object({
      message: z.string(),
      locations: z.array(z.object({
        line: z.number(),
        column: z.number()
      })).optional(),
      path: z.array(z.union([z.string(), z.number()])).optional(),
      extensions: z.record(z.any()).optional()
    })).optional()
  }).refine(data => data.data || data.errors, {
    message: "GraphQL response must have either data or errors"
  });

// Specific query schemas
const userQuerySchema = graphqlResponseSchema(
  z.object({
    user: z.object({
      id: z.string(),
      name: z.string(),
      email: z.string().email(),
      posts: z.array(z.object({
        id: z.string(),
        title: z.string(),
        publishedAt: z.string().datetime()
      }))
    }).nullable()
  })
);

// Usage
async function fetchUserWithPosts(userId: string) {
  const query = `
    query GetUser($id: ID!) {
      user(id: $id) {
        id
        name
        email
        posts {
          id
          title
          publishedAt
        }
      }
    }
  `;

  const response = await fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { id: userId } })
  });

  const rawData = await response.json();
  const result = userQuerySchema.safeParse(rawData);

  if (!result.success) {
    throw new Error(`Invalid GraphQL response: ${result.error.message}`);
  }

  if (result.data.errors) {
    throw new Error(`GraphQL errors: ${result.data.errors.map(e => e.message).join(', ')}`);
  }

  return result.data.data?.user;
}
```

---

## Konfiguration & Settings

### **Application Configuration**
```typescript
const environmentConfigSchema = z.object({
  // Server Configuration
  server: z.object({
    host: z.string().default("localhost"),
    port: z.number().min(1000).max(65535).default(3000),
    ssl: z.object({
      enabled: z.boolean().default(false),
      cert: z.string().optional(),
      key: z.string().optional(),
      ca: z.string().optional()
    }).refine(data => {
      // If SSL enabled, cert and key are required
      if (data.enabled) {
        return data.cert && data.key;
      }
      return true;
    }, {
      message: "SSL Zertifikat und Schlüssel erforderlich wenn SSL aktiviert",
      path: ["cert"]
    })
  }),

  // Database Configuration
  database: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("postgresql"),
      host: z.string(),
      port: z.number().default(5432),
      database: z.string(),
      username: z.string(),
      password: z.string(),
      ssl: z.boolean().default(false),
      pool: z.object({
        min: z.number().default(2),
        max: z.number().default(10)
      }).default({})
    }),
    z.object({
      type: z.literal("mongodb"),
      uri: z.string().url(),
      database: z.string(),
      options: z.record(z.any()).default({})
    }),
    z.object({
      type: z.literal("sqlite"),
      filename: z.string(),
      memory: z.boolean().default(false)
    })
  ]),

  // Cache Configuration
  cache: z.object({
    type: z.enum(["memory", "redis", "none"]).default("memory"),
    redis: z.object({
      host: z.string().default("localhost"),
      port: z.number().default(6379),
      password: z.string().optional(),
      database: z.number().default(0)
    }).optional(),
    ttl: z.number().default(3600) // seconds
  }).refine(data => {
    // If redis cache, redis config required
    if (data.type === "redis") {
      return data.redis !== undefined;
    }
    return true;
  }, {
    message: "Redis Konfiguration erforderlich für Redis Cache",
    path: ["redis"]
  }),

  // Feature Flags
  features: z.object({
    authentication: z.boolean().default(true),
    registration: z.boolean().default(true),
    emailVerification: z.boolean().default(false),
    twoFactorAuth: z.boolean().default(false),
    socialLogin: z.object({
      enabled: z.boolean().default(false),
      providers: z.array(z.enum(["google", "facebook", "github"])).default([])
    }),
    rateLimiting: z.object({
      enabled: z.boolean().default(true),
      windowMs: z.number().default(900000), // 15 minutes
      maxRequests: z.number().default(100)
    }),
    logging: z.object({
      level: z.enum(["error", "warn", "info", "debug"]).default("info"),
      format: z.enum(["json", "text"]).default("json")
    })
  }),

  // External Services
  services: z.object({
    email: z.discriminatedUnion("provider", [
      z.object({
        provider: z.literal("smtp"),
        host: z.string(),
        port: z.number(),
        secure: z.boolean(),
        auth: z.object({
          user: z.string(),
          pass: z.string()
        })
      }),
      z.object({
        provider: z.literal("sendgrid"),
        apiKey: z.string()
      }),
      z.object({
        provider: z.literal("none")
      })
    ]).optional(),

    storage: z.discriminatedUnion("provider", [
      z.object({
        provider: z.literal("local"),
        path: z.string().default("./uploads")
      }),
      z.object({
        provider: z.literal("s3"),
        bucket: z.string(),
        region: z.string(),
        accessKey: z.string(),
        secretKey: z.string()
      })
    ]).default({ provider: "local" })
  }),

  // Environment
  environment: z.enum(["development", "staging", "production"]).default("development")

}).transform(config => ({
  ...config,
  // Add computed properties
  isDevelopment: config.environment === "development",
  isProduction: config.environment === "production",
  serverUrl: `${config.server.ssl.enabled ? 'https' : 'http'}://${config.server.host}:${config.server.port}`
}));

type AppConfig = z.infer<typeof environmentConfigSchema>;

// Configuration loader with validation
function loadConfiguration(): AppConfig {
  const rawConfig = {
    server: {
      host: process.env.HOST,
      port: process.env.PORT ? parseInt(process.env.PORT) : undefined
    },
    database: {
      type: process.env.DB_TYPE,
      host: process.env.DB_HOST,
      // ... other env vars
    },
    // ... other config from env
  };

  const result = environmentConfigSchema.safeParse(rawConfig);

  if (!result.success) {
    console.error("Configuration validation failed:");
    result.error.errors.forEach(err => {
      console.error(`- ${err.path.join('.')}: ${err.message}`);
    });
    process.exit(1);
  }

  return result.data;
}
```

---

## File Upload Validation

### **Multi-File Upload with Constraints**
```typescript
const fileUploadSchema = z.object({
  files: z.array(z.object({
    // File metadata
    originalName: z.string().min(1, "Dateiname erforderlich"),
    filename: z.string().min(1, "Systemdateiname erforderlich"),
    mimetype: z.string().regex(/^[a-z]+\/[a-z0-9\-\+]+$/i, "Ungültiger MIME-Type"),
    size: z.number().positive("Dateigröße muss positiv sein"),

    // File content (base64 oder buffer reference)
    buffer: z.string().optional(), // Base64 encoded content
    path: z.string().optional(),   // Temporary file path

    // Upload metadata
    uploadedAt: z.date().default(() => new Date()),
    uploadedBy: z.string().uuid()

  })).min(1, "Mindestens eine Datei erforderlich").max(10, "Maximal 10 Dateien"),

  // Upload context
  context: z.object({
    category: z.enum(["profile_image", "document", "attachment", "media"]),
    entityId: z.string().uuid().optional(), // Related entity (user, post, etc.)
    description: z.string().max(500).optional(),
    tags: z.array(z.string()).max(5).default([])
  }),

  // Processing options
  options: z.object({
    generateThumbnails: z.boolean().default(false),
    compressImages: z.boolean().default(true),
    virusScan: z.boolean().default(true),
    allowPublicAccess: z.boolean().default(false)
  }).default({})

}).superRefine((data, ctx) => {
  // Validate total size limit (50MB)
  const totalSize = data.files.reduce((sum, file) => sum + file.size, 0);
  const maxTotalSize = 50 * 1024 * 1024; // 50MB

  if (totalSize > maxTotalSize) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Gesamtgröße überschreitet Limit von ${maxTotalSize / 1024 / 1024}MB`,
      path: ["files"]
    });
  }

  // File type restrictions based on category
  const allowedTypes: Record<string, string[]> = {
    profile_image: ["image/jpeg", "image/png", "image/webp"],
    document: ["application/pdf", "application/msword", "text/plain"],
    attachment: ["*"], // All types allowed
    media: ["image/jpeg", "image/png", "video/mp4", "audio/mpeg"]
  };

  const allowed = allowedTypes[data.context.category];

  if (allowed && !allowed.includes("*")) {
    data.files.forEach((file, index) => {
      if (!allowed.includes(file.mimetype)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Dateityp ${file.mimetype} nicht erlaubt für Kategorie ${data.context.category}`,
          path: ["files", index, "mimetype"]
        });
      }
    });
  }

  // Individual file size limits
  const sizeLimits: Record<string, number> = {
    profile_image: 5 * 1024 * 1024,  // 5MB
    document: 20 * 1024 * 1024,      // 20MB
    attachment: 10 * 1024 * 1024,    // 10MB
    media: 100 * 1024 * 1024         // 100MB
  };

  const maxSize = sizeLimits[data.context.category];
  if (maxSize) {
    data.files.forEach((file, index) => {
      if (file.size > maxSize) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Datei zu groß (max. ${maxSize / 1024 / 1024}MB für ${data.context.category})`,
          path: ["files", index, "size"]
        });
      }
    });
  }

  // Validate file names (no dangerous characters)
  const dangerousPattern = /[<>:"/\\|?*\x00-\x1f]/;
  data.files.forEach((file, index) => {
    if (dangerousPattern.test(file.originalName)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Dateiname enthält ungültige Zeichen",
        path: ["files", index, "originalName"]
      });
    }
  });

  // Image-specific validations
  if (data.context.category === "profile_image") {
    // Only one file allowed for profile images
    if (data.files.length > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nur eine Datei für Profilbild erlaubt",
        path: ["files"]
      });
    }
  }
});
```

---

## Multi-Step Forms

### **Wizard Form mit Step Validation**
```typescript
// Step 1: Account Information
const step1Schema = z.object({
  email: z.string().email("Gültige E-Mail erforderlich"),
  password: z.string()
    .min(8, "Mindestens 8 Zeichen")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Mindestens ein Groß-, Kleinbuchstabe und eine Zahl"),
  confirmPassword: z.string(),

  termsAccepted: z.boolean().refine(val => val === true, "AGB müssen akzeptiert werden")
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwörter stimmen nicht überein",
  path: ["confirmPassword"]
});

// Step 2: Personal Information
const step2Schema = z.object({
  firstName: z.string().min(2, "Mindestens 2 Zeichen"),
  lastName: z.string().min(2, "Mindestens 2 Zeichen"),
  birthDate: z.string()
    .refine(date => !isNaN(Date.parse(date)), "Ungültiges Datum")
    .transform(str => new Date(str)),

  phone: z.string()
    .regex(/^\+?[1-9]\d{1,14}$/, "Ungültige Telefonnummer")
    .optional(),

  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]).optional(),

  profilePicture: z.object({
    file: z.string(), // Base64 or file reference
    filename: z.string()
  }).optional()
});

// Step 3: Address Information
const step3Schema = z.object({
  address: z.object({
    street: z.string().min(5, "Straße muss mindestens 5 Zeichen haben"),
    houseNumber: z.string().min(1, "Hausnummer erforderlich"),
    city: z.string().min(2, "Stadt muss mindestens 2 Zeichen haben"),
    postalCode: z.string().regex(/^\d{5}$/, "Deutsche PLZ: genau 5 Ziffern"),
    country: z.string().default("Deutschland")
  }),

  billingAddressSame: z.boolean().default(true),
  billingAddress: z.object({
    street: z.string(),
    houseNumber: z.string(),
    city: z.string(),
    postalCode: z.string().regex(/^\d{5}$/),
    country: z.string()
  }).optional()
}).refine(data => {
  // If billing address different, it must be provided
  if (!data.billingAddressSame) {
    return data.billingAddress &&
           data.billingAddress.street &&
           data.billingAddress.city &&
           data.billingAddress.postalCode;
  }
  return true;
}, {
  message: "Rechnungsadresse erforderlich wenn abweichend von Lieferadresse",
  path: ["billingAddress"]
});

// Step 4: Preferences & Confirmation
const step4Schema = z.object({
  preferences: z.object({
    newsletter: z.boolean().default(false),
    smsNotifications: z.boolean().default(false),
    language: z.enum(["de", "en"]).default("de"),
    theme: z.enum(["light", "dark", "auto"]).default("light")
  }),

  marketingConsent: z.boolean().default(false),

  // Confirmation that user has reviewed all data
  dataReviewed: z.boolean().refine(val => val === true, {
    message: "Bitte bestätigen Sie, dass Sie alle Angaben überprüft haben"
  })
});

// Complete registration schema (all steps combined)
const completeRegistrationSchema = step1Schema
  .merge(step2Schema)
  .merge(step3Schema)
  .merge(step4Schema)
  .transform(data => ({
    // Account
    account: {
      email: data.email,
      password: data.password // This would be hashed in real app
    },

    // Profile
    profile: {
      firstName: data.firstName,
      lastName: data.lastName,
      birthDate: data.birthDate,
      phone: data.phone,
      gender: data.gender,
      profilePicture: data.profilePicture
    },

    // Addresses
    addresses: {
      shipping: data.address,
      billing: data.billingAddressSame ? data.address : data.billingAddress
    },

    // Settings
    preferences: data.preferences,
    consents: {
      terms: data.termsAccepted,
      marketing: data.marketingConsent
    },

    // Metadata
    registrationCompletedAt: new Date(),
    registrationStep: "completed"
  }));

// Multi-step form handler
class MultiStepFormHandler {
  private currentStep = 1;
  private stepData: Partial<z.infer<typeof completeRegistrationSchema>> = {};

  async validateStep(step: number, data: unknown): Promise<{success: boolean, errors?: any, canProceed?: boolean}> {
    const schemas = [step1Schema, step2Schema, step3Schema, step4Schema];
    const schema = schemas[step - 1];

    if (!schema) {
      return { success: false, errors: { step: "Invalid step number" } };
    }

    const result = await schema.safeParseAsync(data);

    if (!result.success) {
      return {
        success: false,
        errors: result.error.flatten().fieldErrors
      };
    }

    // Store valid step data
    this.stepData = { ...this.stepData, ...result.data };

    return {
      success: true,
      canProceed: true
    };
  }

  async completeRegistration(): Promise<z.infer<typeof completeRegistrationSchema>> {
    const result = completeRegistrationSchema.safeParse(this.stepData);

    if (!result.success) {
      throw new Error(`Registration validation failed: ${result.error.message}`);
    }

    return result.data;
  }

  getProgress(): number {
    return (this.currentStep / 4) * 100;
  }
}
```

---

## Banking & Finance

### **Banking Transaction Schema**
```typescript
const bankingTransactionSchema = z.object({
  // Transaction Identification
  id: z.string().uuid(),
  externalId: z.string().optional(), // Bank's transaction ID

  // Transaction Details
  type: z.enum([
    "deposit", "withdrawal", "transfer", "payment",
    "fee", "interest", "reversal", "chargeback"
  ]),

  amount: z.object({
    value: z.number()
      .refine(val => Math.abs(val) === val || val < 0, "Amount precision error")
      .transform(val => Math.round(val * 100) / 100), // Round to 2 decimal places
    currency: z.enum(["EUR", "USD", "GBP", "CHF"]),
    exchangeRate: z.number().positive().optional()
  }),

  // Account Information
  accounts: z.object({
    source: z.object({
      iban: z.string().regex(/^[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}([A-Z0-9]?){0,16}$/, "Invalid IBAN"),
      bic: z.string().regex(/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/, "Invalid BIC").optional(),
      accountHolder: z.string()
    }).optional(),

    destination: z.object({
      iban: z.string().regex(/^[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}([A-Z0-9]?){0,16}$/),
      bic: z.string().regex(/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/).optional(),
      accountHolder: z.string()
    }).optional()
  }),

  // Transaction Content
  reference: z.string().max(140, "Reference too long"), // SEPA limit
  description: z.string().max(140, "Description too long").optional(),

  // Compliance & Risk
  compliance: z.object({
    amlCheck: z.enum(["passed", "failed", "pending", "not_required"]),
    riskScore: z.number().min(0).max(100),
    sanctionsCheck: z.enum(["clear", "hit", "pending"]),
    fraudCheck: z.enum(["clear", "suspicious", "flagged"])
  }),

  // Status & Timing
  status: z.enum(["pending", "processing", "completed", "failed", "cancelled"]),
  scheduledAt: z.date().optional(),
  processedAt: z.date().optional(),

  // Fees
  fees: z.array(z.object({
    type: z.enum(["transfer", "currency_conversion", "processing", "investigation"]),
    amount: z.number().nonnegative(),
    currency: z.string(),
    description: z.string()
  })).default([]),

  // Metadata
  metadata: z.object({
    channel: z.enum(["online", "mobile", "atm", "branch", "api"]),
    ipAddress: z.string().ip().optional(),
    userAgent: z.string().optional(),
    location: z.object({
      country: z.string(),
      city: z.string().optional()
    }).optional()
  }),

  createdAt: z.date(),
  updatedAt: z.date()

}).superRefine((data, ctx) => {
  // Validate transaction type logic
  if (data.type === "transfer") {
    if (!data.accounts.source || !data.accounts.destination) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Transfer requires both source and destination accounts",
        path: ["accounts"]
      });
    }

    // Same account transfer validation
    if (data.accounts.source?.iban === data.accounts.destination?.iban) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cannot transfer to same account",
        path: ["accounts", "destination", "iban"]
      });
    }
  }

  // Amount validation based on type
  const isDebitTransaction = ["withdrawal", "transfer", "payment", "fee"].includes(data.type);
  if (isDebitTransaction && data.amount.value > 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${data.type} transactions must have negative amounts`,
      path: ["amount", "value"]
    });
  }

  const isCreditTransaction = ["deposit", "interest"].includes(data.type);
  if (isCreditTransaction && data.amount.value < 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${data.type} transactions must have positive amounts`,
      path: ["amount", "value"]
    });
  }

  // Compliance validation
  if (Math.abs(data.amount.value) >= 10000) { // Large transaction
    if (data.compliance.amlCheck === "not_required") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "AML check required for transactions >= 10,000",
        path: ["compliance", "amlCheck"]
      });
    }
  }

  // Status transition validation
  if (data.status === "completed" && !data.processedAt) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Completed transactions must have processedAt timestamp",
      path: ["processedAt"]
    });
  }

  // Fee currency validation
  data.fees.forEach((fee, index) => {
    if (fee.currency !== data.amount.currency) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Fee currency must match transaction currency",
        path: ["fees", index, "currency"]
      });
    }
  });
});
```

### **Investment Portfolio Schema**
```typescript
const investmentPortfolioSchema = z.object({
  portfolioId: z.string().uuid(),
  investorId: z.string().uuid(),

  // Portfolio Configuration
  config: z.object({
    name: z.string().min(1).max(100),
    strategy: z.enum(["conservative", "balanced", "aggressive", "custom"]),
    riskTolerance: z.number().min(1).max(10),
    investmentHorizon: z.enum(["short", "medium", "long"]) // <2y, 2-7y, >7y
  }),

  // Holdings
  holdings: z.array(z.object({
    instrumentId: z.string(),
    instrumentType: z.enum(["stock", "bond", "etf", "mutual_fund", "commodity", "crypto"]),
    symbol: z.string().max(10),
    name: z.string(),

    // Position
    quantity: z.number().positive(),
    averageCostBasis: z.number().positive(),
    currentPrice: z.number().positive(),
    lastUpdated: z.date(),

    // Performance
    unrealizedGainLoss: z.number(),
    unrealizedGainLossPercent: z.number(),

    // Risk Metrics
    beta: z.number().optional(),
    volatility: z.number().min(0).max(1).optional(),

    // Allocation
    targetAllocation: z.number().min(0).max(1), // Percentage as decimal
    currentAllocation: z.number().min(0).max(1)
  })),

  // Performance Metrics
  performance: z.object({
    totalValue: z.number().positive(),
    totalCost: z.number().positive(),
    totalReturn: z.number(),
    totalReturnPercent: z.number(),

    // Time-based returns
    returns: z.object({
      oneDay: z.number(),
      oneWeek: z.number(),
      oneMonth: z.number(),
      threeMonths: z.number(),
      oneYear: z.number(),
      sinceInception: z.number()
    }),

    // Risk metrics
    sharpeRatio: z.number().optional(),
    maxDrawdown: z.number().min(0).max(1).optional(),
    volatility: z.number().min(0).max(1).optional()
  }),

  // Rebalancing
  rebalancing: z.object({
    lastRebalanced: z.date(),
    nextRebalancing: z.date(),
    frequency: z.enum(["monthly", "quarterly", "semi_annual", "annual"]),
    threshold: z.number().min(0.01).max(0.2), // Trigger rebalancing when allocation drifts by this %

    recommendations: z.array(z.object({
      instrumentId: z.string(),
      action: z.enum(["buy", "sell"]),
      quantity: z.number().positive(),
      reason: z.string()
    })).optional()
  }),

  // Compliance
  compliance: z.object({
    suitabilityCheck: z.enum(["suitable", "unsuitable", "pending"]),
    riskDisclosureAccepted: z.boolean(),
    investmentObjectives: z.array(z.enum(["income", "growth", "capital_preservation", "speculation"])),
    liquidityNeeds: z.enum(["low", "medium", "high"])
  }),

  updatedAt: z.date()

}).superRefine((data, ctx) => {
  // Validate total allocation adds up to 100%
  const totalAllocation = data.holdings.reduce((sum, holding) => sum + holding.targetAllocation, 0);
  if (Math.abs(totalAllocation - 1.0) > 0.01) { // Allow 1% tolerance
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Target allocations must sum to 100% (currently ${(totalAllocation * 100).toFixed(2)}%)`,
      path: ["holdings"]
    });
  }

  // Validate performance calculations
  const calculatedValue = data.holdings.reduce((sum, holding) =>
    sum + (holding.quantity * holding.currentPrice), 0
  );

  if (Math.abs(calculatedValue - data.performance.totalValue) > 0.01) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Total value doesn't match sum of holdings",
      path: ["performance", "totalValue"]
    });
  }

  // Risk-based validation
  if (data.config.strategy === "conservative") {
    const highRiskHoldings = data.holdings.filter(h =>
      h.instrumentType === "crypto" || (h.beta && h.beta > 1.5)
    );

    if (highRiskHoldings.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Conservative portfolios should not contain high-risk instruments",
        path: ["holdings"]
      });
    }
  }

  // Diversification validation
  const maxSingleHolding = Math.max(...data.holdings.map(h => h.currentAllocation));
  const diversificationLimit = data.config.strategy === "aggressive" ? 0.3 : 0.2;

  if (maxSingleHolding > diversificationLimit) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Single holding exceeds ${diversificationLimit * 100}% limit for ${data.config.strategy} strategy`,
      path: ["holdings"]
    });
  }
});
```

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)