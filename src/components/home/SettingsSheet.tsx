import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { LogOut, Phone, Plus } from 'lucide-react-native';
import { Avatar, Button, Sheet } from '../ui';
import { initialsOf } from '../../lib/format';
import type { Rider } from '../../types';

interface SettingsSheetProps {
  visible: boolean;
  rider: Rider;
  onClose: () => void;
  onAddRestaurant: () => void;
  onLogout: () => void;
}

export function SettingsSheet({
  visible,
  rider,
  onClose,
  onAddRestaurant,
  onLogout,
}: SettingsSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Settings">
      <View className="flex-row items-center gap-4">
        <Avatar
          initials={initialsOf(rider.name)}
          size="lg"
          online={rider.on_duty}
        />
        <View className="flex-1">
          <Text className="text-lg font-semibold text-ink">{rider.name}</Text>
          <Text className="mt-0.5 text-sm text-muted">{rider.phone}</Text>
          <Text className="mt-0.5 text-xs text-muted">
            {rider.on_duty ? 'On duty' : 'Off duty'}
          </Text>
        </View>
      </View>

      <View className="mt-5">
        <Text className="mb-2 text-sm font-medium text-muted">
          Restaurants
        </Text>
        <View className="overflow-hidden rounded-xl border border-line">
          {rider.restaurants.length === 0 ? (
            <Text className="px-4 py-3.5 text-sm text-muted">
              No restaurants paired yet.
            </Text>
          ) : (
            rider.restaurants.map((restaurant, index) => (
              <View
                key={restaurant.slug}
                className={`flex-row items-center gap-3 px-4 py-3 ${
                  index > 0 ? 'border-t border-line' : ''
                }`}>
                <View className="flex-1">
                  <Text className="text-sm font-medium text-ink">
                    {restaurant.name}
                  </Text>
                  <Text className="mt-0.5 text-xs text-muted" numberOfLines={1}>
                    {restaurant.address}
                  </Text>
                </View>
                {restaurant.phone ? (
                  <Pressable
                    onPress={() =>
                      Linking.openURL(
                        `tel:${restaurant.phone.replace(/\s/g, '')}`,
                      )
                    }
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${restaurant.name}`}
                    className="h-9 w-9 items-center justify-center rounded-lg bg-mist active:bg-line">
                    <Phone color="#111111" size={15} />
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
        </View>
      </View>

      <Button
        label="Add restaurant"
        variant="secondary"
        icon={Plus}
        onPress={onAddRestaurant}
        className="mt-5"
      />
      <Button
        label="Log out"
        variant="danger"
        icon={LogOut}
        onPress={onLogout}
        className="mt-2.5"
      />
    </Sheet>
  );
}
