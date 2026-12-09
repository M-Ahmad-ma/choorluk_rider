import React from 'react';
import { LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ToastProvider } from './src/components/ui';
import './global.css';

// react-native-css-interop still uses ImageBackground internally; the badge
// covers the order actions in dev, so silence that one library warning.
LogBox.ignoreLogs(['ImageBackground is deprecated']);

export default function App() {
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <RootNavigator />
      </ToastProvider>
    </SafeAreaProvider>
  );
}
