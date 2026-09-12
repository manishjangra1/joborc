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
  };
  legal: {
    termsUrl: string;
    privacyUrl: string;
    termsLabel: string;
    privacyLabel: string;
    disclaimer: string;
  };
}

export const AUTH_CONFIG: AuthConfig = {
  brand: {
    name: 'Jobinn',
    tagline: 'Build background jobs. Jobinn runs the rest.',
    homeUrl: '/',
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
    successMessage: 'Authenticated. Launching console…',
    switchPrompt: 'Don’t have an account?',
    switchAction: 'Sign up',
    switchHref: '/signup',
  },
  signup: {
    eyebrow: 'GET STARTED',
    title: 'Create your account',
    subtitle: 'Start managing asynchronous work with Jobinn.',
    submitButton: 'Create account',
    submittingButton: 'Creating account…',
    successMessage: 'Account created. Redirecting…',
    switchPrompt: 'Already have an account?',
    switchAction: 'Sign in',
    switchHref: '/login',
  },
  legal: {
    termsUrl: '#terms',
    privacyUrl: '#privacy',
    termsLabel: 'Terms of Service',
    privacyLabel: 'Privacy Policy',
    disclaimer: 'By continuing, you agree to the Terms of Service and Privacy Policy.',
  },
};
