import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.9, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
    return () => cancelAnimation(opacity);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={animatedStyle}
      className={`rounded-md bg-line ${className}`}
    />
  );
}

export function OrderCardSkeleton() {
  return (
    <View className="mb-3 rounded-xl border border-line bg-paper p-4">
      <View className="mb-3 flex-row items-center justify-between">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-20 rounded-md" />
      </View>
      <Skeleton className="mb-2 h-4 w-40" />
      <Skeleton className="mb-4 h-3 w-full" />
      <View className="flex-row items-center justify-between border-t border-line pt-3">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-10 w-28 rounded-xl" />
      </View>
    </View>
  );
}
