import {
  AuthContext, AuthUIProvider, readSession, SessionEnded, useAppearance, useLanguage,
} from '@mustafaaldhaifi/auth-ui';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { AUTH_FEATURES, recoveryEnabled, registrationEnabled } from '../../shared/auth-features';

type Session = { status: 'checking' | 'error' | 'guest' } | { status: 'member'; firstName: string };

export default function RootLayout() {
  return <AuthUIProvider features={AUTH_FEATURES}><Navigation /></AuthUIProvider>;
}

/**
 * Keep protected screens unavailable until local session restoration finishes.
 * 1. Restore the session and ignore results after unmounting.
 * 2. Offer a retry on storage errors without clearing saved credentials.
 * 3. Expose only the screens allowed by the session and the configured features.
 */
function Navigation() {
  const { colors, scheme } = useAppearance();
  const { styles, t } = useLanguage();
  const [session, setSession] = useState<Session>({ status: 'checking' });
  const signedIn = useCallback((firstName: string) => setSession({ status: 'member', firstName }), []);
  const signedOut = useCallback(() => setSession({ status: 'guest' }), []);

  // STEP 1: Only an ended session should return the user to sign-in.
  useEffect(() => {
    if (session.status !== 'checking') return;
    let active = true;
    readSession().then(local => {
      if (active) signedIn(local.first_name);
    }).catch(error => {
      if (!active) return;
      if (error instanceof SessionEnded) signedOut();
      else setSession({ status: 'error' });
    });
    return () => { active = false; };
  }, [session.status, signedIn, signedOut]);

  // STEP 2: Avoid rendering a guest form while checking the session.
  if (session.status === 'checking' || session.status === 'error') {
    return (
      <View style={[styles.page, { backgroundColor: colors.canvas, justifyContent: 'center', alignItems: 'center', gap: 16 }]}>
        {session.status === 'checking' ? (
          <ActivityIndicator accessibilityLabel={t('checkingSession')} size="large" color={colors.accent} />
        ) : (
          <>
            <Text accessibilityRole="alert" style={{ color: colors.ink }}>{t('sessionReadFailed')}</Text>
            <Pressable accessibilityRole="button" onPress={() => setSession({ status: 'checking' })}
              style={[styles.button, { backgroundColor: colors.accent, paddingHorizontal: 28 }]}>
              <Text style={[styles.buttonText, { color: colors.surface }]}>{t('retry')}</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  // STEP 3: Switching guards removes the previous session's history.
  const member = session.status === 'member';
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <AuthContext.Provider value={{ firstName: member ? session.firstName : '', signedIn, signedOut }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
          <Stack.Protected guard={member} redirectTo="login">
            <Stack.Screen name="index" />
            <Stack.Screen name="settings" options={{ headerShown: true, title: t('settings'), headerBackTitle: t('home') }} />
            <Stack.Screen name="profile" />
            <Stack.Protected guard={AUTH_FEATURES.sessionManagement}>
              <Stack.Screen name="sessions" />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected guard={!member} redirectTo="index">
            <Stack.Screen name="login" />
            <Stack.Protected guard={registrationEnabled}>
              <Stack.Screen name="register" />
            </Stack.Protected>
            <Stack.Protected guard={recoveryEnabled}>
              <Stack.Screen name="forgot-password" />
            </Stack.Protected>
          </Stack.Protected>
        </Stack>
      </AuthContext.Provider>
    </ThemeProvider>
  );
}
