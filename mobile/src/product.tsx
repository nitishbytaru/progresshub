import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCross } from './crossing';
import type { Theme } from './theme';

export type Product = 'X' | 'Fit';
const KEY = 'product';

type ProductValue = { product: Product | null; ready: boolean; choose: (p: Product) => void };
const ProductContext = createContext<ProductValue>({ product: null, ready: false, choose: () => undefined });
export const useProduct = () => useContext(ProductContext);

/** Remembers which half of the app was used last, so the next launch opens there. Null until the first choice. */
export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(saved => {
        if (saved === 'X' || saved === 'Fit') setProduct(saved);
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const choose = useCallback((p: Product) => {
    setProduct(p);
    AsyncStorage.setItem(KEY, p).catch(() => undefined);
  }, []);

  const value = useMemo(() => ({ product, ready, choose }), [product, ready, choose]);
  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}

const OPTIONS: { value: Product; label: string; name: string }[] = [
  { value: 'X', label: 'X', name: 'X impressions' },
  { value: 'Fit', label: 'Fit', name: 'Fitness' },
];

/** X | Fit, in the header. Takes its theme as a prop because stack headers render outside the ThemeProvider. */
export function ProductSwitch({ on, theme: t, onPick }: { on: Product | null; theme: Theme; onPick: (p: Product) => void }) {
  const cross = useCross();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Switch app" style={{ flexDirection: 'row', marginHorizontal: 12 }}>
      {/* The border is drawn 6dp inside the 48dp touch targets. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 6, bottom: 6, left: 0, right: 0, borderWidth: 1, borderColor: t.line, borderRadius: t.radius }} />
      {OPTIONS.map(o => {
        const active = o.value === on;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={o.name}
            onPress={() => {
              Keyboard.dismiss();
              if (active) onPick(o.value);
              else cross(o.value, () => onPick(o.value));
            }}
            style={{ minWidth: 48, height: 48, paddingVertical: 6 }}>
            {({ pressed }) => (
              <View style={{ flex: 1, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderRadius: t.radius, backgroundColor: active ? t.accent : pressed ? t.soft : 'transparent' }}>
                <Text maxFontSizeMultiplier={1.3} style={{ color: active ? t.accentInk : t.text, fontFamily: t.bold, fontSize: 14 }}>{o.label}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
