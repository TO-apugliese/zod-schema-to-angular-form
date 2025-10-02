# 🔧 Advanced Zod Validation

**Erweiterte Validierungstechniken für komplexe Business Logic**

## 📋 Inhaltsverzeichnis

- [.refine() - Custom Validation](#refine---custom-validation)
- [.transform() - Daten Transformation](#transform---daten-transformation)
- [.superRefine() - Erweiterte Validation](#superrefine---erweiterte-validation)
- [Conditional Validation Patterns](#conditional-validation-patterns)
- [Async Validation](#async-validation)
- [Performance Considerations](#performance-considerations)

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)

---

## .refine() - Custom Validation

**Das Herzstück für komplexe Validierungslogik!**

`.refine()` ermöglicht **custom Validierungslogik** die über die eingebauten Validierungen hinausgeht. Es ist das **mächtigste Tool** in Zod für Business-Rules.

### **Grundlegendes Konzept**
```typescript
// .refine() nimmt eine Funktion die true/false zurückgibt
const schema = z.string()
  .refine(
    (value) => value.length >= 8,           // Validation-Funktion
    {
      message: "Mindestens 8 Zeichen"      // Error-Message
    }
  );

// Mehrere .refine() können gekettet werden
const passwordSchema = z.string()
  .min(1, "Passwort erforderlich")
  .refine(pw => /[A-Z]/.test(pw), "Mindestens ein Großbuchstabe")
  .refine(pw => /[0-9]/.test(pw), "Mindestens eine Zahl")
  .refine(pw => pw.length >= 8, "Mindestens 8 Zeichen");
```

### **Cross-Field Validation (Felder vergleichen)**
```typescript
// Passwort-Bestätigung (häufigster Use-Case)
const registrationSchema = z.object({
  password: z.string().min(8),
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwörter stimmen nicht überein",
  path: ["confirmPassword"]  // ← WICHTIG: Bestimmt welches Feld den Fehler bekommt
});

// Start/End-Datum vergleichen
const eventSchema = z.object({
  startDate: z.date(),
  endDate: z.date()
}).refine(data => data.endDate > data.startDate, {
  message: "End-Datum muss nach Start-Datum liegen",
  path: ["endDate"]
});

// Preis-Range Validation
const productSchema = z.object({
  minPrice: z.number().min(0),
  maxPrice: z.number().min(0)
}).refine(data => data.maxPrice >= data.minPrice, {
  message: "Max-Preis muss >= Min-Preis sein",
  path: ["maxPrice"]
});
```

### **Conditional Validation**
```typescript
// Business-Rule: Entweder Firmenname ODER Vor+Nachname
const userFormSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  company: z.string().optional()
}).refine((data) => {
  // Business-Rule: Entweder Firmenname ODER Vor+Nachname
  if (data.company && data.company.trim().length > 0) {
    return true; // Firma vorhanden → Namen sind optional
  }
  // Keine Firma → Beide Namen erforderlich
  return data.firstName.trim().length > 0 && data.lastName.trim().length > 0;
}, {
  message: "Vor- und Nachname sind erforderlich wenn kein Firmenname angegeben",
  path: ["lastName"]
});

// Altersgruppen-spezifische Validierung
const userSchema = z.object({
  age: z.number().min(0),
  parentalConsent: z.boolean().optional(),
  driversLicense: z.string().optional()
}).refine((data) => {
  if (data.age < 18) {
    return data.parentalConsent === true; // Unter 18 → Eltern-Zustimmung nötig
  }
  return true;
}, {
  message: "Nutzer unter 18 benötigen Eltern-Zustimmung",
  path: ["parentalConsent"]
}).refine((data) => {
  if (data.age < 16 && data.driversLicense) {
    return false; // Unter 16 → Kein Führerschein möglich
  }
  return true;
}, {
  message: "Führerschein erst ab 16 Jahren",
  path: ["driversLicense"]
});
```

### **Komplexe Business Logic**
```typescript
// E-Commerce: Rabatt-System mit verschiedenen Regeln
const orderSchema = z.object({
  items: z.array(z.object({
    price: z.number(),
    quantity: z.number(),
    category: z.enum(["electronics", "clothing", "books"])
  })),
  discount: z.number().min(0).max(100),
  customerType: z.enum(["regular", "premium", "vip"]),
  couponCode: z.string().optional()
}).refine((data) => {
  // Regel 1: Max Rabatt je nach Kundentyp
  const maxDiscountByType = {
    regular: 10,
    premium: 20,
    vip: 50
  };

  if (data.discount > maxDiscountByType[data.customerType]) {
    return false;
  }

  // Regel 2: Bestimmte Kategorien haben niedrigere Rabatte
  const electronicsCount = data.items
    .filter(item => item.category === "electronics")
    .reduce((sum, item) => sum + item.quantity, 0);

  if (electronicsCount > 0 && data.discount > 15) {
    return false; // Max 15% auf Elektronik
  }

  return true;
}, {
  message: "Rabatt überschreitet erlaubtes Maximum für diesen Warenkorb",
  path: ["discount"]
}).refine((data) => {
  // Regel 3: Mindestbestellwert für Rabatte
  const total = data.items.reduce((sum, item) =>
    sum + (item.price * item.quantity), 0
  );

  if (data.discount > 0 && total < 50) {
    return false; // Rabatt nur ab 50€
  }

  return true;
}, {
  message: "Rabatt nur bei Bestellungen ab 50€",
  path: ["discount"]
});
```

---

## .transform() - Daten Transformation

**`.transform()`** wandelt Daten **während der Validation** um. Anders als `.refine()` (das nur prüft) ändert `.transform()` tatsächlich die Daten.

### **Grundlegendes Konzept**
```typescript
// .transform() nimmt den Input und gibt transformed Output zurück
const schema = z.string()
  .transform(str => str.toLowerCase()); // string → string (aber lowercase)

// Der Type ändert sich entsprechend
const stringToNumber = z.string()
  .transform(str => parseInt(str, 10)); // string → number

// Validierung VOR Transformation
const safeTransform = z.string()
  .min(1, "String required")           // Erst validieren
  .transform(str => parseInt(str, 10)) // Dann transformieren
  .refine(num => num > 0, "Must be positive"); // Nach Transformation wieder validieren
```

### **Type Conversions (Häufigster Use-Case)**
```typescript
// String → Number (Form-Inputs sind immer Strings)
const ageFromInputSchema = z.string()
  .regex(/^\d+$/, "Nur Zahlen erlaubt")
  .transform(str => parseInt(str, 10))
  .refine(age => age >= 18, "Mindestens 18 Jahre");

// String → Date
const dateFromStringSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format: YYYY-MM-DD")
  .transform(dateStr => new Date(dateStr + 'T00:00:00Z'))
  .refine(date => !isNaN(date.getTime()), "Ungültiges Datum");

// String → Boolean (Checkbox-Werte: "true"/"false")
const checkboxSchema = z.string()
  .transform(str => str === 'true')    // "true" → true, alles andere → false
  .refine(bool => typeof bool === 'boolean');

// JSON String → Object
const jsonSchema = z.string()
  .transform(str => {
    try {
      return JSON.parse(str);
    } catch {
      throw new Error("Ungültiges JSON");
    }
  })
  .pipe(z.object({ name: z.string() })); // Dann als Object validieren
```

### **Data Cleaning & Normalization**
```typescript
// String normalisieren
const nameSchema = z.string()
  .transform(str => str.trim())                    // Leerzeichen entfernen
  .transform(str => str.toLowerCase())             // Kleinschreibung
  .transform(str => str.charAt(0).toUpperCase() + str.slice(1)); // Erster Buchstabe groß

// E-Mail normalisieren (häufiger Use-Case)
const emailNormalizeSchema = z.string()
  .email("Gültige E-Mail erforderlich")
  .transform(email => email.trim().toLowerCase())
  .transform(email => {
    // Gmail ignoriert Punkte vor @
    if (email.includes('@gmail.com')) {
      const [local, domain] = email.split('@');
      return local.replace(/\./g, '') + '@' + domain;
    }
    return email;
  });

// Telefonnummer formatieren
const phoneSchema = z.string()
  .regex(/^[\d\s\-\+\(\)]+$/, "Ungültige Zeichen in Telefonnummer")
  .transform(phone => phone.replace(/[\s\-\(\)]/g, '')) // Alle Formatierung entfernen
  .transform(phone => {
    // Internationale Formatierung
    if (phone.startsWith('0') && phone.length === 11) {
      return '+49' + phone.slice(1); // Deutsche Nummer
    }
    return phone;
  });
```

### **Object Transformation**
```typescript
// Input-Objekt in finales Format transformieren
const userRegistrationSchema = z.object({
  firstName: z.string().trim(),
  lastName: z.string().trim(),
  birthYear: z.string().regex(/^\d{4}$/)
}).transform(data => ({
  // Computed Properties hinzufügen
  ...data,
  fullName: `${data.firstName} ${data.lastName}`,
  birthYear: parseInt(data.birthYear, 10),
  age: new Date().getFullYear() - parseInt(data.birthYear, 10),
  createdAt: new Date().toISOString()
}));

// API Response transformieren
const apiUserSchema = z.object({
  id: z.string(),
  first_name: z.string(), // snake_case API
  last_name: z.string(),
  created_at: z.string()
}).transform(data => ({
  // camelCase für Frontend
  id: data.id,
  firstName: data.first_name,
  lastName: data.last_name,
  createdAt: new Date(data.created_at)
}));
```

### **Error Handling in Transforms**
```typescript
// Transform kann Errors werfen
const safeJsonSchema = z.string()
  .transform((str, ctx) => {
    try {
      return JSON.parse(str);
    } catch (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ungültiges JSON Format"
      });
      return z.NEVER; // Stoppt weitere Verarbeitung
    }
  });

// Conditional Transform
const conditionalSchema = z.object({
  type: z.enum(['user', 'admin']),
  data: z.string()
}).transform((obj, ctx) => {
  if (obj.type === 'admin') {
    // Admin data sollte JSON sein
    try {
      return {
        ...obj,
        data: JSON.parse(obj.data)
      };
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Admin data muss gültiges JSON sein",
        path: ['data']
      });
      return z.NEVER;
    }
  }

  // User data bleibt String
  return obj;
});
```

**Wichtige Hinweise zu .transform():**
- **Reihenfolge**: Validation → Transform → weitere Validation
- **Type Changes**: Der TypeScript-Typ ändert sich nach .transform()
- **Performance**: Transformations werden bei jeder Validation ausgeführt
- **Immutability**: Transform sollte keine Seiteneffekte haben

---

## .superRefine() - Erweiterte Validation

**`.superRefine()`** ist die **mächtigste Validation-Method** in Zod. Im Gegensatz zu `.refine()` (das nur true/false zurückgibt) kann `.superRefine()` **multiple spezifische Errors** für verschiedene Felder hinzufügen.

### **Wann .superRefine() statt .refine() verwenden?**
- **Multiple Errors**: Wenn mehrere Felder gleichzeitig Fehler haben können
- **Komplexe Error Logic**: Wenn verschiedene Validierungen verschiedene Fehlermeldungen brauchen
- **Conditional Errors**: Wenn je nach Kontext andere Fehler auftreten
- **Field-spezifische Errors**: Wenn Errors auf bestimmte Felder zeigen sollen

### **Grundlegendes Konzept**
```typescript
const schema = z.object({
  email: z.string(),
  password: z.string()
}).superRefine((data, ctx) => {
  // ctx = Context für Error-Management

  // Mehrere separate Validierungen
  if (!data.email.includes('@')) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "E-Mail muss @ enthalten",
      path: ["email"] // Error auf email-Feld
    });
  }

  if (data.password.length < 8) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Passwort zu kurz",
      path: ["password"] // Error auf password-Feld
    });
  }

  // Beide Errors werden gleichzeitig angezeigt!
});
```

### **Complex Cross-Field Validation**
```typescript
const registrationSchema = z.object({
  password: z.string(),
  confirmPassword: z.string(),
  age: z.number(),
  parentEmail: z.string().optional(),
  newsletter: z.boolean()
}).superRefine((data, ctx) => {
  // 1. Passwort-Bestätigung
  if (data.password !== data.confirmPassword) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Passwörter stimmen nicht überein",
      path: ["confirmPassword"]
    });
  }

  // 2. Altersabhängige Validierung
  if (data.age < 18) {
    // Unter 18: Eltern-E-Mail erforderlich
    if (!data.parentEmail || !data.parentEmail.includes('@')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Eltern-E-Mail erforderlich für Nutzer unter 18",
        path: ["parentEmail"]
      });
    }

    // Unter 18: Längeres Passwort erforderlich
    if (data.password.length < 12) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nutzer unter 18 benötigen mindestens 12-Zeichen Passwort",
        path: ["password"]
      });
    }
  }

  // 3. Newsletter nur für erwachsene ohne Eltern-E-Mail
  if (data.newsletter && data.age < 16) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Newsletter-Anmeldung erst ab 16 Jahren",
      path: ["newsletter"]
    });
  }
});
```

### **Conditional Error Messages**
```typescript
const dynamicValidationSchema = z.object({
  userType: z.enum(['student', 'teacher', 'admin']),
  age: z.number(),
  permissions: z.array(z.string()),
  department: z.string().optional()
}).superRefine((data, ctx) => {
  // Verschiedene Rules je nach userType
  switch (data.userType) {
    case 'student':
      if (data.age < 16) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Schüler müssen mindestens 16 Jahre alt sein",
          path: ["age"]
        });
      }
      if (data.permissions.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Schüler können keine speziellen Berechtigungen haben",
          path: ["permissions"]
        });
      }
      break;

    case 'teacher':
      if (data.age < 22) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Lehrer müssen mindestens 22 Jahre alt sein",
          path: ["age"]
        });
      }
      if (!data.department) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Lehrer müssen einer Abteilung zugeordnet sein",
          path: ["department"]
        });
      }
      break;

    case 'admin':
      if (data.permissions.length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Administratoren benötigen mindestens 3 Berechtigungen",
          path: ["permissions"]
        });
      }
      break;
  }
});
```

**Wichtige Unterschiede .refine() vs .superRefine():**

| Feature | .refine() | .superRefine() |
|---------|-----------|----------------|
| **Return Type** | `boolean` | `void` (über ctx.addIssue()) |
| **Multiple Errors** | ❌ Nur ein Error | ✅ Beliebig viele Errors |
| **Error Targeting** | Ein path pro .refine() | Verschiedene paths pro Issue |
| **Performance** | Schneller | Etwas langsamer |
| **Use Case** | Simple true/false Checks | Komplexe Business Logic |

---

## Conditional Validation Patterns

### **Email oder Phone erforderlich**
```typescript
const contactSchema = z.object({
  name: z.string(),
  email: z.string().email().optional(),
  phone: z.string().optional()
}).refine(
  data => data.email || data.phone,
  {
    message: "Entweder E-Mail oder Telefon ist erforderlich",
    path: ["email"] // Error wird auf email-Feld angezeigt
  }
);
```

### **Conditional Required Fields**
```typescript
const businessUserSchema = z.object({
  type: z.enum(["personal", "business"]),
  name: z.string(),
  email: z.string().email(),

  // Conditional Fields
  companyName: z.string().optional(),
  taxId: z.string().optional()
}).refine(data => {
  if (data.type === "business") {
    return data.companyName && data.taxId;
  }
  return true; // Personal users don't need these fields
}, {
  message: "Business users require company name and tax ID",
  path: ["companyName"]
});
```

---

## Async Validation

### **Username Availability Check**
```typescript
const usernameSchema = z.string()
  .min(3)
  .refine(async (username) => {
    // Echter API-Call zum Server
    const response = await fetch(`/api/check-username/${username}`);
    const { available } = await response.json();
    return available;
  }, {
    message: "Benutzername bereits vergeben"
  });

// Usage mit async/await
const result = await usernameSchema.safeParseAsync("john_doe");
```

### **E-Mail Domain Validation**
```typescript
const emailSchema = z.string()
  .email()
  .refine(async (email) => {
    const domain = email.split('@')[1];
    const allowedDomains = await fetchAllowedDomains(); // API Call
    return allowedDomains.includes(domain);
  }, {
    message: "E-Mail Domain nicht erlaubt"
  });
```

---

## Performance Considerations

### **Best Practices für .refine()**
- **Performance**: Async refines sind langsam - nur wenn nötig verwenden
- **Error Paths**: Immer `path` angeben für spezifische Field-Errors
- **Reihenfolge**: Basis-Validierungen zuerst, dann .refine()
- **Readability**: Komplexe Logic in separate Funktionen auslagern

### **Optimierung von Validation Chains**
```typescript
// ✅ Gut: Schnelle Checks zuerst
const optimizedSchema = z.string()
  .min(1, "Required")           // Schnell
  .max(100, "Too long")         // Schnell
  .email("Invalid email")       // Mittel
  .refine(                      // Langsam (custom logic)
    email => checkCustomLogic(email),
    "Custom validation failed"
  );

// ❌ Schlecht: Langsame Checks zuerst
const badSchema = z.string()
  .refine(email => expensiveCheck(email)) // Wird auch bei leeren Strings ausgeführt
  .min(1, "Required");
```

← [Zurück zum Hauptcheatsheet](../ZOD_CHEATSHEET.md)