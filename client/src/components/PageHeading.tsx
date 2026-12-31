import { memberLayout, memberRow } from '../member-layout';
import { useAppearance, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

type HeadingProps = {
  title: string;
  add?: { label: string; onPress: () => void; disabled?: boolean };
};

export function HomeBackButton() {
  const { colors } = useAppearance();
  const { rtl } = useLanguage();

  return <Pressable accessibilityRole="button" accessibilityLabel={rtl ? 'الرجوع للرئيسية' : 'Back to home'}
    onPress={() => router.navigate('/')}
    style={({ pressed }) => [styles.back, { backgroundColor: pressed ? colors.soft : colors.surface }]}>
    <SymbolView name={{ ios: rtl ? 'chevron.right' : 'chevron.left', android: rtl ? 'arrow_forward' : 'arrow_back',
      web: rtl ? 'arrow_forward' : 'arrow_back' }} size={21} tintColor={colors.accent} />
  </Pressable>;
}

/** Keep the return control beside the title and the optional action opposite it. */
export default function PageHeading({ title, add }: HeadingProps) {
  const { colors } = useAppearance();
  const { rtl } = useLanguage();

  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 360;

  return <View style={[styles.row, memberRow(rtl)]}>
    <HomeBackButton />
    <Text accessibilityRole="header" numberOfLines={2} style={[styles.title, { color: colors.ink, textAlign: rtl ? 'right' : 'left' }]}>
      {title}
    </Text>
    {add && <Pressable accessibilityRole="button" accessibilityLabel={add.label}
      disabled={add.disabled} onPress={add.onPress}
      style={({ pressed }) => [styles.add, memberRow(rtl), {
        backgroundColor: colors.accent, opacity: add.disabled ? 0.6 : pressed ? 0.85 : 1,
      }]}>
      <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} size={18} tintColor={colors.surface} />
      {!compact && <Text style={{ color: colors.surface, fontWeight: '700' }}>{add.label}</Text>}
    </Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', gap: 8 },
  add: { minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 12, gap: 4, alignItems: 'center', justifyContent: 'center' },
  back: { minWidth: 44, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { ...memberLayout.title, flex: 1 },
});
