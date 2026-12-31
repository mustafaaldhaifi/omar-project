import { SettingsScreen, useAppearance, useLanguage } from '@mustafaaldhaifi/auth-ui';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HomeBackButton } from '../components/PageHeading';
import { memberLayout, memberRow } from '../member-layout';

export default function SettingsPage() {
  const { colors } = useAppearance();
  const { rtl } = useLanguage();

  return <View style={{ flex: 1, backgroundColor: colors.canvas }}>
    <SafeAreaView edges={['left', 'right']}>
      <View style={[memberLayout.frame, memberRow(rtl), { paddingTop: 12 }]}>
        <HomeBackButton />
      </View>
    </SafeAreaView>
    <SettingsScreen />
  </View>;
}
