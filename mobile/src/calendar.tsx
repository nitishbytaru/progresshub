import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fmtDate } from '../../src/lib/format';
import { WEEKDAYS } from '../../src/lib/gain-weeks';
import { addDays, toUTC } from '../../src/lib/progress';
import { ChevronLeft, ChevronRight } from './icons';
import { useTheme } from './theme';
import { H, IconBtn, Muted } from './ui';

const shift = (month: string, by: number) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + by, 1)).toISOString().slice(0, 10);
const title = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** One month, Monday first. Days outside min–max can't be picked. */
export function MonthPicker({ value, min, max, onPick }: { value: string; min: string; max: string; onPick: (day: string) => void }) {
  const t = useTheme();
  const [month, setMonth] = useState(`${value.slice(0, 7)}-01`);
  const start = addDays(month, -((new Date(toUTC(month)).getUTCDay() + 6) % 7));
  const back = month > min;
  const on = shift(month, 1) <= max;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ opacity: back ? 1 : 0.3 }}><IconBtn label="Previous month" onPress={() => back && setMonth(shift(month, -1))}><ChevronLeft size={22} color={t.text} /></IconBtn></View>
        <H>{title.format(toUTC(month))}</H>
        <View style={{ opacity: on ? 1 : 0.3 }}><IconBtn label="Next month" onPress={() => on && setMonth(shift(month, 1))}><ChevronRight size={22} color={t.text} /></IconBtn></View>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {WEEKDAYS.map(d => <View key={d} style={{ flex: 1, alignItems: 'center' }}><Muted lines={1} style={{ fontSize: 12 }}>{d}</Muted></View>)}
      </View>
      {Array.from({ length: 6 }, (_, w) => addDays(start, w * 7)).map(first => (
        // Always six rows, so the arrows stay under the thumb.
        <View key={first} style={{ flexDirection: 'row', minHeight: 48 }}>
          {Array.from({ length: 7 }, (_, i) => addDays(first, i)).map(d => {
            if (d.slice(0, 7) !== month.slice(0, 7)) return <View key={d} style={{ flex: 1 }} />;
            const picked = d === value;
            const off = d < min || d > max;
            return (
              <Pressable key={d} disabled={off} accessibilityRole="button" accessibilityLabel={fmtDate(d)} accessibilityState={{ selected: picked, disabled: off }} onPress={() => onPick(d)} style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: t.radius, backgroundColor: picked ? t.accent : 'transparent' }}>
                <Text maxFontSizeMultiplier={1.3} style={{ color: picked ? t.accentInk : t.text, opacity: off ? 0.3 : 1, fontFamily: t.bold, fontSize: 15 }}>{Number(d.slice(8))}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const PAGE = 12;
/** A calendar of years only: twelve to a page. Years outside min–max can't be picked. */
export function YearPicker({ value, min, max, start, onPick }: { value: number | null; min: number; max: number; /** The year whose page opens when nothing is picked yet. */ start: number; onPick: (year: number) => void }) {
  const t = useTheme();
  const [page, setPage] = useState(Math.floor(((value ?? start) - min) / PAGE));
  const first = min + page * PAGE;
  const back = page > 0;
  const on = first + PAGE <= max;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ opacity: back ? 1 : 0.3 }}><IconBtn label="Earlier years" onPress={() => back && setPage(page - 1)}><ChevronLeft size={22} color={t.text} /></IconBtn></View>
        <H>{`${first} – ${first + PAGE - 1}`}</H>
        <View style={{ opacity: on ? 1 : 0.3 }}><IconBtn label="Later years" onPress={() => on && setPage(page + 1)}><ChevronRight size={22} color={t.text} /></IconBtn></View>
      </View>
      {[0, 4, 8].map(row => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {[0, 1, 2, 3].map(i => {
            const year = first + row + i;
            const picked = year === value;
            const off = year > max;
            return (
              <Pressable key={year} disabled={off} accessibilityRole="button" accessibilityLabel={String(year)} accessibilityState={{ selected: picked, disabled: off }} onPress={() => onPick(year)} style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: t.radius, backgroundColor: picked ? t.accent : 'transparent' }}>
                <Text maxFontSizeMultiplier={1.3} style={{ color: picked ? t.accentInk : t.text, opacity: off ? 0.3 : 1, fontFamily: t.bold, fontSize: 17 }}>{year}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
