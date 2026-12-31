import { memberLayout, memberRow } from '../member-layout';
import { SessionEnded, useAppearance, useAuth, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsAdmin } from '../admin';
import { useActivity } from '../activity-context';
import PageHeading from '../components/PageHeading';
import { Activity, createActivity, listActivities } from '../services/activities';

/**
 * Show activities and create a named entry in a compact dialog.
 * 1. Fetch the current list for an authenticated administrator.
 * 2. Validate names in the dialog and submit them without a client-assigned ID.
 * 3. Show the generated ID after a successful save and refresh the list.
 */
export default function ActivitiesScreen() {
  const allowed = useIsAdmin();
  const activityContext = useActivity();
  const { signedOut } = useAuth();
  const { colors } = useAppearance();
  const { rtl } = useLanguage();
  const { width, height } = useWindowDimensions();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [open, setOpen] = useState(false);
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const tr = (ar: string, en: string) => rtl ? ar : en;

  // STEP 1: Keep stale responses from replacing newer data.
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    listActivities().then(data => {
      if (!active) return;
      setActivities(data.activities);
      setError('');
    }).catch(cause => {
      if (!active) return;
      if (cause instanceof SessionEnded) signedOut();
      else setError(rtl ? 'تعذّر تحميل النشاطات' : 'Could not load activities');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [allowed, revision, signedOut, rtl]);

  // STEP 2: The server generates the ID after validating both names.
  async function save() {
    if (busy) return;
    if (!nameAr.trim() || !nameEn.trim()) {
      setError(tr('أدخل الاسم بالعربي والإنجليزي', 'Enter both Arabic and English names'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await createActivity(nameAr.trim(), nameEn.trim());
      activityContext.select(result.activity.id);
      activityContext.reload();
      setNotice(tr(`تمت إضافة النشاط بالمعرف ${result.activity.id}`, `Activity added with ID ${result.activity.id}`));
      setOpen(false);
      setLoading(true);
      setRevision(value => value + 1);
    } catch (cause) {
      if (cause instanceof SessionEnded) signedOut();
      else setError(tr('تعذّر إضافة النشاط. تحقق من الاسم الإنجليزي.', 'Could not add activity. Check the English name.'));
    } finally { setBusy(false); }
  }

  if (!allowed) return null;
  const align = rtl ? 'right' : 'left';
  return <SafeAreaView edges={['left', 'right']} style={[styles.page, { backgroundColor: colors.canvas }]}>
    <ScrollView contentContainerStyle={styles.content}>
      <PageHeading title={tr('إدارة النشاطات', 'Activity management')}
        add={{ label: tr('إضافة نشاط', 'Add activity'), onPress: () => { setError(''); setNotice(''); setNameAr(''); setNameEn(''); setOpen(true); } }} />
      {!!notice && <Text accessibilityRole="alert" style={{ color: colors.accent, textAlign: align }}>{notice}</Text>}
      {!!error && !open && <Text accessibilityRole="alert" style={{ color: colors.error, textAlign: align }}>{error}</Text>}
      {loading ? <ActivityIndicator color={colors.accent} /> : activities.length ? activities.map(item =>
        <View key={item.id} style={[styles.item, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '700', textAlign: align }}>{rtl ? item.name_ar : item.name_en}</Text>
          <Text style={{ color: colors.muted, textAlign: align }}>{rtl ? item.name_en : item.name_ar}</Text>
          <Text selectable style={{ color: colors.muted, textAlign: align, writingDirection: 'ltr' }}>{item.id}</Text>
        </View>
      ) : <Text style={{ color: colors.muted, textAlign: align }}>{tr('لا توجد نشاطات حالياً', 'No activities yet')}</Text>}
    </ScrollView>
    <Modal visible={open} transparent animationType="slide" onRequestClose={() => { if (!busy) setOpen(false); }}>
      <View style={[styles.overlay, { backgroundColor: colors.canvas + 'B8' }]}>
        <Pressable style={{ flex: 1 }} accessibilityLabel={tr('إغلاق', 'Close')} onPress={() => { if (!busy) setOpen(false); }} />
        <ScrollView keyboardShouldPersistTaps="handled" style={[styles.sheet, { backgroundColor: colors.canvas, borderColor: colors.border,
          maxWidth: width < 600 ? undefined : 520, maxHeight: height * 0.9 }]} contentContainerStyle={styles.sheetContent}>
          <Text accessibilityRole="header" style={[styles.sheetTitle, { color: colors.ink, textAlign: align }]}>{tr('إضافة نشاط جديد', 'Add a new activity')}</Text>
          <Text style={{ color: colors.muted, textAlign: align }}>{tr('سيُنشأ المعرّف تلقائياً من الاسم الإنجليزي', 'The ID will be generated from the English name')}</Text>
          {!!error && <Text accessibilityRole="alert" style={[styles.error, { color: colors.error, borderColor: colors.error }]}>{error}</Text>}
          <View style={styles.field}>
            <Text style={{ color: colors.ink, textAlign: align, fontWeight: '600' }}>{tr('الاسم بالعربي', 'Arabic name')}</Text>
            <TextInput value={nameAr} onChangeText={setNameAr} editable={!busy} accessibilityLabel={tr('الاسم بالعربي', 'Arabic name')}
              style={[styles.input, { backgroundColor: colors.surface, color: colors.ink, borderColor: colors.border, textAlign: align }]} />
          </View>
          <View style={styles.field}>
            <Text style={{ color: colors.ink, textAlign: align, fontWeight: '600' }}>{tr('الاسم بالإنجليزي', 'English name')}</Text>
            <TextInput value={nameEn} onChangeText={setNameEn} editable={!busy} accessibilityLabel={tr('الاسم بالإنجليزي', 'English name')}
              autoCapitalize="none" style={[styles.input, { backgroundColor: colors.surface, color: colors.ink, borderColor: colors.border, textAlign: 'left', writingDirection: 'ltr' }]} />
          </View>
          <View style={[styles.actions, memberRow(rtl)]}>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => setOpen(false)} style={[styles.action, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ color: colors.ink }}>{tr('إلغاء', 'Cancel')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={save} style={[styles.action, { backgroundColor: colors.accent, borderColor: colors.accent, opacity: busy ? 0.6 : 1 }]}>
              {busy && <ActivityIndicator size="small" color={colors.surface} />}
              <Text style={{ color: colors.surface, fontWeight: '700' }}>{busy ? tr('جارٍ الحفظ', 'Saving') : tr('حفظ النشاط', 'Save activity')}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { ...memberLayout.frame, ...memberLayout.content },
  item: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 6 },
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', borderWidth: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24, flexGrow: 0 },
  sheetContent: { padding: 24, gap: 16 },
  sheetTitle: { fontSize: 20, fontWeight: '700' },
  error: { borderWidth: 1, borderRadius: 10, padding: 12 },
  field: { gap: 8 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14 },
  actions: { gap: 12, marginTop: 8 },
  action: { flex: 1, minHeight: 48, borderWidth: 1, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
});
