import { loginSchema, signupSchema, type LoginFormData, type SignupFormData } from './schemas';
import { authApi, ApiError } from '@/lib/api';

export interface AuthActionResult {
  success: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function loginAction(data: LoginFormData): Promise<AuthActionResult> {
  const result = loginSchema.safeParse(data);
  if (!result.success) {
    return {
      success: false,
      message: 'Please check your inputs and try again.',
      fieldErrors: result.error.flatten().fieldErrors,
    };
  }

  try {
    await authApi.login({
      email: data.email,
      password: data.password,
    });
    return {
      success: true,
      message: 'Authenticated successfully.',
    };
  } catch (err: any) {
    const message = err instanceof ApiError ? err.userMessage : (err?.message || 'Authentication failed');
    return {
      success: false,
      message,
    };
  }
}

export async function signupAction(data: SignupFormData): Promise<AuthActionResult> {
  const result = signupSchema.safeParse(data);
  if (!result.success) {
    return {
      success: false,
      message: 'Please resolve form errors before proceeding.',
      fieldErrors: result.error.flatten().fieldErrors,
    };
  }

  try {
    await authApi.signup({
      email: data.email,
      password: data.password,
      name: data.name,
    });
    return {
      success: true,
      message: 'Account created successfully.',
    };
  } catch (err: any) {
    const message = err instanceof ApiError ? err.userMessage : (err?.message || 'Signup failed');
    return {
      success: false,
      message,
    };
  }
}

