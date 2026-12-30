import { SessionEnded, useAppearance, useAuth, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProducts, type Product } from '../services/products';
import { adminPages, useIsAdmin } from '../admin';

/**
 * Show the inventory to signed-in members.
 * 1. Prepare display preferences and loading state.
 * 2. Load on mount or refresh, ignoring obsolete responses.
 * 3. Keep the last successful list visible during refresh and retry.
 */
export default function HomeScreen() {
  // STEP 1: The home route is mounted only inside member navigation.
  const { firstName, signedOut } = useAuth();
  const isAdmin = useIsAdmin();
  const { colors } = useAppearance();
  const { styles, t, rtl } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [revision, setRevision] = useState(0);
  const loading = status === 'loading';
  const row = rtl ? 'row-reverse' : 'row';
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
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <View style={local.content}>
        <Text style={[styles.align, local.title, { color: colors.ink }]}>{firstName ? [t('welcome'), firstName].join(' ') : t('home')}</Text>
        {adminPages.map(page => (
          <Pressable key={page.href} accessibilityRole="button" onPress={() => router.push(page.href)}
            style={[local.product, { backgroundColor: colors.surface, minHeight: 72, justifyContent: 'center' }]}>
            <Text style={[local.name, { color: colors.ink, textAlign: rtl ? 'right' : 'left' }]}>{rtl ? page.ar : page.en}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );

  // STEP 3: Use a virtualized list with both pull-to-refresh and a web control.
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.page, { backgroundColor: colors.canvas }]}>
      <FlatList
        data={products}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={local.content}
        refreshing={loading && revision > 0}
        onRefresh={refresh}
        ListHeaderComponent={
          <View style={local.header}>
            <Text style={[styles.align, { color: colors.muted, fontSize: 16 }]}>
              {firstName ? [t('welcome'), firstName].join(' ') : t('home')}
            </Text>
            <View style={{ flexDirection: row, alignItems: 'center', gap: 12 }}>
              <Text accessibilityRole="header" style={[styles.align, local.title, { color: colors.ink }]}>
                {rtl ? 'المنتجات' : 'Products'}
              </Text>
              <Pressable accessibilityRole="button" disabled={loading} onPress={refresh}
                accessibilityLabel={rtl ? 'تحديث المنتجات' : 'Refresh products'}
                style={[local.refresh, { flexDirection: row, backgroundColor: colors.soft }]}>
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
          <View style={[local.product, { flexDirection: row, backgroundColor: colors.surface }]}>
            <Text style={[styles.align, local.name, { color: colors.ink }]}>{item.name}</Text>
            <Text style={[local.id, { backgroundColor: colors.soft, color: colors.accent }]}>{'#' + item.id}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 20, gap: 10 },
  header: { gap: 12, paddingVertical: 12 },
  title: { fontSize: 28, fontWeight: '700', flex: 1 },
  refresh: { minHeight: 44, borderRadius: 14, paddingHorizontal: 14, alignItems: 'center', gap: 6 },
  product: { alignItems: 'center', padding: 16, gap: 12, borderRadius: 16 },
  name: { flex: 1, fontSize: 17, fontWeight: '600' },
  id: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, writingDirection: 'ltr', fontVariant: ['tabular-nums'] },
});
