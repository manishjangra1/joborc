import { PUBLIC_ROUTES } from './public-routes';

/**
 * Password policy mirrored from @joborc/domain-identity CredentialPolicy.
 * Do not invent stricter frontend rules than the backend enforces.
 */
export const AUTH_PASSWORD_POLICY = {
  minLength: 8,
  maxLength: 128,
} as const;

export interface AuthProviderConfig {
  id: 'github' | 'google' | 'microsoft';
  name: string;
}

export interface AuthConfig {
  brand: {
    name: string;
    tagline: string;
    homeUrl: string;
  };
  layout: {
    /** Primary auth surface (login/signup split) — ~600px */
    surfaceMaxWidth: string;
    /** Narrow auth surfaces (forgot/reset/verify/etc.) — ~448px */
    narrowMaxWidth: string;
  };
  socialProviders: AuthProviderConfig[];
  login: {
    eyebrow: string;
    title: string;
    subtitle: string;
    submitButton: string;
    submittingButton: string;
    successMessage: string;
    switchPrompt: string;
    switchAction: string;
    switchHref: string;
    magicLinkLabel: string;
    emailLabel: string;
    emailPlaceholder: string;
  };
  signup: {
    eyebrow: string;
    title: string;
    subtitle: string;
    submitButton: string;
    submittingButton: string;
    successMessage: string;
    switchPrompt: string;
    switchAction: string;
    switchHref: string;
    emailLabel: string;
    emailPlaceholder: string;
    nameLabel: string;
    namePlaceholder: string;
  };
  legal: {
    termsUrl: string;
    privacyUrl: string;
    termsLabel: string;
    privacyLabel: string;
    disclaimer: string;
  };
  routes: {
    login: string;
    signup: string;
    forgotPassword: string;
    resetPassword: string;
    magicLink: string;
    verifyEmail: string;
    selectWorkspace: string;
    home: string;
  };
}

export const AUTH_CONFIG: AuthConfig = {
  brand: {
    name: 'JobOrc',
    tagline: 'Background jobs, without the infrastructure.',
    homeUrl: PUBLIC_ROUTES.home,
  },
  layout: {
    surfaceMaxWidth: '37.5rem',
    narrowMaxWidth: '28rem',
  },
  socialProviders: [
    { id: 'github', name: 'Continue with GitHub' },
    { id: 'google', name: 'Continue with Google' },
    { id: 'microsoft', name: 'Continue with Microsoft' },
  ],
  login: {
    eyebrow: 'DEVELOPER ACCESS',
    title: 'Sign in',
    subtitle: 'Sign in to manage your background jobs and workers.',
    submitButton: 'Sign in',
    submittingButton: 'Signing in…',
    successMessage: 'Signed in',
    switchPrompt: "Don't have an account?",
    switchAction: 'Sign up',
    switchHref: PUBLIC_ROUTES.signup,
    magicLinkLabel: 'Sign in with magic link',
    emailLabel: 'Email',
    emailPlaceholder: 'you@example.com',
  },
  signup: {
    eyebrow: 'GET STARTED',
    title: 'Create your account',
    subtitle: 'Start managing asynchronous work with JobOrc.',
    submitButton: 'Create account',
    submittingButton: 'Creating account…',
    successMessage: 'Account created',
    switchPrompt: 'Already have an account?',
    switchAction: 'Sign in',
    switchHref: PUBLIC_ROUTES.login,
    emailLabel: 'Email',
    emailPlaceholder: 'you@example.com',
    nameLabel: 'Full name',
    namePlaceholder: 'Alex Rivera',
  },
  legal: {
    termsUrl: PUBLIC_ROUTES.terms,
    privacyUrl: PUBLIC_ROUTES.privacy,
    termsLabel: 'Terms of Service',
    privacyLabel: 'Privacy Policy',
    disclaimer: "By continuing, you agree to JobOrc's Terms of Service and Privacy Policy.",
  },
  routes: {
    login: PUBLIC_ROUTES.login,
    signup: PUBLIC_ROUTES.signup,
    forgotPassword: PUBLIC_ROUTES.forgotPassword,
    resetPassword: PUBLIC_ROUTES.resetPassword,
    magicLink: PUBLIC_ROUTES.magicLink,
    verifyEmail: PUBLIC_ROUTES.verifyEmail,
    selectWorkspace: PUBLIC_ROUTES.selectWorkspace,
    home: PUBLIC_ROUTES.home,
  },
};
