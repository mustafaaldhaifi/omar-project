import { createAuthConfig } from '@mustafaaldhaifi/auth-config';

export const { AUTH_FEATURES, registrationEnabled, recoveryEnabled } = createAuthConfig({
  // registration: true,
  emailLogin: true,
  // phoneLogin: true,
  // googleLogin: Boolean(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim()),
  // forgotPassword: true,
  // accountDeletion: true,
  // accountRestoration: true,
  // sessionManagement: true,
});
