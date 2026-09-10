import { loginSchema, signupSchema, type LoginFormData, type SignupFormData } from './schemas';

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

  // Realistic mock network latency
  await new Promise((resolve) => setTimeout(resolve, 600));

  return {
    success: true,
    message: 'Authenticated successfully.',
  };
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

  // Realistic mock network latency
  await new Promise((resolve) => setTimeout(resolve, 800));

  return {
    success: true,
    message: 'Account created successfully.',
  };
}
