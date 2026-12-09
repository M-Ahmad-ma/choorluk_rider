import React from 'react';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { StatusBar, type StatusBarStyle } from 'react-native';

interface ScreenProps {
  children: React.ReactNode;
  className?: string;
  edges?: Edge[];
  statusBarStyle?: StatusBarStyle;
}

export function Screen({
  children,
  className = '',
  edges = ['top'],
  statusBarStyle = 'dark-content',
}: ScreenProps) {
  return (
    <SafeAreaView edges={edges} className={`flex-1 bg-paper ${className}`}>
      <StatusBar barStyle={statusBarStyle} />
      {children}
    </SafeAreaView>
  );
}
