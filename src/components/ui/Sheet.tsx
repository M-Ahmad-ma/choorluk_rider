import React, { useEffect, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  showHandle?: boolean;
}

export function Sheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  showHandle = true,
}: SheetProps) {
  const insets = useSafeAreaInsets();
  const openedAt = useRef(0);

  useEffect(() => {
    if (visible) {
      openedAt.current = Date.now();
    }
  }, [visible]);

  const closeFromBackdrop = () => {
    // Prevent the tail of the opening tap from immediately closing the sheet.
    if (Date.now() - openedAt.current > 350) {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close sheet"
          onPress={closeFromBackdrop}
          className="absolute inset-0 bg-coal/40"
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            className="rounded-t-2xl border border-b-0 border-line bg-paper px-5 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 16) + 6 }}>
            {showHandle ? (
              <View className="mb-4 h-1 w-9 self-center rounded-full bg-line" />
            ) : null}
            {title ? (
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-4">
                  <Text className="text-xl font-semibold text-ink">{title}</Text>
                  {subtitle ? (
                    <Text className="mt-1 text-sm text-muted">{subtitle}</Text>
                  ) : null}
                </View>
                <Pressable
                  onPress={onClose}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss"
                  className="h-9 w-9 items-center justify-center rounded-lg bg-mist active:bg-line">
                  <X color="#111111" size={16} />
                </Pressable>
              </View>
            ) : null}
            <View className={title ? 'pt-5' : ''}>{children}</View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
