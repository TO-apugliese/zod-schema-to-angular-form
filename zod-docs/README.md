# 📚 Zod Cheatsheet & Quick Reference

**TypeScript-first Schema Validation für Angular Forms**

## 📋 Inhaltsverzeichnis

### 🚀 **Essentials**
- [Was ist Zod?](#-was-ist-zod)
- [Grundlegende Typen](#-grundlegende-typen)
- [Quick Reference - Daily Use Cases](#-quick-reference---daily-use-cases)

### 🔧 **Basis Validierungen**
- [String Validierungen](#-string-validierungen)
- [Number Validierungen](#-number-validierungen)
- [Date Validierungen](#-date-validierungen)
- [Objekte & Arrays](#️-objekte--arrays)
- [Optional & Nullable](#-optional--nullable)

### 🎪 **Form Integration**
- [Parsing & Error Handling](#-parsing--error-handling)
- [Angular Integration](#-angular-integration)

### 📖 **Erweiterte Themen** (Separate Dateien)
- [Advanced Validation](./zod-advanced-validation.md) - `.refine()`, `.transform()`, `.superRefine()`
- [Schema Composition](./zod-schema-composition.md) - Erweitern, Merging, Pick/Omit
- [Unions & Discriminated Unions](./zod-unions-discriminated.md) - Polymorphe Datenstrukturen
- [Practical Examples](./zod-practical-examples.md) - Real-World Use Cases
- [Performance & Best Practices](./zod-performance-best-practices.md) - Optimierung & Patterns

---

## 🚀 Was ist Zod?

Zod ist eine TypeScript-first Schema-Bibliothek für **Runtime-Validierung** und **automatische Type-Inference**.

**Warum Zod?**
- **Compile-Time + Runtime Safety**: TypeScript prüft zur Build-Zeit, Zod validiert zur Laufzeit
- **Single Source of Truth**: Ein Schema definiert sowohl Types als auch Validierungsregeln
- **Zero Dependencies**: Leichtgewichtig und performant
- **Fehlermeldungen**: Strukturierte, anpassbare Validierungsfehler

**Grundkonzept:**
```typescript
import { z } from 'zod';

// 1. Schema definieren (definiert Struktur + Validierungsregeln)
const UserSchema = z.object({
  name: z.string(),
  age: z.number()
});

// 2. TypeScript Type automatisch ableiten
type User = z.infer<typeof UserSchema>; // { name: string, age: number }

// 3. Zur Laufzeit validieren
const result = UserSchema.parse({ name: "John", age: 30 }); // ✅ Gibt User zurück
const invalid = UserSchema.parse({ name: "John", age: "30" }); // ❌ Wirft ZodError
```

**Der Vorteil**: Kein doppelter Code mehr! Ein Schema ersetzt sowohl TypeScript Interfaces als auch manuelle Validierungslogik.

---

## 📋 Grundlegende Typen

**Primitive Typen** sind die Bausteine aller Zod-Schemas:

```typescript
// JavaScript Primitive
const stringSchema = z.string();    // string
const numberSchema = z.number();    // number
const booleanSchema = z.boolean();  // boolean
const dateSchema = z.date();        // Date object
const bigintSchema = z.bigint();    // bigint

// Spezielle TypeScript Typen
const undefinedSchema = z.undefined(); // undefined
const nullSchema = z.null();           // null
const anySchema = z.any();             // any (nicht empfohlen)
const unknownSchema = z.unknown();     // unknown (sicherer als any)

// Literale & Enums - Für exakte Werte
const literalSchema = z.literal("hello");        // Nur der String "hello"
const enumSchema = z.enum(["A", "B", "C"]);     // Union: "A" | "B" | "C"
const roleSchema = z.enum(["admin", "user", "guest"]);

// Native TypeScript Enums
enum Color { RED, GREEN, BLUE }
const nativeEnumSchema = z.nativeEnum(Color);    // Verwendet bestehende TS Enum
```

**Tipp**: Verwende `z.unknown()` statt `z.any()` für unbekannte Daten - es ist type-safe!

---

## ⚡ Quick Reference - Daily Use Cases

**Die wichtigsten Patterns für das tägliche Arbeiten:**

```typescript
// 🔸 Basis Form Schema
const userSchema = z.object({
  name: z.string().min(2, "Name zu kurz"),
  email: z.string().email("Ungültige E-Mail"),
  age: z.number().min(18, "Mindestens 18 Jahre")
});

// 🔸 API Response
const apiSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z.string().optional()
});

// 🔸 String zu Number
const stringToNumber = z.string()
  .regex(/^\d+$/, "Nur Zahlen")
  .transform(str => parseInt(str, 10));

// 🔸 Optional mit Default
const configSchema = z.object({
  port: z.number().default(3000),
  host: z.string().default("localhost"),
  debug: z.boolean().optional()
});

// 🔸 Array Validation
const tagsSchema = z.array(z.string())
  .min(1, "Mindestens ein Tag")
  .max(5, "Maximal 5 Tags");

// 🔸 Date Validation
const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format: YYYY-MM-DD")
  .refine(date => !isNaN(Date.parse(date)), "Ungültiges Datum");

// 🔸 Error Handling
const result = schema.safeParse(data);
if (!result.success) {
  console.error("Errors:", result.error.errors);
} else {
  console.log("Valid:", result.data);
}
```

**Häufige Kombinationen:**
- **E-Mail + Normalisierung**: `z.string().email().trim().toLowerCase()`
- **Passwort**: `z.string().min(8).regex(/^(?=.*[A-Za-z])(?=.*\d)/)`
- **Deutsche PLZ**: `z.string().regex(/^\d{5}$/)`
- **UUID**: `z.string().uuid()`
- **Positive Number**: `z.number().positive()`

---

## 🔧 String Validierungen

**Strings** sind der häufigste Datentyp in Formularen:

### **Längen-Validierungen**
```typescript
const nameSchema = z.string()
  .min(2, "Name muss mindestens 2 Zeichen haben")    // Mindestlänge
  .max(50, "Name darf maximal 50 Zeichen haben")     // Maximallänge
  .length(10, "Muss genau 10 Zeichen haben");        // Exakte Länge

// Leerer String vs. undefined unterscheiden
const optionalString = z.string().optional();        // string | undefined
const emptyOrString = z.string().min(1);             // Mindestens 1 Zeichen (nicht leer)
```

### **Format-Validierungen (Eingebaut)**
```typescript
const userSchema = z.object({
  email: z.string().email("Gültige E-Mail erforderlich"),           // RFC 5322 compliant
  website: z.string().url("Gültige URL erforderlich"),             // http(s):// URLs
  userId: z.string().uuid("Gültige UUID erforderlich"),            // UUID v4 Format
  created: z.string().datetime("ISO DateTime erforderlich"),        // ISO 8601: 2023-01-01T00:00:00Z
  ip: z.string().ip("Gültige IP-Adresse erforderlich")             // IPv4 oder IPv6
});
```

### **Pattern-Matching (Regex)**
```typescript
// Custom Regex für spezielle Anforderungen
const usernameSchema = z.string()
  .regex(/^[a-zA-Z0-9_]+$/, "Nur Buchstaben, Zahlen und Unterstriche")
  .min(3)
  .max(20);

const phoneSchema = z.string()
  .regex(/^\+?[1-9]\d{1,14}$/, "Gültige Telefonnummer im internationalen Format");

// Deutsche Postleitzahl
const plzSchema = z.string()
  .regex(/^\d{5}$/, "Deutsche PLZ: genau 5 Ziffern");
```

### **String-Positionen prüfen**
```typescript
const apiKeySchema = z.string()
  .startsWith("sk_", "API Key muss mit 'sk_' beginnen")
  .length(32, "API Key muss 32 Zeichen lang sein");

const fileSchema = z.string()
  .endsWith(".pdf", "Nur PDF-Dateien erlaubt");
```

### **Automatische Transformationen**
```typescript
// Diese Methoden ändern den String während der Validierung
const cleanedInputSchema = z.string()
  .trim()                    // " hello " → "hello"
  .toLowerCase()             // "HELLO" → "hello"
  .toUpperCase();            // "hello" → "HELLO"

// Beispiel: E-Mail normalisieren
const emailSchema = z.string()
  .email("Gültige E-Mail erforderlich")
  .trim()
  .toLowerCase();           // " JoHn@Example.COM " → "john@example.com"
```

---

## 🔢 Number Validierungen

**Zahlen** benötigen oft Bereichs- und Typ-Validierungen:

### **Bereichs-Validierungen**
```typescript
// Grundlegende Min/Max Checks
const priceSchema = z.number()
  .min(0, "Preis kann nicht negativ sein")           // >= 0
  .max(9999.99, "Preis darf 9999.99€ nicht überschreiten"); // <= 9999.99

// Praktisches Beispiel: Bewertungssystem
const ratingSchema = z.number()
  .min(1, "Bewertung muss mindestens 1 sein")
  .max(5, "Bewertung darf maximal 5 sein")
  .int("Bewertung muss eine ganze Zahl sein");
```

### **Vorzeichen-Validierungen**
```typescript
const balanceSchema = z.number()
  .positive("Kontostand muss positiv sein");          // > 0

const quantitySchema = z.number()
  .nonnegative("Menge kann nicht negativ sein");      // >= 0 (inkl. 0!)

const temperatureSchema = z.number()
  .nonpositive("Temperatur unter Gefrierpunkt");      // <= 0
```

### **Integer vs. Float**
```typescript
// Ganze Zahlen erzwingen
const userIdSchema = z.number()
  .int("Benutzer-ID muss eine ganze Zahl sein")      // Keine Dezimalstellen
  .positive("ID muss positiv sein");

// JavaScript Number Safety
const bigNumberSchema = z.number()
  .safe("Zahl zu groß für JavaScript")               // -2^53 bis 2^53
  .finite("Unendliche Werte nicht erlaubt");         // Keine Infinity/-Infinity

// Vielfache prüfen
const evenSchema = z.number()
  .multipleOf(2, "Muss gerade sein");                 // Teilbar durch 2
```

### **String zu Number Konvertierung**
```typescript
// HTML Input liefert Strings
const stringToNumberSchema = z.string()
  .regex(/^\d+$/, "Nur Zahlen erlaubt")
  .transform(str => parseInt(str, 10))               // String → Number
  .pipe(z.number().min(1).max(100));                // Dann Number validieren

// Oder mit coerce (automatische Konvertierung)
const coercedNumberSchema = z.coerce.number()       // Versucht automatisch zu konvertieren
  .min(0)
  .max(100);
```

---

## 📅 Date Validierungen

**Datum-Validierung** ist komplex, da Dates als JavaScript `Date` Objects oder als Strings vorliegen können:

### **Native Date Objects**
```typescript
// Direkte Date-Validierung
const appointmentSchema = z.date()
  .min(new Date("2000-01-01"), "Frühestes Datum: 2000-01-01")
  .max(new Date(), "Datum kann nicht in der Zukunft liegen");

// Relative Datums-Validierung
const futureEventSchema = z.date()
  .min(new Date(), "Event muss in der Zukunft liegen")
  .max(
    new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // +1 Jahr
    "Event darf nicht mehr als 1 Jahr in der Zukunft liegen"
  );
```

### **String-Dates (häufigster Fall)**
```typescript
// ISO 8601 DateTime Strings (empfohlen für APIs)
const isoDateSchema = z.string()
  .datetime("Muss ISO 8601 Format sein")              // "2023-12-31T23:59:59Z"
  .transform(str => new Date(str));

// Date-only Strings (YYYY-MM-DD)
const dateOnlySchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format: YYYY-MM-DD")
  .refine(dateStr => {
    const date = new Date(dateStr + 'T00:00:00Z');    // UTC midnight
    return !isNaN(date.getTime());
  }, "Ungültiges Datum");

// Deutsche Datum-Formate (DD.MM.YYYY)
const germanDateSchema = z.string()
  .regex(/^\d{2}\.\d{2}\.\d{4}$/, "Format: DD.MM.YYYY")
  .transform(dateStr => {
    const [day, month, year] = dateStr.split('.');
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  })
  .refine(date => !isNaN(date.getTime()), "Ungültiges Datum");
```

### **Praktische Date-Validierungen**
```typescript
// Geburtsdatum (Vergangenheit, realistischer Bereich)
const birthDateSchema = z.string()
  .refine(dateStr => !isNaN(Date.parse(dateStr)), "Ungültiges Datum")
  .transform(str => new Date(str))
  .refine(date => {
    const now = new Date();
    const hundredYearsAgo = new Date(now.getFullYear() - 100, 0, 1);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return date >= hundredYearsAgo && date <= today;
  }, "Geburtsdatum muss zwischen 100 Jahren und heute liegen");

// Arbeitszeiten (nur Werktage)
const workDaySchema = z.date()
  .refine(date => {
    const dayOfWeek = date.getDay();
    return dayOfWeek >= 1 && dayOfWeek <= 5;          // Mo-Fr (0 = Sonntag)
  }, "Nur Werktage (Mo-Fr) erlaubt");
```

---

## 🏗️ Objekte & Arrays

**Objekte und Arrays** sind die Grundbausteine komplexer Datenstrukturen:

### **Objekt Validierung**
```typescript
// Basis Objekt
const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email()
});

// Nested Objects
const userWithAddressSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.object({
    street: z.string(),
    city: z.string(),
    postalCode: z.string(),
    country: z.string()
  }),
  contact: z.object({
    email: z.string().email(),
    phone: z.string().optional()
  })
});

// Strict Mode (keine additional properties)
const strictSchema = z.object({
  name: z.string(),
  age: z.number()
}).strict(); // Wirft Error wenn zusätzliche Felder vorhanden sind

// PassThrough Mode (zusätzliche Properties behalten)
const passThroughSchema = z.object({
  name: z.string(),
  age: z.number()
}).passthrough(); // Zusätzliche Felder werden beibehalten
```

### **Array Validierung**
```typescript
// String Array
const tagsSchema = z.array(z.string())
  .min(1, "Mindestens ein Tag erforderlich")
  .max(10, "Maximal 10 Tags erlaubt")
  .nonempty("Array darf nicht leer sein");

// Number Array mit Constraints
const scoresSchema = z.array(z.number().min(0).max(100))
  .length(5, "Genau 5 Werte erforderlich");

// Object Array
const usersSchema = z.array(z.object({
  id: z.string(),
  name: z.string(),
  isActive: z.boolean()
})).min(1, "Mindestens ein User erforderlich");
```

### **Tuple (Fixed-Length Arrays)**
```typescript
// Coordinates (genau 2 Elemente)
const coordinatesSchema = z.tuple([z.number(), z.number()]);

// RGB Color (genau 3 Elemente)
const rgbSchema = z.tuple([
  z.number().min(0).max(255), // Red
  z.number().min(0).max(255), // Green
  z.number().min(0).max(255)  // Blue
]);
```

### **Record (Key-Value Maps)**
```typescript
// Basic Record (string keys)
const configSchema = z.record(z.string(), z.any());
// { [key: string]: any }

// Typed Record
const userRolesSchema = z.record(z.string(), z.enum(["admin", "user", "guest"]));
// { [key: string]: "admin" | "user" | "guest" }
```

---

## 🔄 Optional & Nullable

**Optional und Nullable** Felder sind essentiell für flexible Schemas:

### **Grundlegende Unterschiede**
```typescript
// Required Field (Standard)
const required = z.string(); // string

// Optional Field (kann undefined sein)
const optional = z.string().optional(); // string | undefined

// Nullable Field (kann null sein)
const nullable = z.string().nullable(); // string | null

// Nullish Field (kann null ODER undefined sein)
const nullish = z.string().nullish(); // string | null | undefined

// Mit Default Value
const withDefault = z.string().default("default"); // string (nie undefined)

// Optional mit Default
const optionalWithDefault = z.string().optional().default("default"); // string
```

### **Optional in Objekten**
```typescript
// Mixed Required/Optional Fields
const userSchema = z.object({
  id: z.string(),                    // Required
  name: z.string(),                  // Required
  email: z.string().email(),         // Required
  phone: z.string().optional(),      // Optional
  bio: z.string().nullable(),        // Kann null sein
  avatar: z.string().nullish(),      // Kann null oder undefined sein
  settings: z.object({
    theme: z.enum(["light", "dark"]).default("light"),
    notifications: z.boolean().default(true)
  }).optional() // Ganzes Objekt optional
});

// Partial - Macht alle Felder optional
const partialUserSchema = userSchema.partial();
// Alle Felder werden zu optional
```

### **Default Values**
```typescript
// Simple Defaults
const configSchema = z.object({
  host: z.string().default("localhost"),
  port: z.number().default(3000),
  ssl: z.boolean().default(false),
  timeout: z.number().default(5000)
});

// Function Defaults (werden bei jedem Parse aufgerufen)
const timestampSchema = z.object({
  createdAt: z.date().default(() => new Date()),
  id: z.string().default(() => crypto.randomUUID())
});
```

**Wichtige Unterschiede:**

| Typ | TypeScript Type | Wann verwenden? |
|-----|-----------------|-|
| `required` | `string` | Feld ist immer erforderlich |
| `optional()` | `string \| undefined` | Feld kann weggelassen werden |
| `nullable()` | `string \| null` | Feld ist immer da, kann aber null sein |
| `nullish()` | `string \| null \| undefined` | Feld kann fehlen oder explizit null sein |
| `default(value)` | `string` | Feld bekommt Default wenn nicht angegeben |

---

## 🎪 Parsing & Error Handling

```typescript
const schema = z.object({
  name: z.string(),
  age: z.number()
});

// Parse - Wirft Error bei Fehler
try {
  const result = schema.parse({ name: "John", age: 30 });
  console.log(result); // { name: "John", age: 30 }
} catch (error) {
  console.error("Validation failed:", error);
}

// SafeParse - Returned Result Object
const result = schema.safeParse({ name: "John", age: "not-a-number" });

if (result.success) {
  console.log("Valid:", result.data);
} else {
  console.log("Errors:", result.error.errors);
  // [
  //   {
  //     code: "invalid_type",
  //     expected: "number",
  //     received: "string",
  //     path: ["age"],
  //     message: "Expected number, received string"
  //   }
  // ]
}

// Custom Error Messages
const customSchema = z.object({
  email: z.string().email("Bitte geben Sie eine gültige E-Mail-Adresse ein"),
  age: z.number({
    required_error: "Alter ist erforderlich",
    invalid_type_error: "Alter muss eine Zahl sein"
  }).min(18, "Sie müssen mindestens 18 Jahre alt sein")
});
```

---

## 🔗 Angular Integration

Siehe die aktuelle Implementierung in `src/app/services/channel-model.service.ts` für ein vollständiges Beispiel:

### **ChannelModelService Usage**
```typescript
// 1. App Config Setup
import { channelModelProvider } from '../providers/channel-model.provider';

export const appConfig: ApplicationConfig = {
  providers: [
    ...channelModelProvider({ publicSchema: UserFormSchema })
  ]
};

// 2. Component mit DI
import { PUBLIC_MODEL_TOKEN } from '../providers/channel-model.provider';

export class UserFormComponent {
  userForm: UserFormGroup = inject(PUBLIC_MODEL_TOKEN);

  // Standard Angular Validation
  onSubmit(): void {
    if (this.userForm.valid) {
      const data: PublicForm = this.userForm.getRawValue();
      console.log('Valid data:', data);
    } else {
      this.userForm.markAllAsTouched(); // Zeige alle Fehler
    }
  }

  // Field Errors direkt über FormControl API
  hasError(field: string): boolean {
    const control = this.userForm.get(field);
    return control ? control.invalid && control.touched : false;
  }

  getErrors(field: string): string[] {
    const control = this.userForm.get(field);
    if (!control?.errors) return [];

    const errors: string[] = [];
    if (control.errors['required']) errors.push('This field is required');
    if (control.errors['zodValidation']) errors.push(control.errors['zodValidation'].message);

    return errors;
  }

  // Type-safe Form Access
  get firstName() { return this.userForm.controls.firstName; }  // FormControl<string>
  get address() { return this.userForm.controls.address; }      // FormGroup<AddressControls>
}
```

### **Verfügbare Channels**
```typescript
enum Channel {
  LOGIN = 'login-channel',
  PUBLIC = 'public-channel',
  AGENT = 'agent-channel',
  USER_REGISTRATION = 'user-registration-channel',
  SUPPORT = 'support-channel'
}
```

### **Template Usage**
```html
<form [formGroup]="userForm" (ngSubmit)="onSubmit()">
  <div>
    <label for="email">Email</label>
    <input id="email" formControlName="email" type="email">

    <!-- Error Display -->
    <div *ngIf="hasError('email')" class="error">
      <div *ngFor="let error of getErrors('email')">{{ error }}</div>
    </div>
  </div>

  <button type="submit" [disabled]="!userForm.valid">Submit</button>
</form>
```

---

## 🎯 Performance Tipps

1. **Schemas cachen**: Erstelle Schemas einmal, nicht bei jeder Validierung
2. **SafeParse verwenden**: Für bessere Error Handling ohne try-catch
3. **Transform sparsam**: Nur wenn wirklich nötig, kann Performance kosten
4. **Lazy Schemas**: Für rekursive oder sehr große Schemas

```typescript
// Lazy für rekursive Schemas
const categorySchema: z.ZodSchema<Category> = z.lazy(() => z.object({
  id: z.string(),
  name: z.string(),
  children: z.array(categorySchema).optional()
}));

// Schema Wiederverwendung
const emailSchema = z.string().email().transform(s => s.toLowerCase());

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8)
});
```

---

**💡 Fazit**: Dieser Cheatsheet deckt 90% der täglichen Zod-Verwendung ab. Für komplexe Scenarios siehe die [Advanced Documentation](./zod-advanced-validation.md)!
