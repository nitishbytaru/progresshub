import React, { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { signOut } from './data';
import { DeleteRow } from './delete-row';
import { LogOut, ChartSpline, Dumbbell } from './icons';
import { DANGER, useTheme } from './theme';
import { Btn, Pair, Rule, Sheet } from './ui';
import { Facts } from './visual';

/**
 * The end of both profile pages. Sign out is a button of its own, and what erases things sits far below it in a red box,
 * so a thumb that misses one can't land on the other (user request, 2026-12-24). Both ask before they act.
 */
export function AccountEnd({ children }: { /** More rows that erase something, above Delete account. */ children?: ReactNode }) {
  const t = useTheme();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <View style={{ gap: 56 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={() => setAsking(true)} android_ripple={{ color: 'rgba(127,127,127,0.35)' }} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: t.pill, borderWidth: 1, borderColor: t.muted, overflow: 'hidden' }}>
        <LogOut size={20} color={t.text} />
        <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 16 }}>Sign out</Text>
      </Pressable>
      <View accessibilityLabel="Erase" style={{ borderWidth: 1, borderColor: DANGER, borderRadius: 16, overflow: 'hidden' }}>
        {children ? <>{children}<Rule /></> : null}
        <DeleteRow />
      </View>
      {asking ? (
        <Sheet title="Sign out?" onClose={() => setAsking(false)}>
          <Facts say="Your logs stay in your account." items={[{ Icon: ChartSpline, label: 'X logs', state: 'keep' }, { Icon: Dumbbell, label: 'Fit logs', state: 'keep' }]} />
          <Pair>
            <Btn kind="outline" label="Stay" onPress={() => setAsking(false)} />
            <Btn label="Sign out" busy={busy} onPress={async () => { setBusy(true); await signOut().finally(() => setBusy(false)); }} />
          </Pair>
        </Sheet>
      ) : null}
    </View>
  );
}
