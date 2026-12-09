import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type PressableProps,
} from 'react-native';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'dark';

type IconComponent = React.ComponentType<{
  color?: string;
  size?: number;
  strokeWidth?: number;
}>;

interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: ButtonVariant;
  icon?: IconComponent;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  className?: string;
}

const containerByVariant: Record<ButtonVariant, string> = {
  primary: 'bg-brand-500 border border-brand-500',
  secondary: 'bg-mist border border-line',
  ghost: 'bg-transparent border border-line',
  danger: 'bg-brand-50 border border-brand-200',
  dark: 'bg-coal border border-coal',
};

const pressedByVariant: Record<ButtonVariant, string> = {
  primary: 'active:bg-brand-600',
  secondary: 'active:bg-line',
  ghost: 'active:bg-mist',
  danger: 'active:bg-brand-100',
  dark: 'active:bg-coal/90',
};

const textByVariant: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-ink',
  ghost: 'text-ink',
  danger: 'text-brand-600',
  dark: 'text-white',
};

const heightBySize = {
  sm: 'h-10 px-4',
  md: 'h-[50px] px-5',
  lg: 'h-[54px] px-6',
} as const;

const textBySize = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
} as const;

const iconBySize = {
  sm: 14,
  md: 16,
  lg: 18,
} as const;

const iconColor: Record<ButtonVariant, string> = {
  primary: '#FFFFFF',
  secondary: '#111111',
  ghost: '#111111',
  danger: '#A90A14',
  dark: '#FFFFFF',
};

export function Button({
  label,
  variant = 'primary',
  icon: Icon,
  iconPosition = 'right',
  loading = false,
  size = 'md',
  fullWidth = true,
  className = '',
  disabled,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const dimmed = Boolean(disabled) && !loading;
  const color = iconColor[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(isDisabled), busy: loading }}
      disabled={isDisabled}
      className={[
        'flex-row items-center justify-center gap-2 rounded-xl',
        heightBySize[size],
        containerByVariant[variant],
        pressedByVariant[variant],
        fullWidth ? 'w-full' : 'self-start',
        dimmed ? 'opacity-40' : '',
        className,
      ].join(' ')}
      {...rest}>
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : Icon && iconPosition === 'left' ? (
        <Icon color={color} size={iconBySize[size]} strokeWidth={2.2} />
      ) : null}
      <Text
        className={`font-semibold ${textBySize[size]} ${textByVariant[variant]}`}
        numberOfLines={1}>
        {label}
      </Text>
      {!loading && Icon && iconPosition === 'right' ? (
        <Icon color={color} size={iconBySize[size]} strokeWidth={2.2} />
      ) : null}
    </Pressable>
  );
}

interface IconButtonProps extends Omit<PressableProps, 'children'> {
  icon: IconComponent;
  color?: string;
  size?: number;
  containerClassName?: string;
  accessibilityLabel: string;
}

export function IconButton({
  icon: Icon,
  color = '#111111',
  size = 18,
  containerClassName = '',
  accessibilityLabel,
  ...rest
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={`h-10 w-10 items-center justify-center rounded-xl border border-line bg-paper active:bg-mist ${containerClassName}`}
      {...rest}>
      <Icon color={color} size={size} />
    </Pressable>
  );
}

export function LinkText({
  label,
  onPress,
  className = '',
}: {
  label: string;
  onPress: () => void;
  className?: string;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={8} className="flex-row items-center gap-1">
      <Text className={`font-medium text-sm text-brand-500 ${className}`}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Divider({ className = '' }: { className?: string }) {
  return <View className={`h-px w-full bg-line ${className}`} />;
}
