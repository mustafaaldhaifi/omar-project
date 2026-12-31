import { memberLayout, memberRow } from '../member-layout';
import { SessionEnded, useAppearance, useAuth, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsAdmin } from '../admin';
import { useActivity } from '../activity-context';
import PageHeading from '../components/PageHeading';
import { Branch, BranchInput, deleteBranch, listBranches, saveBranch } from '../services/branches';

const blank: BranchInput = { name_en: '', name_ar: '', city: 'riyadh', username: '', sort_order: 0, is_blocked: false };

/**
 * Manage the branch list and one editor for administrators.
 * 1. Load branch history and usernames not assigned to an active branch.
 * 2. Save validated form values with an immutable English ID.
 * 3. Confirm deletion and refresh after mutations.
 */
export default function BranchesScreen() {
  const allowed = useIsAdmin();
  const activity = useActivity();
  const activityId = activity.selectedId;
  const { signedOut } = useAuth();
  const { colors } = useAppearance();
  const { rtl } = useLanguage();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const [rows, setRows] = useState<Branch[]>([]);
  const [loadedActivityId, setLoadedActivityId] = useState<string | null>(null);
  const [available, setAvailable] = useState<string[]>([]);
  const [form, setForm] = useState<BranchInput | null>(null);
  const [editing, setEditing] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const tr = (ar: string, en: string) => rtl ? ar : en;
  const refresh = () => { setLoading(true); setRevision(value => value + 1); };
  const change = <K extends keyof BranchInput>(key: K, value: BranchInput[K]) => setForm(old => old ? { ...old, [key]: value } : old);

  // STEP 1: Ignore responses after unmounting or another refresh.
  useEffect(() => {
    if (!allowed || !activityId) return;
    let active = true;
    listBranches(activityId).then(data => {
      if (!active) return;
      setRows(data.branches);
      setLoadedActivityId(activityId);
      setAvailable(data.available_users);
      setError('');
    }).catch(cause => {
      if (!active) return;
      if (cause instanceof SessionEnded) signedOut();
      else {
        setRows([]);
        setAvailable([]);
        setLoadedActivityId(activityId);
        setError(rtl ? 'تعذّر تحميل الفروع' : 'Could not load branches');
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [allowed, activityId, revision, signedOut, rtl]);

  // STEP 2: Keep the editor open when saving fails.
  async function save() {
    if (!form || !activityId || busy) return;
    if (!form.name_en.trim() || !form.name_ar.trim() || !form.username || !Number.isSafeInteger(form.sort_order) || form.sort_order < 0) {
      setError(tr('أكمل الحقول المطلوبة', 'Complete the required fields'));
      return;
    }
    setBusy(true);
    try {
      await saveBranch(activityId, editing ? 'update' : 'create', form);
      setForm(null);
      refresh();
    } catch (cause) {
      if (cause instanceof SessionEnded) signedOut();
      else setError(tr('تعذّر الحفظ. تحقق من تكرار الفرع أو المستخدم.', 'Save failed. Check the branch ID or username.'));
    } finally { setBusy(false); }
  }

  // STEP 3: Soft deletion leaves historical rows in the database.
  async function remove(name: string) {
    setBusy(true);
    if (!activityId) return;
    try { await deleteBranch(activityId, name); refresh(); }
    catch (cause) { if (cause instanceof SessionEnded) signedOut(); else setError(tr('تعذّر حذف الفرع', 'Could not delete branch')); }
    finally { setBusy(false); }
  }
  function confirmDelete(name: string) {
    if (Platform.OS === 'web') {
      if (globalThis.confirm(tr('هل تريد حذف هذا الفرع؟', 'Delete this branch?'))) void remove(name);
      return;
    }
    Alert.alert(tr('حذف الفرع', 'Delete branch'), tr('هل تريد حذف هذا الفرع؟', 'Delete this branch?'), [
      { text: tr('إلغاء', 'Cancel'), style: 'cancel' },
      { text: tr('حذف', 'Delete'), style: 'destructive', onPress: () => { void remove(name); } },
    ]);
  }

  if (!allowed) return null;
  if (!activityId) return <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.canvas }}>
    <View style={[memberLayout.frame, memberLayout.content]}>
    <PageHeading title={tr('إدارة الفروع', 'Branch management')} />
    <Text style={{ color: colors.ink, textAlign: rtl ? 'right' : 'left' }}>{tr('اختر نشاطاً من الشريط العلوي', 'Choose an activity from the top bar')}</Text>
    </View>
  </SafeAreaView>;
  const options = form && editing ? [...new Set([form.username, ...available])] : available;
  const currentRows = loadedActivityId === activityId ? rows : [];
  const currentLoading = loading || loadedActivityId !== activityId;
  const date = (value: string | null) => value ? new Date(value).toLocaleString(rtl ? 'ar-SA' : 'en-US') : '—';
  const compact = windowWidth < 600;
  const fieldLabel = (text: string) => <Text style={[sheet.fieldLabel, { color: colors.ink, textAlign: rtl ? 'right' : 'left' }]}>{text}</Text>;
  const radioGroup = (key: 'city' | 'username', label: string, value: string, choices: { value: string; label: string }[]) => (
    <View style={sheet.field}>
      {fieldLabel(label)}
      <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ maxHeight: key === 'username' ? 192 : undefined }}>
        <View style={{ gap: 8 }}>
          {choices.length ? choices.map(choice => {
            const selected = choice.value === value;
            return <Pressable key={choice.value} accessibilityRole="radio" accessibilityState={{ checked: selected }}
              accessibilityLabel={choice.label} onPress={() => change(key, choice.value)}
              style={({ pressed }) => [sheet.radioOption, {
                backgroundColor: pressed || selected ? colors.soft : colors.surface,
                borderColor: selected ? colors.accent : colors.border,
                ...memberRow(rtl),
              }]}>
              <View style={[sheet.radioCircle, { borderColor: selected ? colors.accent : colors.muted }]}>
                {selected && <View style={[sheet.radioDot, { backgroundColor: colors.accent }]} />}
              </View>
              <Text style={{ color: colors.ink, flex: 1, textAlign: rtl ? 'right' : 'left' }}>{choice.label}</Text>
            </Pressable>;
          }) : <Text style={{ color: colors.muted, paddingVertical: 12 }}>{tr('لا يوجد مستخدم متاح', 'No available user')}</Text>}
        </View>
      </ScrollView>
    </View>
  );
  const input = (key: string, label: string, value: string, onChangeText: (value: string) => void, disabled = false) => (
    <View style={sheet.field}>{fieldLabel(label)}
      <TextInput value={value} onChangeText={onChangeText} editable={!disabled && !busy} accessibilityLabel={label}
        onFocus={() => setFocused(key)} onBlur={() => setFocused(null)} selectionColor={colors.accent}
        style={[sheet.control, { backgroundColor: disabled ? colors.canvas : colors.surface, color: disabled ? colors.muted : colors.ink,
          borderColor: focused === key ? colors.accent : colors.border, textAlign: rtl ? 'right' : 'left' }]} />
    </View>
  );
  return <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.canvas }}><ScrollView contentContainerStyle={{ ...memberLayout.frame, ...memberLayout.content }}>
    <PageHeading title={tr('إدارة الفروع', 'Branch management')}
      add={{ label: tr('إضافة فرع', 'Add branch'), disabled: currentLoading, onPress: () => { setError(''); setEditing(false); setForm({ ...blank }); } }} />
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
    <Modal visible={!!form} transparent animationType="slide" onRequestClose={() => setForm(null)}>
      <View style={[sheet.overlay, { backgroundColor: colors.canvas + 'B8' }]}>
        <Pressable style={{ flex: 1 }} onPress={() => setForm(null)} accessibilityLabel={tr('إغلاق', 'Close')} />
        <View style={[sheet.sheet, { maxHeight: windowHeight * 0.9, maxWidth: compact ? undefined : 560,
          backgroundColor: colors.canvas, borderColor: colors.border, paddingBottom: compact ? 20 : 24 }]}>
          <View style={[sheet.sheetHeader, { borderBottomColor: colors.border, ...memberRow(rtl) }]}>
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={{ color: colors.ink, fontSize: 20, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>
                {editing ? tr('تعديل الفرع', 'Edit branch') : tr('إضافة فرع جديد', 'Add a new branch')}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 4, textAlign: rtl ? 'right' : 'left' }}>
                {tr('أدخل بيانات الفرع ثم احفظ التغييرات', 'Enter the branch details, then save')}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('إغلاق النافذة', 'Close dialog')}
              onPress={() => setForm(null)} style={sheet.closeButton}>
              <Text style={{ color: colors.ink, fontSize: 20 }}>×</Text>
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={sheet.formBody}>
    {form && <View style={{ gap: 16 }}>
      {!!error && <Text accessibilityRole="alert" style={[sheet.error, { color: colors.error, borderColor: colors.error }]}>{error}</Text>}
      {input('name_en', tr('المعرف والاسم الإنجليزي', 'English name and ID'), form.name_en, value => change('name_en', value), editing)}
      {input('name_ar', tr('الاسم العربي', 'Arabic name'), form.name_ar, value => change('name_ar', value))}
      {radioGroup('city', tr('المدينة', 'City'), form.city, [
        { value: 'riyadh', label: tr('الرياض', 'Riyadh') },
        { value: 'outside_riyadh', label: tr('خارج الرياض', 'Outside Riyadh') },
      ])}
      {radioGroup('username', tr('اسم المستخدم المتاح', 'Available username'), form.username, options.filter(name => name !== 'admin123').map(name => ({ value: name, label: name })))}
      {input('sort_order', tr('الترتيب', 'Order'), String(form.sort_order), value => change('sort_order', Number(value)))}
      {editing && <Pressable accessibilityRole="button" accessibilityState={{ checked: form.is_blocked }} onPress={() => change('is_blocked', !form.is_blocked)}
        style={[sheet.control, { backgroundColor: colors.surface, borderColor: colors.border, ...memberRow(rtl) }]}>
        <Text style={{ color: colors.ink, flex: 1 }}>{tr('حظر الفرع', 'Block branch')}</Text>
        <Text style={{ color: colors.accent }}>{form.is_blocked ? tr('نعم', 'Yes') : tr('لا', 'No')}</Text>
      </Pressable>}
    </View>}
          </ScrollView>
          <View style={[sheet.actions, { borderTopColor: colors.border, ...memberRow(rtl) }]}>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => setForm(null)}
              style={({ pressed }) => [sheet.actionButton, { borderColor: colors.border, backgroundColor: pressed ? colors.soft : colors.surface, opacity: busy ? 0.6 : 1 }]}>
              <Text style={{ color: colors.ink, fontWeight: '600' }}>{tr('إلغاء', 'Cancel')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={save}
              style={({ pressed }) => [sheet.actionButton, { borderColor: colors.accent, backgroundColor: colors.accent, opacity: busy ? 0.6 : pressed ? 0.85 : 1 }]}>
              {busy && <ActivityIndicator size="small" color={colors.surface} />}
              <Text style={{ color: colors.surface, fontWeight: '700' }}>{busy ? tr('جارٍ الحفظ', 'Saving') : tr('حفظ الفرع', 'Save branch')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
    {currentLoading ? <ActivityIndicator color={colors.accent} /> : currentRows.map(branch => <View key={branch.name_en} style={{ backgroundColor: colors.surface, padding: 18, borderRadius: 16, gap: 8 }}>
      <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>{branch.name_ar} · {branch.name_en}</Text>
      <Text style={{ color: colors.muted }}>{tr('المدينة', 'City')}: {branch.city === 'riyadh' ? tr('الرياض', 'Riyadh') : tr('خارج الرياض', 'Outside Riyadh')}</Text>
      <Text style={{ color: colors.muted }}>{tr('المستخدم', 'User')}: {branch.username}</Text>
      <Text style={{ color: colors.muted }}>{tr('الترتيب', 'Order')}: {branch.sort_order} · {branch.is_blocked ? tr('محظور', 'Blocked') : tr('نشط', 'Active')}</Text>
      <Text style={{ color: colors.muted }}>{tr('الإنشاء', 'Created')}: {date(branch.created_at)}</Text><Text style={{ color: colors.muted }}>{tr('التعديل', 'Updated')}: {date(branch.updated_at)}</Text><Text style={{ color: colors.muted }}>{tr('الحذف', 'Deleted')}: {date(branch.deleted_at)}</Text>
      {branch.deleted_at === null && <View style={{ ...memberRow(rtl), gap: 18 }}><Pressable onPress={() => { setError(''); setEditing(true); setForm({ ...branch }); }}><Text style={{ color: colors.accent }}>{tr('تعديل', 'Edit')}</Text></Pressable><Pressable disabled={busy} onPress={() => confirmDelete(branch.name_en)}><Text style={{ color: colors.error }}>{tr('حذف', 'Delete')}</Text></Pressable></View>}
    </View>)}
  </ScrollView></SafeAreaView>;
}

const sheet = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', borderWidth: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  sheetHeader: { alignItems: 'center', gap: 16, borderBottomWidth: 1, paddingHorizontal: 24, paddingVertical: 20 },
  closeButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  formBody: { paddingHorizontal: 24, paddingVertical: 20 },
  field: { gap: 8 },
  fieldLabel: { fontSize: 14, fontWeight: '600' },
  control: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  radioOption: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, alignItems: 'center', gap: 12 },
  radioCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  error: { borderWidth: 1, borderRadius: 10, padding: 12 },
  actions: { gap: 12, borderTopWidth: 1, paddingHorizontal: 24, paddingTop: 16 },
  actionButton: { flex: 1, minHeight: 48, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
});
