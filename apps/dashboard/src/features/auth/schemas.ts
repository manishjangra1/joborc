import { AUTH_PASSWORD_POLICY } from '@/config/auth';
import { z } from 'zod';

const emailField = z
  .string()
  .min(1, 'Email address is required')
  .email('Please enter a valid email address');

/** Login: required checks only — do not invent strength rules for sign-in. */
export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

/** Signup / reset: match backend CredentialPolicy (length only). */
export const passwordSchema = z
  .string()
  .min(1, 'Password is required')
  .min(
    AUTH_PASSWORD_POLICY.minLength,
    `Password must be at least ${AUTH_PASSWORD_POLICY.minLength} characters`,
  )
  .max(
    AUTH_PASSWORD_POLICY.maxLength,
    `Password must not exceed ${AUTH_PASSWORD_POLICY.maxLength} characters`,
  );

export const signupSchema = z.object({
  name: z
    .string()
    .min(1, 'Full name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(64, 'Name is too long'),
  email: emailField,
  password: passwordSchema,
  agreeToTerms: z.boolean().refine((val) => val === true, {
    message: 'You must accept the terms and conditions',
  }),
});

export type SignupFormData = z.infer<typeof signupSchema>;

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
