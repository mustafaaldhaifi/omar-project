import { useAppearance, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { adminPages, useIsAdmin } from '../admin';

/** Show the selected administration area while its tools are being built. */
export default function AdminPage({ page }: { page: typeof adminPages[number] }) {
  const allowed = useIsAdmin();
  const { colors } = useAppearance();
  const { rtl } = useLanguage();
  if (!allowed) return null;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas, padding: 24 }}>
      <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center', gap: 24 }}>
        <Pressable accessibilityRole="button" onPress={() => router.back()}>
          <Text style={{ color: colors.accent, textAlign: rtl ? 'right' : 'left' }}>{rtl ? 'رجوع' : 'Back'}</Text>
        </Pressable>
        <Text accessibilityRole="header" style={{ color: colors.ink, fontSize: 28, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>
          {rtl ? page.ar : page.en}
        </Text>
        <Text style={{ color: colors.muted, textAlign: rtl ? 'right' : 'left' }}>
          {rtl ? 'لا توجد أدوات في هذا القسم حالياً.' : 'No tools are available in this section yet.'}
        </Text>
      </View>
    </SafeAreaView>
  );
}
