import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, Info, XCircle } from 'lucide-react-native';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastPayload {
  id: number;
  message: string;
  variant: ToastVariant;
}

type ShowToast = (message: string, variant?: ToastVariant) => void;

const ToastContext = React.createContext<ShowToast>(() => {});

const variantStyles: Record<
  ToastVariant,
  { rail: string; icon: React.ReactNode }
> = {
  success: {
    rail: 'bg-success',
    icon: <CheckCircle2 color="#15803D" size={17} />,
  },
  error: {
    rail: 'bg-brand-500',
    icon: <XCircle color="#A90A14" size={17} />,
  },
  info: {
    rail: 'bg-info',
    icon: <Info color="#1D4ED8" size={17} />,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = React.useState<ToastPayload | null>(null);
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);
  const hideTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = React.useRef(1);

  const show = React.useCallback<ShowToast>((message, variant = 'success') => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
    }
    setToast({ id: nextId.current++, message, variant });
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }

    opacity.value = withTiming(1, { duration: 160 });
    translateY.value = withTiming(0, { duration: 200 });

    hideTimer.current = setTimeout(() => {
      opacity.value = withTiming(0, { duration: 160 });
      translateY.value = withTiming(12, { duration: 160 });
      hideTimer.current = setTimeout(() => setToast(null), 180);
    }, 2800);

    return () => {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }
    };
  }, [toast, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="none"
          style={[animatedStyle, { bottom: insets.bottom + 16 }]}
          className="absolute left-4 right-4">
          <View className="flex-row items-center gap-3 overflow-hidden rounded-xl border border-line bg-paper px-4 py-3">
            <View className={`absolute bottom-0 left-0 top-0 w-1 ${variantStyles[toast.variant].rail}`} />
            {variantStyles[toast.variant].icon}
            <Text className="flex-1 text-sm font-medium text-ink">
              {toast.message}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export const useToast = (): ShowToast => React.useContext(ToastContext);
