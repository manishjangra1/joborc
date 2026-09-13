import { loginSchema, signupSchema, type LoginFormData, type SignupFormData } from './schemas';
import { authApi, ApiError } from '@/lib/api';

export interface AuthActionResult {
  success: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  requiresTotp?: boolean;
  pendingToken?: string;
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
    const res = await authApi.login({
      email: data.email,
      password: data.password,
    });
    if (res.requiresTotp && res.pendingToken) {
      return {
        success: false,
        requiresTotp: true,
        pendingToken: res.pendingToken,
        message: 'Enter your authenticator code to continue.',
      };
    }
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

export async function verifyTotpLoginAction(
  pendingToken: string,
  code: string,
): Promise<AuthActionResult> {
  try {
    await authApi.verifyTotpLogin(pendingToken, code);
    return {
      success: true,
      message: 'Authenticated successfully.',
    };
  } catch (err: any) {
    const message = err instanceof ApiError ? err.userMessage : (err?.message || 'Invalid code');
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
