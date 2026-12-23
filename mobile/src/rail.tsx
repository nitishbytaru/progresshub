import React from 'react';
import { Pressable, ScrollView, StatusBar, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, useMe } from './avatar';
import { LogButton } from './log-plate';
import { ProductSwitch, type Product } from './product';
import type { Theme } from './theme';
import { useLayout } from './ui';

/**
 * The left edge of every wide or short window: switch product, log, the tabs, your account. It takes the place of the
 * header and the tab bar, so a phone on its side keeps its height, and the log button never covers a number.
 */
export function Rail({ state, descriptors, navigation, on, theme: t, account }: BottomTabBarProps & { on: Product; theme: Theme; account: string }) {
  const { top, bottom, left } = useSafeAreaInsets();
  const { short } = useLayout();
  const me = useMe();
  return (
    <View style={{ width: 84 + left, paddingLeft: left, borderRightWidth: 1, borderColor: t.line, backgroundColor: t.bg }}>
      <StatusBar hidden={short} />
      {/* Scrolls only on the smallest phones, or with a large display size. */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'space-between', paddingTop: top + (short ? 4 : 16), paddingBottom: bottom + (short ? 2 : 16) }}>
      <View style={{ alignItems: 'center', gap: short ? 0 : 20 }}>
        <ProductSwitch compact on={on} theme={t} onPick={p => navigation.navigate(p)} />
        <LogButton on={on} />
      </View>
      <View accessibilityRole="tablist" style={{ alignSelf: 'stretch', gap: short ? 0 : 12 }}>
        {state.routes.map((route, i) => {
          const { options } = descriptors[route.key];
          const focused = state.index === i;
          const color = focused ? t.text : t.muted;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.title}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
              }}
              android_ripple={{ color: t.soft }}
              style={{ minHeight: short ? 52 : 64, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              {/* The lit tab carries a bar on the rail's edge. */}
              {focused ? <View style={{ position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, backgroundColor: t.accent }} /> : null}
              {options.tabBarIcon?.({ focused, color, size: 22 })}
              {typeof options.tabBarLabel === 'function' ? options.tabBarLabel({ focused, color, position: 'below-icon', children: options.title ?? route.name }) : null}
            </Pressable>
          );
        })}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => navigation.navigate(account)} android_ripple={{ color: t.soft, borderless: true, radius: 24 }} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ borderRadius: 20, borderWidth: 1, borderColor: t.line }}><Avatar src={me?.avatar_url ?? null} name={me?.display_name || me?.handle || ''} size={36} theme={t} /></View>
      </Pressable>
      </ScrollView>
    </View>
  );
}
