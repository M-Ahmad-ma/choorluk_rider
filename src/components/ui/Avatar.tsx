import React from 'react';
import { Text, View } from 'react-native';

type Size = 'sm' | 'md' | 'lg';

const sizeMap: Record<Size, { box: string; text: string }> = {
  sm: { box: 'h-9 w-9', text: 'text-sm' },
  md: { box: 'h-11 w-11', text: 'text-lg' },
  lg: { box: 'h-16 w-16', text: 'text-2xl' },
};

interface AvatarProps {
  initials: string;
  size?: Size;
  online?: boolean;
  className?: string;
}

export function Avatar({ initials, size = 'md', online = false, className = '' }: AvatarProps) {
  const dims = sizeMap[size];
  return (
    <View className={`relative ${className}`}>
      <View
        className={`${dims.box} items-center justify-center rounded-full border border-line bg-white`}>
        <Text className={`${dims.text} font-semibold text-brand-600`}>
          {initials}
        </Text>
      </View>
      {online ? (
        <View className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-success" />
      ) : null}
    </View>
  );
}
