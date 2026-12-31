import { memberLayout, memberRow } from '../member-layout';
import { useAppearance, useAuth, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { router, usePathname } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useActivity } from '../activity-context';
import { useIsAdmin } from '../admin';

/**
 * Keep member identity and the administrative activity visible on every screen.
 * 1. Keep greeting and settings together opposite the activity selector.
 * 2. Open the activity sheet and apply the chosen activity.
 */
export default function MemberHeader() {
  const { firstName } = useAuth();
  const path = usePathname();
  const admin = useIsAdmin();
  const activity = useActivity();
  const { colors } = useAppearance();
  const { rtl, t } = useLanguage();
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const align = rtl ? 'right' : 'left';
  const label = (ar: string, en: string) => rtl ? ar : en;
  const selected = activity.activities.find(item => item.id === activity.selectedId);

  // STEP 1: Keep the header in the layout so it never scrolls with a screen.
  return <>
    <SafeAreaView edges={['top', 'left', 'right']} style={{ backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <View style={[memberLayout.frame, styles.header, memberRow(rtl)]}>
        <View style={[styles.identity, memberRow(rtl)]}>
          <Pressable accessibilityRole="button" accessibilityLabel={label('الإعدادات', 'Settings')}
            onPress={() => router.navigate('/settings')}
            style={({ pressed }) => [styles.iconButton, { backgroundColor: pressed || path === '/settings' ? colors.soft : colors.canvas }]}>
            <SymbolView name={{ ios: 'gearshape.fill', android: 'settings', web: 'settings' }} size={20} tintColor={colors.accent} />
          </Pressable>
          <Text accessibilityRole="header" numberOfLines={1} style={[styles.greeting, { color: colors.ink, textAlign: align,
            fontSize: width < 390 ? 16 : 18 }]}>
            {firstName ? [t('welcome'), firstName].join(' ') : t('home')}
          </Text>
        </View>
        {admin && <View style={styles.activityControl}>
          <Pressable accessibilityRole="button" accessibilityLabel={label('اختيار النشاط الحالي', 'Choose current activity')}
            accessibilityState={{ expanded: open }} onPress={() => setOpen(true)}
            style={({ pressed }) => [styles.selector, { borderColor: colors.border, backgroundColor: pressed ? colors.soft : colors.canvas,
              ...memberRow(rtl) }]}>
            <Text numberOfLines={1} style={{ color: selected ? colors.ink : colors.muted, fontWeight: '600',
              maxWidth: width < 390 ? 68 : 150, flexShrink: 1 }}>
              {selected?.[rtl ? 'name_ar' : 'name_en'] ?? label('اختر', 'Choose')}
            </Text>
            <SymbolView name={{ ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }} size={17} tintColor={colors.accent} />
          </Pressable>
        </View>}
      </View>
    </SafeAreaView>

    {/* STEP 2: The modal stays above any page and grows only as much as needed. */}
    <Modal visible={admin && open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
      <View style={[styles.overlay, { backgroundColor: colors.canvas + 'B8' }]}>
        <Pressable style={{ flex: 1 }} accessibilityLabel={label('إغلاق اختيار النشاط', 'Close activity selection')} onPress={() => setOpen(false)} />
        <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: colors.canvas, borderColor: colors.border,
          maxWidth: width < 600 ? undefined : 560, maxHeight: height * 0.82 }]}>
          <View style={[styles.sheetHeading, { borderBottomColor: colors.border, ...memberRow(rtl) }]}>
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={{ color: colors.ink, fontSize: 20, fontWeight: '700', textAlign: align }}>
                {label('اختر النشاط', 'Choose an activity')}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 4, textAlign: align }}>
                {label('سيُستخدم النشاط في عمليات الفروع', 'This activity will be used for branch operations')}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={label('إغلاق', 'Close')} onPress={() => setOpen(false)} style={styles.close}>
              <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={20} tintColor={colors.ink} />
            </Pressable>
          </View>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={styles.options}>
            {activity.loading && <ActivityIndicator color={colors.accent} />}
            {activity.error && <Pressable accessibilityRole="button" onPress={activity.reload} style={styles.option}>
              <Text style={{ color: colors.error }}>{label('تعذّر التحميل. إعادة المحاولة', 'Could not load. Retry')}</Text>
            </Pressable>}
            {!activity.loading && !activity.error && !activity.activities.length &&
              <Text style={{ color: colors.muted, textAlign: align, paddingVertical: 12 }}>{label('لا توجد نشاطات بعد', 'No activities yet')}</Text>}
            {activity.activities.map(item => {
              const active = item.id === activity.selectedId;
              return <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked: active }}
                accessibilityLabel={rtl ? item.name_ar : item.name_en}
                onPress={() => { activity.select(item.id); setOpen(false); }}
                style={({ pressed }) => [styles.option, { borderColor: active ? colors.accent : colors.border,
                  backgroundColor: active || pressed ? colors.soft : colors.surface, ...memberRow(rtl) }]}>
                <View style={[styles.circle, { borderColor: active ? colors.accent : colors.muted }]}>
                  {active && <View style={[styles.dot, { backgroundColor: colors.accent }]} />}
                </View>
                <Text style={{ color: colors.ink, flex: 1, textAlign: align, fontWeight: active ? '700' : '500' }}>
                  {rtl ? item.name_ar : item.name_en}
                </Text>
              </Pressable>;
            })}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  header: { paddingVertical: 6, gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  identity: { flex: 1, minWidth: 0, alignItems: 'center', gap: 6 },
  greeting: { fontWeight: '700', flexShrink: 1, minWidth: 0 },
  iconButton: { minWidth: 44, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  activityControl: { maxWidth: 220 },
  selector: { minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, alignItems: 'center', gap: 6 },
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', borderWidth: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  sheetHeading: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, gap: 12 },
  close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  options: { padding: 20, gap: 10 },
  option: { minHeight: 52, borderWidth: 1, borderRadius: 12, alignItems: 'center', paddingHorizontal: 14, gap: 12 },
  circle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
