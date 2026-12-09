import { Platform, type TextStyle } from 'react-native';

/**
 * The choorluk.com site uses the platform system stack for copy and a system
 * mono stack for figures. React Native has no generic "monospace" family on
 * iOS, so resolve that once here and reuse the style for money/codes/ETA.
 */
export const monoText: TextStyle = {
  fontFamily: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
  fontVariant: ['tabular-nums'],
};
