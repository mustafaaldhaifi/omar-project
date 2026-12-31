import { memberLayout } from '../member-layout';
import { useAppearance, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { adminPages, useIsAdmin } from '../admin';
import PageHeading from './PageHeading';

/** Show the selected administration area while its tools are being built. */
export default function AdminPage({ page }: { page: typeof adminPages[number] }) {
  const allowed = useIsAdmin();
  const { colors } = useAppearance();
  const { rtl } = useLanguage();
  if (!allowed) return null;
  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={[memberLayout.frame, memberLayout.content]}>
        <PageHeading title={rtl ? page.ar : page.en} />
        <Text style={{ color: colors.muted, textAlign: rtl ? 'right' : 'left' }}>
          {rtl ? 'لا توجد أدوات في هذا القسم حالياً.' : 'No tools are available in this section yet.'}
        </Text>
      </View>
    </SafeAreaView>
  );
}
