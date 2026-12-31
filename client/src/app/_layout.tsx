import {
  AuthContext, AuthUIProvider, readSession, SessionEnded, useAppearance, useAuthFeatures, useLanguage,
} from '@mustafaaldhaifi/auth-ui';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { AdminContext } from '../admin';
import { ActivityProvider } from '../activity-context';
import MemberHeader from '../components/MemberHeader';
import { getProfile } from '@mustafaaldhaifi/auth-ui/dist/services/auth';

type Session = { status: 'checking' | 'error' | 'guest' } | { status: 'resolving'; firstName: string } | { status: 'member'; firstName: string; isAdmin: boolean };

export default function RootLayout() {
  return <AuthUIProvider><Navigation /></AuthUIProvider>;
}

/**
 * Keep protected screens unavailable until local session restoration finishes.
 * 1. Restore the session or accept a new sign-in.
 * 2. Resolve the profile before mounting member screens, with retry on failure.
 * 3. Expose allowed screens and the shared member header only after sign-in.
 */
function Navigation() {
  const { AUTH_FEATURES, recoveryEnabled, registrationEnabled } = useAuthFeatures();
  const { colors, scheme } = useAppearance();
  const { styles, t } = useLanguage();
  const [session, setSession] = useState<Session>({ status: 'checking' });
  const isAdmin = session.status === 'member' && session.isAdmin;
  const [sessionVersion, setSessionVersion] = useState(0);
  const signedIn = useCallback((firstName: string) => {
    setSessionVersion(value => value + 1);
    setSession({ status: 'resolving', firstName });
  }, []);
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

  // STEP 2: An unknown role must never start the regular member's product request.
  useEffect(() => {
    if (session.status !== 'resolving') return;
    let active = true;
    getProfile().then(profile => {
      if (active) setSession({ status: 'member', firstName: session.firstName, isAdmin: profile.username === 'admin123' });
    }).catch(error => {
      if (!active) return;
      if (error instanceof SessionEnded) signedOut();
      else setSession({ status: 'error' });
    });
    return () => { active = false; };
  }, [session, signedOut]);

  if (session.status === 'checking' || session.status === 'resolving' || session.status === 'error') {
    return (
      <View style={[styles.page, { backgroundColor: colors.canvas, justifyContent: 'center', alignItems: 'center', gap: 16 }]}>
        {session.status !== 'error' ? (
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
      <AdminContext.Provider value={member && isAdmin}>
      <ActivityProvider key={sessionVersion} enabled={member && isAdmin} signedOut={signedOut}>
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        {member && <MemberHeader />}
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
          <Stack.Protected guard={member} redirectTo="login">
            <Stack.Screen name="index" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="profile" />
            <Stack.Protected guard={isAdmin}>
              <Stack.Screen name="branches" />
              <Stack.Screen name="reports" />
              <Stack.Screen name="entries" />
              <Stack.Screen name="product-management" />
              <Stack.Screen name="surveys" />
              <Stack.Screen name="activities" />
            </Stack.Protected>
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
      </View>
      </ActivityProvider>
      </AdminContext.Provider>
      </AuthContext.Provider>
    </ThemeProvider>
  );
}
