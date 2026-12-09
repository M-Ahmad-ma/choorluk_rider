import React, { useState } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { AlertCircle } from 'lucide-react-native';

type IconComponent = React.ComponentType<{
  color?: string;
  size?: number;
  strokeWidth?: number;
}>;

interface TextFieldProps extends TextInputProps {
  label: string;
  icon?: IconComponent;
  error?: string;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
}

export function TextField({
  label,
  icon: Icon,
  error,
  rightSlot,
  containerClassName = '',
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);

  const borderClass = error
    ? 'border-brand-500'
    : focused
      ? 'border-brand-500'
      : 'border-line';

  return (
    <View className={containerClassName}>
      <Text className="mb-1.5 text-sm font-medium text-ink">{label}</Text>
      <View
        className={`h-14 flex-row items-center gap-3 rounded-xl border bg-paper px-4 ${borderClass}`}>
        {Icon ? (
          <Icon
            color={error ? '#A90A14' : focused ? '#A90A14' : '#6B7280'}
            size={17}
            strokeWidth={2}
          />
        ) : null}
        <TextInput
          className="flex-1 text-base text-ink"
          placeholderTextColor="#9CA3AF"
          selectionColor="#A90A14"
          cursorColor="#A90A14"
          onFocus={event => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...rest}
        />
        {rightSlot}
      </View>
      {error ? (
        <View className="mt-1.5 flex-row items-center gap-1.5">
          <AlertCircle color="#A90A14" size={12} />
          <Text className="flex-1 text-xs text-brand-600">{error}</Text>
        </View>
      ) : null}
    </View>
  );
}
