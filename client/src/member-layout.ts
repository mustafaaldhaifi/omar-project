import { Platform, StyleSheet, type ViewStyle } from 'react-native';

export const memberLayout = StyleSheet.create({
  frame: { width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 16 },
  content: { paddingTop: 12, paddingBottom: 28, gap: 12 },
  title: { fontSize: 23, lineHeight: 32, fontWeight: '700' },
});

// Set the reading direction once per row, including rows in modal portals.
export function memberRow(rtl: boolean): ViewStyle {
  const direction = rtl ? 'rtl' : 'ltr';
  return { flexDirection: 'row', ...(Platform.OS === 'web' ? { writingDirection: direction } : { direction }) };
}
