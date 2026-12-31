import { memberLayout, memberRow } from '../member-layout';
import { SessionEnded, useAppearance, useAuth, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProducts, type Product } from '../services/products';
import { adminPages, useIsAdmin } from '../admin';

/**
 * Show administration links or inventory below the persistent member header.
 * 1. Prepare display preferences and loading state.
 * 2. Load inventory for regular members, ignoring obsolete responses.
 * 3. Render responsive administration cards or the virtualized inventory list.
 */
export default function HomeScreen() {
  // STEP 1: The home route is mounted only inside member navigation.
  const { signedOut } = useAuth();
  const isAdmin = useIsAdmin();
  const { colors } = useAppearance();
  const { width } = useWindowDimensions();
  const { styles, t, rtl } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [revision, setRevision] = useState(0);
  const loading = status === 'loading';
  const row = memberRow(rtl);
  const refresh = () => {
    if (loading) return;
    setStatus('loading');
    setRevision(value => value + 1);
  };

  // STEP 2: Only a rejected session should remove the member screens.
  useEffect(() => {
    if (isAdmin) return;
    let active = true;
    getProducts().then(items => {
      if (!active) return;
      setProducts(items);
      setStatus('ready');
    }).catch(error => {
      if (!active) return;
      if (error instanceof SessionEnded) signedOut();
      else setStatus('error');
    });
    return () => { active = false; };
  }, [revision, signedOut, isAdmin]);

  if (isAdmin) return (
    <SafeAreaView edges={['left', 'right']} style={[styles.page, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={local.adminContent}>
        <View style={{ gap: 4 }}>
          <Text accessibilityRole="header" style={[local.title, { color: colors.ink, textAlign: rtl ? 'right' : 'left' }]}>
            {rtl ? 'لوحة الإدارة' : 'Administration'}
          </Text>
          <Text style={{ color: colors.muted, textAlign: rtl ? 'right' : 'left' }}>
            {rtl ? 'اختر القسم الذي تريد إدارته' : 'Choose a section to manage'}
          </Text>
        </View>
        <View style={[local.adminGrid, memberRow(rtl)]}>
          {adminPages.map(page => (
            <Pressable key={page.href} accessibilityRole="button" onPress={() => router.push(page.href)}
              style={({ pressed }) => [local.adminCard, { backgroundColor: pressed ? colors.soft : colors.surface,
                borderColor: colors.border, flexBasis: width < 600 ? '100%' : '48%', flexGrow: 1 }]}>
              <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>
                {rtl ? page.ar : page.en}
              </Text>
              <Text style={{ color: colors.accent, textAlign: rtl ? 'right' : 'left' }}>{rtl ? 'فتح القسم ←' : 'Open section →'}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );

  // STEP 3: Use a virtualized list with both pull-to-refresh and a web control.
  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.page, { backgroundColor: colors.canvas }]}>
      <FlatList
        data={products}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={local.content}
        refreshing={loading && revision > 0}
        onRefresh={refresh}
        ListHeaderComponent={
          <View style={local.header}>
            <View style={{ ...row, alignItems: 'center', gap: 12 }}>
              <Text accessibilityRole="header" style={[styles.align, local.title, { color: colors.ink }]}>
                {rtl ? 'المنتجات' : 'Products'}
              </Text>
              <Pressable accessibilityRole="button" disabled={loading} onPress={refresh}
                accessibilityLabel={rtl ? 'تحديث المنتجات' : 'Refresh products'}
                style={[local.refresh, { ...row, backgroundColor: colors.soft }]}>
                {loading ? <ActivityIndicator color={colors.accent} /> :
                  <SymbolView name={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }} size={18} tintColor={colors.accent} />}
                <Text style={{ color: colors.accent, fontWeight: '600' }}>
                  {status === 'error' ? t('retry') : rtl ? 'تحديث' : 'Refresh'}
                </Text>
              </Pressable>
            </View>
            {status === 'error' && (
              <Text accessibilityRole="alert" style={[styles.align, { color: colors.error }]}>
                {rtl ? 'تعذّر تحميل المنتجات. حاول مجددًا.' : 'Could not load products. Try again.'}
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={status === 'ready' ? (
          <Text style={[styles.subtitle, { color: colors.muted }]}>{rtl ? 'لا توجد منتجات حاليًا' : 'No products yet'}</Text>
        ) : undefined}
        renderItem={({ item }) => (
          <View style={[local.product, { ...row, backgroundColor: colors.surface }]}>
            <Text style={[styles.align, local.name, { color: colors.ink }]}>{item.name}</Text>
            <Text style={[local.id, { backgroundColor: colors.soft, color: colors.accent }]}>{'#' + item.id}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  content: { ...memberLayout.frame, ...memberLayout.content },
  adminContent: { ...memberLayout.frame, ...memberLayout.content },
  adminGrid: { flexWrap: 'wrap', gap: 12 },
  adminCard: { minHeight: 96, borderWidth: 1, borderRadius: 16, padding: 18, justifyContent: 'space-between', gap: 12 },
  header: { gap: 12 },
  title: { ...memberLayout.title, flex: 1 },
  refresh: { minHeight: 44, borderRadius: 14, paddingHorizontal: 14, alignItems: 'center', gap: 6 },
  product: { alignItems: 'center', padding: 16, gap: 12, borderRadius: 16 },
  name: { flex: 1, fontSize: 17, fontWeight: '600' },
  id: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, writingDirection: 'ltr', fontVariant: ['tabular-nums'] },
});
