import React from 'react';
import { Text, View } from 'react-native';

type IconComponent = React.ComponentType<{
  color?: string;
  size?: number;
  strokeWidth?: number;
}>;

interface EmptyStateProps {
  icon: IconComponent;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <View className="items-center rounded-xl border border-line px-6 py-10">
      <View className="mb-4 h-11 w-11 items-center justify-center rounded-full bg-mist">
        <Icon color="#6B7280" size={20} strokeWidth={1.8} />
      </View>
      <Text className="text-center text-lg font-semibold text-ink">{title}</Text>
      <Text className="mt-1.5 max-w-[280px] text-center text-sm leading-5 text-muted">
        {description}
      </Text>
      {action ? <View className="mt-5 w-full max-w-[200px]">{action}</View> : null}
    </View>
  );
}
