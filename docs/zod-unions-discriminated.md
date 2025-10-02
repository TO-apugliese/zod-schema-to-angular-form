# 🔀 Unions & Discriminated Unions

**Polymorphe Datenstrukturen und Type-Safe Varianten**

## 📋 Inhaltsverzeichnis

- [Simple Unions (.union)](#simple-unions-union)
- [Discriminated Unions Grundlagen](#discriminated-unions-grundlagen)
- [Event System Patterns](#event-system-patterns)
- [API Response Patterns](#api-response-patterns)
- [Form Input Unions](#form-input-unions)
- [Nested Discriminated Unions](#nested-discriminated-unions)
- [Performance & Error Handling](#performance--error-handling)
- [State Management Integration](#state-management-integration)
- [Best Practices](#best-practices)

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)

---

**Unions** ermöglichen **mehrere mögliche Typen** für ein Feld. Das ist wichtig für **polymorphe Daten**, **API Responses mit verschiedenen Formaten**, oder **flexible Input-Typen**.

---

## Simple Unions (.union)

**`z.union()`** erlaubt **einen von mehreren Typen**:

```typescript
// Basis Union - String ODER Number
const stringOrNumberSchema = z.union([z.string(), z.number()]);
// Akzeptiert: "hello", 42
// Typ: string | number

// Mehrere Typen
const flexibleInputSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.date()
]);
// Akzeptiert: "text", 123, true, new Date()

// Mit Validierungen
const idSchema = z.union([
  z.string().uuid(),           // UUID String
  z.number().int().positive()  // Positive Integer
]);

// API Response Union
const apiResponseSchema = z.union([
  z.object({
    success: z.literal(true),
    data: z.any()
  }),
  z.object({
    success: z.literal(false),
    error: z.string()
  })
]);
```

### **Shorthand Unions**
```typescript
// Häufige Patterns als Shortcuts
const nullableString = z.string().nullable(); // string | null
const optionalString = z.string().optional(); // string | undefined
const nullishString = z.string().nullish();   // string | null | undefined

// Equivalent zu:
const nullableStringLong = z.union([z.string(), z.null()]);
const optionalStringLong = z.union([z.string(), z.undefined()]);
```

### **Union Limitations (Warum Discriminated Unions besser sind)**
```typescript
// ❌ Problem: Schwer zu unterscheiden - Union ohne Discriminator
const badNotificationSchema = z.union([
  z.object({
    message: z.string(),
    urgent: z.boolean()     // E-Mail notification
  }),
  z.object({
    message: z.string(),
    sound: z.string()       // Push notification - Überlappende Felder!
  })
]);
// Problem: Zod muss beide Optionen testen → langsam & unklare Errors

// ✅ Lösung: Discriminated Union
const goodNotificationSchema = z.discriminatedUnion("channel", [
  z.object({
    channel: z.literal("email"),
    message: z.string(),
    subject: z.string(),
    urgent: z.boolean()
  }),
  z.object({
    channel: z.literal("push"),
    message: z.string(),
    title: z.string(),
    sound: z.string()
  })
]);
```

---

## Discriminated Unions Grundlagen

**Discriminated Unions** verwenden ein **"Tag"-Feld** zur Unterscheidung verschiedener Union-Members. Das ist **type-safe** und **performant**.

### **Grundprinzip**
```typescript
// Statt unklarer Union:
const badUnion = z.union([
  z.object({ name: z.string(), legs: z.number() }),    // Tier?
  z.object({ name: z.string(), wheels: z.number() })   // Fahrzeug?
]);
// Problem: Zod muss beide Optionen testen → langsam & unklare Errors

// Mit Discriminator:
const goodUnion = z.discriminatedUnion("type", [
  z.object({ type: z.literal("animal"), name: z.string(), legs: z.number() }),
  z.object({ type: z.literal("vehicle"), name: z.string(), wheels: z.number() })
]);
// ✅ Zod schaut nur auf "type" → schnell & klare Errors
```

### **Syntax & Regeln**
```typescript
z.discriminatedUnion("discriminatorField", [
  z.object({
    discriminatorField: z.literal("variant1"),
    // Variant 1 spezifische Felder
  }),
  z.object({
    discriminatorField: z.literal("variant2"),
    // Variant 2 spezifische Felder
  })
])
```

**Wichtige Regeln:**
1. **Alle Varianten** müssen das Discriminator-Feld haben
2. **Discriminator-Werte** müssen `z.literal()` sein (nicht `z.string()`)
3. **Discriminator-Werte** müssen **eindeutig** sein
4. **Alle Varianten** müssen `z.object()` sein

### **Type Safety Beispiel**
```typescript
// Tier-Beispiel mit type-Feld als Discriminator
const animalSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("dog"),
    breed: z.string(),
    bark: z.boolean(),
    walkDuration: z.number() // Hund-spezifisch
  }),
  z.object({
    type: z.literal("cat"),
    breed: z.string(),
    meow: z.boolean(),
    litterBox: z.boolean() // Katze-spezifisch
  }),
  z.object({
    type: z.literal("bird"),
    species: z.string(),
    canFly: z.boolean(),
    wingSpan: z.number() // Vogel-spezifisch
  })
]);

// TypeScript kann den Typ basierend auf "type" ableiten:
function handleAnimal(animal: z.infer<typeof animalSchema>) {
  switch (animal.type) {
    case 'dog':
      // animal.walkDuration ist verfügbar ✅
      // animal.meow ist NICHT verfügbar ❌
      console.log(`Dog walks for ${animal.walkDuration} minutes`);
      break;
    case 'cat':
      // animal.litterBox ist verfügbar ✅
      console.log(`Cat uses litter box: ${animal.litterBox}`);
      break;
    case 'bird':
      // animal.wingSpan ist verfügbar ✅
      console.log(`Bird wingspan: ${animal.wingSpan}cm`);
      break;
  }
}
```

---

## Event System Patterns

### **Hierarchische Event Systems**
```typescript
// User Events mit verschiedenen Kategorien
const userEventSchema = z.discriminatedUnion("category", [
  // Authentication Events
  z.object({
    category: z.literal("auth"),
    type: z.enum(["login", "logout", "password_reset"]),
    userId: z.string(),
    timestamp: z.date(),
    metadata: z.object({
      ipAddress: z.string().ip(),
      userAgent: z.string(),
      success: z.boolean()
    })
  }),

  // Profile Events
  z.object({
    category: z.literal("profile"),
    type: z.enum(["update", "delete", "avatar_change"]),
    userId: z.string(),
    timestamp: z.date(),
    changes: z.record(z.any()),
    metadata: z.object({
      fieldCount: z.number(),
      profileComplete: z.boolean()
    })
  }),

  // Billing Events
  z.object({
    category: z.literal("billing"),
    type: z.enum(["subscription_start", "payment", "refund"]),
    userId: z.string(),
    timestamp: z.date(),
    amount: z.number(),
    currency: z.enum(["EUR", "USD"]),
    metadata: z.object({
      paymentMethod: z.string(),
      invoiceId: z.string().optional()
    })
  })
]);

// Type-safe Event Handling
function processUserEvent(event: z.infer<typeof userEventSchema>) {
  switch (event.category) {
    case "auth":
      // event.metadata.ipAddress ist verfügbar
      console.log(`Auth event: ${event.type} from ${event.metadata.ipAddress}`);
      if (event.type === "login" && !event.metadata.success) {
        // Failed login handling
      }
      break;
    case "profile":
      // event.changes und event.metadata.fieldCount sind verfügbar
      console.log(`Profile updated: ${event.metadata.fieldCount} fields changed`);
      break;
    case "billing":
      // event.amount und event.currency sind verfügbar
      console.log(`Billing: ${event.amount} ${event.currency}`);
      break;
  }
}
```

### **Complex Event Hierarchies**
```typescript
// E-Commerce Event System
const ecommerceEventSchema = z.discriminatedUnion("domain", [
  // Product Events
  z.object({
    domain: z.literal("product"),
    eventType: z.discriminatedUnion("action", [
      z.object({
        action: z.literal("viewed"),
        productId: z.string(),
        categoryId: z.string(),
        viewDuration: z.number().optional()
      }),
      z.object({
        action: z.literal("added_to_cart"),
        productId: z.string(),
        quantity: z.number(),
        price: z.number()
      }),
      z.object({
        action: z.literal("purchased"),
        productId: z.string(),
        quantity: z.number(),
        price: z.number(),
        orderId: z.string()
      })
    ])
  }),

  // User Events
  z.object({
    domain: z.literal("user"),
    eventType: z.discriminatedUnion("action", [
      z.object({
        action: z.literal("registered"),
        userId: z.string(),
        registrationMethod: z.enum(["email", "social", "guest"])
      }),
      z.object({
        action: z.literal("logged_in"),
        userId: z.string(),
        sessionId: z.string()
      })
    ])
  })
]);
```

---

## API Response Patterns

### **HTTP Response mit Status Codes**
```typescript
// REST API Response Pattern
const apiResponseSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("success"),
    data: z.any(),
    timestamp: z.date()
  }),
  z.object({
    status: z.literal("error"),
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.record(z.any()).optional()
    }),
    timestamp: z.date()
  }),
  z.object({
    status: z.literal("loading"),
    progress: z.number().min(0).max(100).optional()
  })
]);

// Response Handler mit vollständiger Type Safety
async function handleApiResponse(response: z.infer<typeof apiResponseSchema>) {
  switch (response.status) {
    case "success":
      return {
        success: true,
        data: response.data,
        timestamp: response.timestamp
      };

    case "error":
      console.error(`API Error [${response.error.code}]: ${response.error.message}`);
      throw new Error(`API Error: ${response.error.message}`);

    case "loading":
      if (response.progress !== undefined) {
        console.log(`Loading: ${response.progress}%`);
      }
      break;
  }
}
```

### **GraphQL-style Response**
```typescript
const gqlResponseSchema = z.discriminatedUnion("__typename", [
  z.object({
    __typename: z.literal("User"),
    id: z.string(),
    name: z.string(),
    email: z.string()
  }),
  z.object({
    __typename: z.literal("Product"),
    id: z.string(),
    title: z.string(),
    price: z.number()
  }),
  z.object({
    __typename: z.literal("Error"),
    message: z.string(),
    code: z.string()
  })
]);

function processGqlResponse(response: z.infer<typeof gqlResponseSchema>) {
  switch (response.__typename) {
    case "User":
      // response.email ist verfügbar
      return { type: 'user', data: response };
    case "Product":
      // response.price ist verfügbar
      return { type: 'product', data: response };
    case "Error":
      // response.code ist verfügbar
      throw new Error(`GraphQL Error [${response.code}]: ${response.message}`);
  }
}
```

---

## Form Input Unions

### **Contact Method Selection**
```typescript
// Verschiedene Eingabetypen für ein Feld
const contactMethodSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("email"),
    address: z.string().email(),
    verified: z.boolean()
  }),
  z.object({
    method: z.literal("phone"),
    number: z.string().regex(/^\+?[1-9]\d{1,14}$/),
    countryCode: z.string().length(2)
  }),
  z.object({
    method: z.literal("mail"),
    street: z.string(),
    city: z.string(),
    postalCode: z.string(),
    country: z.string()
  })
]);
```

### **Payment Method Union**
```typescript
const paymentMethodSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("creditcard"),
    cardNumber: z.string().length(16),
    expiryDate: z.string().regex(/^\d{2}\/\d{2}$/),
    cvv: z.string().length(3),
    holderName: z.string()
  }),
  z.object({
    type: z.literal("paypal"),
    email: z.string().email()
  }),
  z.object({
    type: z.literal("banktransfer"),
    iban: z.string().startsWith("DE"),
    bic: z.string().length(8),
    accountHolder: z.string()
  }),
  z.object({
    type: z.literal("invoice"),
    billingAddress: z.object({
      company: z.string(),
      street: z.string(),
      city: z.string(),
      postalCode: z.string()
    })
  })
]);

// Form Handling
function processPayment(payment: z.infer<typeof paymentMethodSchema>) {
  switch (payment.type) {
    case "creditcard":
      // payment.cardNumber, payment.cvv sind verfügbar
      return processCreditCard({
        number: payment.cardNumber,
        cvv: payment.cvv,
        expiry: payment.expiryDate
      });

    case "paypal":
      // payment.email ist verfügbar
      return processPayPal(payment.email);

    case "banktransfer":
      // payment.iban, payment.bic sind verfügbar
      return processBankTransfer({
        iban: payment.iban,
        bic: payment.bic
      });

    case "invoice":
      // payment.billingAddress ist verfügbar
      return processInvoice(payment.billingAddress);
  }
}
```

### **Dynamic Form Fields**
```typescript
// Form mit verschiedenen Field-Typen
const formFieldSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    label: z.string(),
    placeholder: z.string().optional(),
    maxLength: z.number().optional()
  }),
  z.object({
    type: z.literal("select"),
    label: z.string(),
    options: z.array(z.object({
      value: z.string(),
      label: z.string()
    })),
    multiple: z.boolean().default(false)
  }),
  z.object({
    type: z.literal("checkbox"),
    label: z.string(),
    defaultChecked: z.boolean().default(false)
  }),
  z.object({
    type: z.literal("date"),
    label: z.string(),
    minDate: z.date().optional(),
    maxDate: z.date().optional()
  })
]);

// Dynamic Form Renderer
function renderFormField(field: z.infer<typeof formFieldSchema>) {
  switch (field.type) {
    case "text":
      return `<input type="text" placeholder="${field.placeholder || ''}" maxlength="${field.maxLength || ''}" />`;

    case "select":
      const options = field.options.map(opt =>
        `<option value="${opt.value}">${opt.label}</option>`
      ).join('');
      return `<select ${field.multiple ? 'multiple' : ''}>${options}</select>`;

    case "checkbox":
      return `<input type="checkbox" ${field.defaultChecked ? 'checked' : ''} />`;

    case "date":
      return `<input type="date" min="${field.minDate?.toISOString().split('T')[0] || ''}" max="${field.maxDate?.toISOString().split('T')[0] || ''}" />`;
  }
}
```

---

## Nested Discriminated Unions

### **Multi-Level Discrimination**
```typescript
// Verschachtelte Discriminated Unions für komplexe Hierarchien
const notificationSchema = z.discriminatedUnion("channel", [
  // Email Notifications
  z.object({
    channel: z.literal("email"),
    recipient: z.string().email(),
    content: z.discriminatedUnion("type", [
      z.object({
        type: z.literal("newsletter"),
        subject: z.string(),
        template: z.string(),
        data: z.object({
          articles: z.array(z.object({
            title: z.string(),
            url: z.string().url()
          })),
          unsubscribeUrl: z.string().url()
        })
      }),
      z.object({
        type: z.literal("transactional"),
        subject: z.string(),
        template: z.string(),
        data: z.object({
          orderId: z.string(),
          customerName: z.string(),
          items: z.array(z.any())
        })
      }),
      z.object({
        type: z.literal("alert"),
        subject: z.string(),
        priority: z.enum(["low", "medium", "high", "critical"]),
        message: z.string(),
        actionUrl: z.string().url().optional()
      })
    ])
  }),

  // Push Notifications
  z.object({
    channel: z.literal("push"),
    deviceToken: z.string(),
    content: z.discriminatedUnion("platform", [
      z.object({
        platform: z.literal("ios"),
        aps: z.object({
          alert: z.object({
            title: z.string(),
            body: z.string()
          }),
          badge: z.number().optional(),
          sound: z.string().optional(),
          category: z.string().optional()
        }),
        customData: z.record(z.any()).optional()
      }),
      z.object({
        platform: z.literal("android"),
        notification: z.object({
          title: z.string(),
          body: z.string(),
          icon: z.string().optional(),
          color: z.string().regex(/^#[0-9A-F]{6}$/i).optional()
        }),
        data: z.record(z.string()).optional(),
        priority: z.enum(["normal", "high"]).default("normal")
      })
    ])
  }),

  // SMS Notifications
  z.object({
    channel: z.literal("sms"),
    phoneNumber: z.string().regex(/^\+[1-9]\d{1,14}$/),
    content: z.discriminatedUnion("provider", [
      z.object({
        provider: z.literal("twilio"),
        message: z.string().max(1600), // Twilio limit
        mediaUrl: z.string().url().optional()
      }),
      z.object({
        provider: z.literal("aws_sns"),
        message: z.string().max(140), // SMS limit
        senderName: z.string().max(11).optional()
      })
    ])
  })
]);

// Multi-level Type Safety
function sendNotification(notification: z.infer<typeof notificationSchema>) {
  switch (notification.channel) {
    case "email":
      switch (notification.content.type) {
        case "newsletter":
          // notification.content.data.articles ist verfügbar
          console.log(`Sending newsletter with ${notification.content.data.articles.length} articles`);
          break;
        case "transactional":
          // notification.content.data.orderId ist verfügbar
          console.log(`Sending order confirmation for ${notification.content.data.orderId}`);
          break;
        case "alert":
          // notification.content.priority ist verfügbar
          console.log(`Sending ${notification.content.priority} priority alert`);
          break;
      }
      break;

    case "push":
      switch (notification.content.platform) {
        case "ios":
          // notification.content.aps.alert ist verfügbar
          console.log(`Sending iOS push: ${notification.content.aps.alert.title}`);
          break;
        case "android":
          // notification.content.notification.title ist verfügbar
          console.log(`Sending Android push: ${notification.content.notification.title}`);
          break;
      }
      break;

    case "sms":
      switch (notification.content.provider) {
        case "twilio":
          // notification.content.mediaUrl ist verfügbar
          console.log(`Sending SMS via Twilio${notification.content.mediaUrl ? ' with media' : ''}`);
          break;
        case "aws_sns":
          // notification.content.senderName ist verfügbar
          console.log(`Sending SMS via AWS SNS from ${notification.content.senderName || 'default'}`);
          break;
      }
      break;
  }
}
```

---

## Performance & Error Handling

### **Performance-Optimierung**
```typescript
// ✅ Optimiert - Literal Values
const fastSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("A"), data: z.string() }),
  z.object({ type: z.literal("B"), data: z.number() })
]);

// ❌ Langsam - Enum statt Literal
const slowSchema = z.discriminatedUnion("type", [
  z.object({ type: z.enum(["A"]), data: z.string() }), // Unnötig komplex
  z.object({ type: z.enum(["B"]), data: z.number() })
]);

// ✅ Performant - Einfache Discriminator Values
const goodDiscriminator = z.discriminatedUnion("status", [
  z.object({ status: z.literal("pending") }),
  z.object({ status: z.literal("completed") })
]);
```

### **Error Handling & Debugging**
```typescript
// Detaillierte Error Messages für Discriminated Unions
const orderSchema = z.discriminatedUnion("orderType", [
  z.object({
    orderType: z.literal("digital"),
    downloadUrl: z.string().url("Invalid download URL"),
    licenseKey: z.string().min(10, "License key too short")
  }),
  z.object({
    orderType: z.literal("physical"),
    shippingAddress: z.object({
      street: z.string().min(5, "Street address too short"),
      city: z.string().min(2, "City name too short")
    }).strict() // Keine additional properties
  })
]).refine(data => {
  // Cross-variant validation
  if (data.orderType === "digital" && "shippingAddress" in data) {
    return false; // Digital orders shouldn't have shipping
  }
  return true;
}, {
  message: "Invalid field combination for order type"
});

// Error Parsing Example
function parseOrder(rawData: unknown) {
  const result = orderSchema.safeParse(rawData);

  if (!result.success) {
    // Discriminated Union spezifische Error Handling
    const errors = result.error.errors;

    // Check if discriminator itself is invalid
    const discriminatorError = errors.find(e =>
      e.path.includes("orderType") && e.code === "invalid_literal"
    );

    if (discriminatorError) {
      console.error("Invalid order type:", discriminatorError.message);
      return { error: "Unknown order type" };
    }

    // Field-specific errors within variants
    const fieldErrors = errors.filter(e => !e.path.includes("orderType"));
    console.error("Field validation errors:", fieldErrors);

    return { error: "Invalid order data", details: fieldErrors };
  }

  return { data: result.data };
}
```

---

## State Management Integration

### **Redux/NgRx Actions**
```typescript
// Actions als Discriminated Union
const appActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("USER_LOGIN_REQUEST"),
    payload: z.object({
      email: z.string().email(),
      password: z.string()
    })
  }),
  z.object({
    type: z.literal("USER_LOGIN_SUCCESS"),
    payload: z.object({
      user: z.object({
        id: z.string(),
        name: z.string(),
        email: z.string()
      }),
      token: z.string()
    })
  }),
  z.object({
    type: z.literal("USER_LOGIN_FAILURE"),
    payload: z.object({
      error: z.string(),
      code: z.number()
    })
  }),
  z.object({
    type: z.literal("PRODUCT_FETCH_SUCCESS"),
    payload: z.object({
      product: z.object({
        id: z.string(),
        name: z.string(),
        price: z.number()
      })
    })
  })
]);

// Type-safe Action Creators
type AppAction = z.infer<typeof appActionSchema>;

function createAction<T extends AppAction["type"]>(
  type: T,
  payload: Extract<AppAction, { type: T }>["payload"]
): Extract<AppAction, { type: T }> {
  return { type, payload } as Extract<AppAction, { type: T }>;
}

// Usage
const loginAction = createAction("USER_LOGIN_REQUEST", {
  email: "user@example.com",
  password: "password123"
});

// Reducer mit Type Safety
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "USER_LOGIN_SUCCESS":
      // action.payload.user ist type-safe verfügbar
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true
      };

    case "USER_LOGIN_FAILURE":
      // action.payload.error ist type-safe verfügbar
      return {
        ...state,
        error: action.payload.error,
        isAuthenticated: false
      };

    case "PRODUCT_FETCH_SUCCESS":
      // action.payload.product ist type-safe verfügbar
      return {
        ...state,
        products: {
          ...state.products,
          [action.payload.product.id]: action.payload.product
        }
      };

    default:
      return state;
  }
}
```

---

## Best Practices

### **Wann was verwenden?**

| Feature | Union | Discriminated Union |
|---------|-------|-------------------|
| **Type Safety** | Weniger präzise | Sehr präzise |
| **Performance** | Muss alle Optionen prüfen | Direkte Zuordnung über Tag |
| **Error Messages** | Unspezifisch | Spezifisch pro Variant |
| **Use Case** | Einfache Typ-Alternativen | Komplexe polymorphe Objekte |

### **Design Guidelines**

1. **Discriminator Namen**: Verwende aussagekräftige Namen (`type`, `kind`, `variant`, `category`)
2. **Literal Values**: Immer `z.literal()` für Discriminator-Werte verwenden
3. **Konsistente Struktur**: Alle Varianten sollten ähnliche Basis-Felder haben
4. **Performance**: Discriminated Unions sind deutlich schneller als normale Unions
5. **Error Messages**: Bessere Debugging-Erfahrung durch spezifische Errors pro Variante
6. **TypeScript Integration**: Perfekte Type Guards und Exhaustive Checking

### **Anti-Patterns vermeiden**

```typescript
// ❌ Schlecht: Inconsistent naming
const badSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("user_data") }),
  z.object({ type: z.literal("ProductInfo") }),
  z.object({ type: z.literal("ORDER") })
]);

// ✅ Gut: Consistent naming convention
const goodSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("user") }),
  z.object({ type: z.literal("product") }),
  z.object({ type: z.literal("order") })
]);

// ❌ Schlecht: Zu viele Varianten in einer Union
const tooManyVariants = z.discriminatedUnion("type", [
  /* 20+ variants */
]); // Schwer zu maintainen

// ✅ Gut: Hierarchische Organisation
const betterOrganization = z.discriminatedUnion("category", [
  z.object({
    category: z.literal("user"),
    data: z.discriminatedUnion("type", [
      z.object({ type: z.literal("create"), /* ... */ }),
      z.object({ type: z.literal("update"), /* ... */ })
    ])
  }),
  z.object({
    category: z.literal("product"),
    data: z.discriminatedUnion("type", [
      /* product variants */
    ])
  })
]);
```

**Best Practice**: Verwende **Discriminated Unions** für Objekte mit verschiedenen "Varianten", **Simple Unions** für primitive Alternativen!

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)