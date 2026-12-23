import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Mark } from './brand';
import { useCross } from './crossing';
import { ArrowLeftRight } from './icons';
import { plates, race, type Theme } from './theme';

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

const NAME: Record<Product, string> = { X: 'X', Fit: 'FIT' };
/** Each app's name in its own display type, sized to stand on the same line. */
const WORD = { X: { fontFamily: race.display, fontSize: 22 }, Fit: { fontFamily: plates.display, fontSize: 20, letterSpacing: 0.8 } };

/**
 * The logo and name are the way to the other app, as in the website's header. While it is held, the last word is
 * the app it opens. Takes its theme as a prop because stack headers render outside the ThemeProvider.
 */
export function ProductSwitch({ on, theme: t, page, compact, onPick }: { on: Product; theme: Theme; /** On the rail: the mark over the app's own word. */ compact?: boolean; /** The open page, in small type under the name. */ page?: string; onPick: (p: Product) => void }) {
  const cross = useCross();
  const to: Product = on === 'X' ? 'Fit' : 'X';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`progresshub ${NAME[on]}. Switch to ${to}`}
      onPress={() => {
        Keyboard.dismiss();
        cross(to, () => onPick(to));
      }}
      style={compact ? { width: 72, height: 60, alignItems: 'center', justifyContent: 'center', gap: 2 } : { height: 48, marginHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {({ pressed }) => compact ? (
        <>
          <Mark size={32} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text allowFontScaling={false} style={{ color: t.text, includeFontPadding: false, ...WORD[pressed ? to : on], fontSize: 17 }}>{NAME[pressed ? to : on]}</Text>
            <ArrowLeftRight size={12} color={t.muted} strokeWidth={2.25} />
          </View>
        </>
      ) : (
        <>
          <Mark size={30} />
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.bold, fontSize: 16, letterSpacing: -0.3 }}>progresshub</Text>
              <Text allowFontScaling={false} style={{ color: t.text, includeFontPadding: false, ...WORD[pressed ? to : on] }}>{NAME[pressed ? to : on]}</Text>
            </View>
            {page ? <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.body, fontSize: 12, lineHeight: 14, includeFontPadding: false }}>{page}</Text> : null}
          </View>
          <View style={{ width: 28, height: 28, borderRadius: 6, borderWidth: 1, borderColor: pressed ? t.text : t.line, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeftRight size={14} color={t.text} strokeWidth={2.25} />
          </View>
        </>
      )}
    </Pressable>
  );
}
