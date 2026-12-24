import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, Text, TextInput, Vibration, View } from 'react-native';
import type { Exercise } from '../../src/lib/fit-exercises';
import { maxReps, numText, rowGap, rowKg, type Row, holdText, lighter, setText, stepOf } from '../../src/lib/fit-sheet';
import type { Unit } from '../../src/lib/fit-units';
import { AIMS, type Aim } from './fit-data';
import { Big } from './fit-kit';
import { ChevronRight, Minus, Plus, Trash2, X } from './icons';
import { LoadBar } from './load-bar';
import { RepPlate } from './rep-plate';
import NativeSounds from './specs/NativeSounds';
import { useTheme } from './theme';
import { Btn, IconBtn, Muted, Pick, Rule, Sheet, useLayout } from './ui';
import { uuid } from './uuid';

export { holdText, lighter, setText, stepOf };
/** Why a set can't be logged, in words. */
export const gapText = (gap: 'weight' | 'reps', r: Pick<Row, 'weight' | 'kg'>, unit: Unit, timed?: boolean) =>
  gap === 'weight' ? (rowKg(r, unit) > 600 ? `${unit === 'lb' ? '1,320 lb' : '600 kg'} is the most for one set.` : 'How heavy?') : timed ? 'A hold is 1 second to 1 hour.' : 'Reps must be 1 to 100.';
const numOf = (text: string) => Number(text.replace(',', '.')) || 0;

type StepperProps = { label: string; text: string; step: number; max: number; decimal?: boolean; empty?: string; small?: boolean; /** Minus stops at a written 0 instead of clearing the field. */ zero?: boolean; under: ReactNode; inputRef?: React.Ref<React.ComponentRef<typeof TextInput>>; onText: (text: string) => void };
/** A big number with minus and plus. It can also be typed. */
export function Stepper({ label, text, step, max, decimal, empty = '–', small, zero, under, inputRef, onText }: StepperProps) {
  const t = useTheme();
  const bump = (d: 1 | -1) => {
    const n = numOf(text) / step;
    const to = Math.min(max, Math.max(0, (d > 0 ? Math.floor(n + 1e-6) + 1 : Math.ceil(n - 1e-6) - 1) * step));
    onText(to > 0 || zero ? String(Math.round(to * 10) / 10) : '');
  };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconBtn label={`${label}: ${step} less`} onPress={() => bump(-1)}><Minus size={22} color={t.text} /></IconBtn>
        <TextInput disableFullscreenUI
          ref={inputRef}
          accessibilityLabel={label}
          value={text}
          placeholder={empty}
          placeholderTextColor={t.muted}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          returnKeyType="done"
          selectTextOnFocus
          selectionColor={t.muted}
          cursorColor={t.accent}
          maxFontSizeMultiplier={1.1}
          onChangeText={v => onText(decimal ? v.replace(/[^\d.,]/g, '').slice(0, 6) : v.replace(/[^\d.,]/g, '').slice(0, String(max).length))}
          style={{ flex: 1, minWidth: 0, padding: 0, textAlign: 'center', color: t.text, fontFamily: t.num, fontSize: small ? 34 : text.length > 4 ? 46 : 60, height: small ? 48 : 70, includeFontPadding: false, fontVariant: ['tabular-nums'] }}
        />
        <IconBtn label={`${label}: ${step} more`} onPress={() => bump(1)}><Plus size={22} color={t.text} /></IconBtn>
      </View>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>{under}</View>
    </View>
  );
}

const RING_MAX = 236;
/** A hold has no reps to cut the plate into: twelve slices, filled by the clock. */
export const HOLD_CUTS = 12;
const READY = 3;
export type HoldHandle = { start: () => void; stop: () => void; /** Adds the seconds held past the target. */ longer: () => void };
/** What the bar under a running hold says. */
export type HoldBar = { label: 'Cancel' | 'Stop' | 'Done'; extra: number };
/**
 * The timer for a hold: three seconds to get down, then the plate fills to your target, buzzes and logs it. It keeps
 * counting, so a longer hold can be added. It reads the clock, not its own ticks, so a paused screen can't shorten a hold.
 */
export function HoldTimer({ small, target, color, handle, ready, onRun, onLog, onLonger, onTarget }: { /** The keyboard is up: without the ring, the button stays above it. */ small?: boolean; target: number; color: string; handle: React.RefObject<HoldHandle | null>; /** False when the set can't be saved yet: said before you hold, not after. */ ready: () => boolean; onRun: (bar: HoldBar | null) => void; onLog: (sec: number) => void; onLonger: (sec: number) => void; onTarget: () => void }) {
  const { short, rail, height } = useLayout();
  // A phone on its side still shows the whole ring and its button.
  const RING = short ? Math.max(150, Math.min(210, height * 0.46)) : rail ? 320 : RING_MAX;
  const t = useTheme();
  const [from, setFrom] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const logged = useRef(false);
  const shown = useRef('');
  const live = useRef({ onLog, onRun, target });
  live.current = { onLog, onRun, target };
  const sec = from === null ? 0 : (now - from) / 1000;
  const end = () => { setFrom(null); logged.current = false; shown.current = ''; onRun(null); };
  useEffect(() => {
    if (from === null) return;
    NativeSounds?.keepAwake?.(true);
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      const s = (at - from) / 1000;
      if (s >= live.current.target && !logged.current) {
        logged.current = true;
        Vibration.vibrate([0, 350, 150, 350]);
        live.current.onLog(live.current.target);
      }
      // Nobody is holding any more.
      if (s > live.current.target + 600) { setFrom(null); logged.current = false; shown.current = ''; live.current.onRun(null); }
    }, 200);
    return () => { clearInterval(timer); NativeSounds?.keepAwake?.(false); };
  }, [from]);
  const start = () => { if (!ready()) return; const at = Date.now(); logged.current = false; setNow(at); setFrom(at + READY * 1000); };
  const stop = () => {
    const s = from === null ? 0 : Math.floor((Date.now() - from) / 1000);
    if (!logged.current && s >= 1) onLog(Math.min(s, target));
    end();
  };
  const whole = Math.floor(sec);
  const over = from !== null && sec >= target;
  handle.current = { start: () => { if (from === null) start(); }, stop: () => { if (from !== null) stop(); }, longer: () => { if (over && whole > target) { onLonger(whole); end(); } } };
  // The buttons stand on the page's bar: tell it when they change.
  const label = from === null ? null : over ? 'Done' : sec < 1 ? 'Cancel' : 'Stop';
  const extra = over ? whole - target : 0;
  useEffect(() => {
    const key = label ? `${label}${extra}` : '';
    if (key === shown.current) return;
    shown.current = key;
    live.current.onRun(label && { label, extra });
  }, [label, extra]);
  const big = from === null ? holdText(target) : sec < 0 ? String(Math.ceil(-sec)) : over ? `+${whole - target}` : holdText(whole);
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      {small && from === null ? null : <><Pressable accessibilityRole="button" accessibilityLabel={from === null ? `Hold for ${holdText(target)}. Change it` : `${big}`} disabled={from !== null} onPress={onTarget} style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}>
        <RepPlate size={RING} parts={[{ reps: Math.max(0, Math.min(target, sec)), kg: 0 }]} of={target} cuts={HOLD_CUTS} color={color}>
          <Big size={Math.round((42 * RING) / RING_MAX)}>{big}</Big>
        </RepPlate>
      </Pressable>
      <View style={{ minHeight: 24, justifyContent: 'center' }}>
        {from === null ? <View importantForAccessibility="no" style={{ flexDirection: 'row', alignItems: 'center' }}><Muted>Change the time</Muted><ChevronRight size={16} color={t.muted} /></View> : <Muted>{sec < 0 ? 'Get ready' : over ? 'Logged' : `of ${holdText(target)}`}</Muted>}
      </View>
      </>}
    </View>
  );
}

const CHOICES: Record<Aim, number[]> = { reps: [8, 10, 12, 15, 20], hold: [30, 40, 60, 90, 120] };
/** Reps in a set, or seconds in a hold: one number for every exercise. */
export function AimSheet({ aim, value, color, onPick, onClose }: { aim: Aim; value: number; color?: string; onPick: (n: number) => void; onClose: () => void }) {
  const t = useTheme();
  const [text, type] = useState(String(value));
  const n = Number(text);
  const ok = Number.isInteger(n) && n >= 1 && n <= AIMS[aim].max;
  return (
    <Sheet title={aim === 'reps' ? 'Reps per set' : 'Hold for'} onClose={onClose}>
      {aim === 'reps' ? <View style={{ alignItems: 'center' }}><RepPlate size={150} parts={[{ reps: ok ? n : 0, kg: 0 }]} of={ok ? n : 1} color={color ?? t.accent} /></View> : null}
      <Pick label="Common choices" options={CHOICES[aim].map(x => ({ value: String(x), label: aim === 'hold' ? holdText(x) : String(x) }))} isOn={v => v === text} onPick={v => { onPick(Number(v)); onClose(); }} />
      <Rule />
      <Stepper label={aim === 'reps' ? 'Reps per set' : 'Seconds'} text={text} step={aim === 'reps' ? 1 : 5} max={AIMS[aim].max} under={<Muted>{aim === 'reps' ? 'for every exercise' : 'seconds'}</Muted>} onText={type} />
      <Btn label="Set" disabled={!ok} onPress={() => { onPick(n); onClose(); }} />
      {ok ? null : <Text accessibilityRole="alert" style={{ color: t.text, fontFamily: t.bold, fontSize: 14 }}>{`1 to ${AIMS[aim].max}`}</Text>}
    </Sheet>
  );
}

/** One logged set, to put right: each weight it was done with, a lighter part to add, or the whole set off. */
export function SetSheet({ title, ex, aim, rows: start, unit, onSave, onRemove, onClose }: { title: string; ex?: Exercise; aim: number; rows: Row[]; unit: Unit; onSave: (rows: Row[]) => void; onRemove: () => void; onClose: () => void }) {
  const t = useTheme();
  const [rows, setRows] = useState(start);
  const timed = ex?.timed;
  const edit = (id: string, patch: Partial<Row>) => setRows(rs => rs.map(r => (r.id === id ? { ...r, ...patch } : r)));
  const wrong = rows.map(r => ({ r, gap: rowGap(r, unit, ex?.bodyweight, timed) })).find(x => x.gap);
  const last = rows[rows.length - 1];
  const kg = rowKg(last, unit);
  const add = () => setRows(rs => [...rs, { id: uuid(), weight: String(lighter(numOf(last.weight), unit)), reps: '', done: true, drop: true }]);
  return (
    <Sheet title={title} onClose={onClose}>
      <View style={{ alignItems: 'center' }}><RepPlate size={120} parts={rows.map(r => ({ reps: Number(r.reps) || 0, kg: rowKg(r, unit) }))} of={aim} cuts={timed ? HOLD_CUTS : undefined} color={ex?.color ?? t.accent} /></View>
      {rows.map((r, i) => (
        <View key={r.id} style={{ gap: 6 }}>
          {i ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Muted>Then lighter</Muted>
              <View style={{ marginRight: -14 }}><IconBtn label={`Remove part ${i + 1}`} onPress={() => setRows(rs => rs.filter(x => x.id !== r.id))}><X size={18} color={t.muted} /></IconBtn></View>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Stepper small label={`Part ${i + 1}: weight in ${unit}`} text={r.weight} step={stepOf(unit)} max={unit === 'lb' ? 1320 : 600} decimal zero={!ex?.bodyweight} empty={ex?.bodyweight ? 'BW' : '–'} under={<Muted>{ex?.bodyweight ? `+ ${unit}` : unit}</Muted>} onText={weight => edit(r.id, { weight, kg: undefined })} />
            <Stepper small label={`Part ${i + 1}: ${timed ? 'seconds' : 'reps'}`} text={r.reps} step={timed ? 5 : 1} max={maxReps(timed)} under={<Muted>{timed ? 'seconds' : 'reps'}</Muted>} onText={reps => edit(r.id, { reps })} />
          </View>
        </View>
      ))}
      {wrong?.gap ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: t.text, fontFamily: t.bold, fontSize: 14 }}>{gapText(wrong.gap, wrong.r, unit, timed)}</Text> : null}
      <LoadBar
        label="Save" quiet={Boolean(wrong)} onPress={() => { if (!wrong) onSave(rows); }}
        left={{ Icon: Trash2, label: 'Remove set', short: 'Remove', onPress: onRemove }}
        right={!timed && kg > 0 && rows.length < 5 ? { Icon: Plus, label: 'Add a lighter part', short: 'Lighter', onPress: add } : undefined}
      />
    </Sheet>
  );
}
