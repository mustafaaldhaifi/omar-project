import {
  AuthContext, AuthUIProvider, readSession, SessionEnded, useAppearance, useAuthFeatures, useLanguage,
} from '@mustafaaldhaifi/auth-ui';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, usePathname } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

function MemberNavigation() {
  const path = usePathname();
  const { colors } = useAppearance();
  const { t, language } = useLanguage();
  const tabs = [
    { href: '/', label: t('home'), icon: { ios: 'house.fill', android: 'home', web: 'home' } },
    { href: '/settings', label: t('settings'), icon: { ios: 'gearshape.fill', android: 'settings', web: 'settings' } },
  ] as const;

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.soft }}>
      <View style={{ flexDirection: language === 'ar' ? 'row-reverse' : 'row', gap: 8, alignSelf: 'center',
        width: '100%', maxWidth: 520, padding: 10 }}>
        {tabs.map(({ href, label, icon }) => {
          const selected = href === '/' ? path === '/' : path !== '/';
          const tint = selected ? colors.accent : colors.muted;
          return (
            <Pressable key={href} accessibilityRole="tab" accessibilityState={{ selected }}
              onPress={() => { if (path !== href) router.navigate(href); }}
              style={({ pressed }) => ({ flex: 1, minHeight: 48, flexDirection: 'row', justifyContent: 'center',
                alignItems: 'center', gap: 8, borderRadius: 14, backgroundColor: selected || pressed ? colors.soft : 'transparent' })}>
              <SymbolView name={icon} size={21} tintColor={tint} />
              <Text style={{ color: tint, fontSize: 15, fontWeight: '700' }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

type Session = { status: 'checking' | 'error' | 'guest' } | { status: 'member'; firstName: string };

export default function RootLayout() {
  return <AuthUIProvider><Navigation /></AuthUIProvider>;
}

/**
 * Keep protected screens unavailable until local session restoration finishes.
 * 1. Restore the session and ignore results after unmounting.
 * 2. Offer a retry on storage errors without clearing saved credentials.
 * 3. Expose allowed screens and show member navigation only after sign-in.
 */
function Navigation() {
  const { AUTH_FEATURES, recoveryEnabled, registrationEnabled } = useAuthFeatures();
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
            <Stack.Screen name="settings" />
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
        {member && <MemberNavigation />}
      </AuthContext.Provider>
    </ThemeProvider>
  );
}
