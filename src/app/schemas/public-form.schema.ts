import { z } from 'zod';
import { FormControlsOf, TypedFormGroup } from '../types/form-control.types';

export const PublicFormSchema = z.object({
  firstName: z
    .string()
    .min(1, 'First name is required')
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must not exceed 50 characters')
    .regex(/^[a-zA-ZÄÖÜäöüß\s-]+$/, 'First name can only contain letters, spaces, and hyphens'),

  lastName: z
    .string()
    .max(50, 'Last name must not exceed 50 characters')
    .regex(/^[a-zA-ZÄÖÜäöüß\s-]*$/, 'Last name can only contain letters, spaces, and hyphens')
    .optional(), // Explicitly optional field

  birthDate: z
    .string()
    .min(1, 'Birth date is required')
    .refine(
      (date) => {
        const parsedDate = new Date(date);
        return !isNaN(parsedDate.getTime());
      },
      { message: 'Please enter a valid date' }
    )
    .refine(
      (date) => {
        const parsedDate = new Date(date);
        const today = new Date();
        const hundredYearsAgo = new Date(today.getFullYear() - 100, today.getMonth(), today.getDate());
        return parsedDate >= hundredYearsAgo && parsedDate <= today;
      },
      { message: 'Birth date must be between 100 years ago and today' }
    ),

  address: z.object({
    street: z
      .string()
      .min(1, 'Street address is required')
      .min(5, 'Street address must be at least 5 characters')
      .max(100, 'Street address must not exceed 100 characters'),

    city: z
      .string()
      .min(1, 'City is required')
      .min(2, 'City must be at least 2 characters')
      .max(50, 'City must not exceed 50 characters')
      .regex(/^[a-zA-ZÄÖÜäöüß\s-]+$/, 'City can only contain letters, spaces, and hyphens'),

    postalCode: z
      .string()
      .min(1, 'Postal code is required')
      .regex(/^\d{5}$/, 'Postal code must be exactly 5 digits'),

    country: z
      .string()
      .min(1, 'Country is required')
      .min(2, 'Country must be at least 2 characters')
      .max(50, 'Country must not exceed 50 characters')
      .regex(/^[a-zA-ZÄÖÜäöüß\s-]+$/, 'Country can only contain letters, spaces, and hyphens')
  })
}).refine((data) => {
  // Wenn firstName gesetzt ist, ist lastName nicht mehr relevant (keine Validierung)
  if (data.firstName && data.firstName.trim().length > 0) {
    return true; // lastName wird ignoriert, egal was drin steht
  }

  // Wenn firstName leer ist, muss lastName vorhanden sein
  return data.lastName && data.lastName.trim().length >= 2;
}, {
  message: "Last name is required when first name is empty",
  path: ["lastName"] // Fehler wird auf lastName-Feld angezeigt
});

export type UserForm = z.infer<typeof PublicFormSchema>;

export type UserFormGroup = TypedFormGroup<UserForm>;
