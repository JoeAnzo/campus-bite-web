import { z } from 'zod'

// Login only needs a valid email shape and a non-empty password.
// Password creation rules belong on signup instead of login.
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

// Reusable regex pieces keep each password rule clear and testable.
const uppercaseLetterRegex = /[A-Z]/
const numberRegex = /[0-9]/
const symbolRegex = /[^A-Za-z0-9\s]/

// Signup uses a stronger password rule because it creates a new account.
export const signupSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(2, 'Username must be at least 2 characters.')
      .max(40, 'Username must be 40 characters or fewer.'),
    email: z
      .string()
      .trim()
      .min(1, 'Email address is required.')
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(uppercaseLetterRegex, 'Password must contain at least one capital letter.')
      .regex(numberRegex, 'Password must contain at least one number.')
      .regex(symbolRegex, 'Password must contain at least one symbol.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

// Inferred types stay in sync with the Zod schemas and form resolvers.
export type LoginValues = z.infer<typeof loginSchema>
export type SignupValues = z.infer<typeof signupSchema>