import React from 'react';
import { Text, View } from 'react-native';

export type Tone = 'brand' | 'success' | 'warning' | 'info' | 'neutral';

const toneStyles: Record<Tone, { container: string; text: string; dot: string }> = {
  brand: {
    container: 'bg-brand-50',
    text: 'text-brand-600',
    dot: 'bg-brand-500',
  },
  success: {
    container: 'bg-success-soft',
    text: 'text-success',
    dot: 'bg-success',
  },
  warning: {
    container: 'bg-warning-soft',
    text: 'text-warning',
    dot: 'bg-warning',
  },
  info: {
    container: 'bg-info-soft',
    text: 'text-info',
    dot: 'bg-info',
  },
  neutral: {
    container: 'bg-mist',
    text: 'text-muted',
    dot: 'bg-muted',
  },
};

interface BadgeProps {
  label: string;
  tone?: Tone;
  withDot?: boolean;
  className?: string;
}

export function Badge({ label, tone = 'neutral', withDot = true, className = '' }: BadgeProps) {
  const style = toneStyles[tone];
  return (
    <View
      className={`flex-row items-center gap-1.5 rounded-md px-2 py-1 ${style.container} ${className}`}>
      {withDot ? (
        <View className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      ) : null}
      <Text className={`text-[11px] font-medium ${style.text}`}>{label}</Text>
    </View>
  );
}
