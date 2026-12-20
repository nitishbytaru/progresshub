import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProduct } from '../product';
import { lime, plates } from '../theme';

const PLATE_COLORS = ['#d7262e', '#1e5bc6', '#2f8f4e', '#f2711c', '#8b4fd8', '#f2c230'];

/** First launch only. After that the app opens on the last one used and the header switches. */
export function ChooserScreen() {
  const { choose } = useProduct();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const wide = width > height;
  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: lime.bg }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Open the X impressions tracker" onPress={() => choose('X')} android_ripple={{ color: lime.soft }} style={{ flex: 1, padding: 24, paddingTop: 24 + insets.top, paddingLeft: 24 + insets.left, paddingBottom: 24 + (wide ? insets.bottom : 0), justifyContent: 'flex-end', gap: 8 }}>
        <Text maxFontSizeMultiplier={1.2} style={{ color: lime.accent, fontFamily: lime.display, fontSize: 72, lineHeight: 80, letterSpacing: -2 }}>500K</Text>
        <View style={{ height: 8, borderRadius: 8, backgroundColor: lime.track }}><View style={{ width: '72%', height: 8, borderRadius: 8, backgroundColor: lime.accent }} /></View>
        <Text style={{ color: lime.text, fontFamily: lime.bold, fontSize: 26, marginTop: 8 }}>One finish line.</Text>
        <Text style={{ color: lime.muted, fontFamily: lime.body, fontSize: 16, lineHeight: 23 }}>Log your X impressions and race every creator.</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Open progresshub fit" onPress={() => choose('Fit')} android_ripple={{ color: plates.soft }} style={{ flex: 1, padding: 24, paddingBottom: 24 + insets.bottom, paddingRight: 24 + insets.right, justifyContent: 'flex-end', gap: 12, backgroundColor: plates.bg, [wide ? 'borderLeftWidth' : 'borderTopWidth']: 1, borderColor: plates.track }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {PLATE_COLORS.map(c => <View key={c} style={{ width: 34, height: 34, borderRadius: 34, borderWidth: 4, borderColor: 'rgba(0,0,0,0.3)', backgroundColor: c }} />)}
        </View>
        <Text maxFontSizeMultiplier={1.2} style={{ color: plates.text, fontFamily: plates.display, fontSize: 60, lineHeight: 60 }}>LOG IT. LIFT IT.</Text>
        <Text style={{ color: plates.muted, fontFamily: plates.body, fontSize: 16, lineHeight: 23 }}>Weigh in, train and eat.</Text>
      </Pressable>
    </View>
  );
}
