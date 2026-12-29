import { useAppearance, useAuth, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const { firstName } = useAuth();
  const { colors } = useAppearance();
  const { styles, t } = useLanguage();
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.card, { backgroundColor: colors.surface, padding: 28 }]}>
          <View style={styles.header}>
            <View style={[styles.badge, { backgroundColor: colors.soft }]}>
              <SymbolView name={{ ios: 'house.fill', android: 'home', web: 'home' }} size={32} tintColor={colors.accent} />
            </View>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
              {firstName ? [t('welcome'), firstName].join(' ') : t('home')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>{t('homeDescription')}</Text>
          </View>
          <Pressable accessibilityRole="link" onPress={() => router.push('/settings')}
            style={[styles.button, { backgroundColor: colors.accent }]}>
            <Text style={[styles.buttonText, { color: colors.surface }]}>{t('openSettings')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
