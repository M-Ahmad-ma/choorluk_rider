import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { DeliveryTab } from '../../types';

interface DeliveryTabsProps {
  value: DeliveryTab;
  counts: Record<DeliveryTab, number>;
  onChange: (tab: DeliveryTab) => void;
}

const tabs: Array<{ key: DeliveryTab; label: string }> = [
  { key: 'active', label: 'Active' },
  { key: 'today', label: 'Today' },
];

export function DeliveryTabs({ value, counts, onChange }: DeliveryTabsProps) {
  return (
    <View className="flex-row border-b border-line">
      {tabs.map(tab => {
        const selected = tab.key === value;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChange(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            className="mr-6 flex-1 pb-2.5 active:opacity-60">
            <View className="flex-row items-center gap-1.5">
              <Text
                className={`text-sm font-medium ${
                  selected ? 'text-ink' : 'text-muted'
                }`}>
                {tab.label}
              </Text>
              <Text className="text-xs text-muted">{counts[tab.key]}</Text>
            </View>
            <View
              className={`mt-2 h-0.5 rounded-full ${
                selected ? 'bg-brand-500' : 'bg-transparent'
              }`}
            />
          </Pressable>
        );
      })}
    </View>
  );
}
