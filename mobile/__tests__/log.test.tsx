import React from 'react';
import { Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { localToday } from '../src/data';
import { flushWorkouts, putWorkout, readWorkout, type Workout } from '../src/workout';
import { supabase } from '../store/sample-supabase';

// Made-up account, no network.
jest.mock('../src/supabase', () => require('../store/sample-supabase'));
jest.mock('../src/specs/NativeSounds', () => ({ __esModule: true, default: { play: () => undefined } }));

let app: ReactTestRenderer.ReactTestRenderer;
const settle = (ms = 60) => act(async () => { await new Promise<void>(done => setTimeout(done, ms)); });
const open = async (product: string) => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem('product', product);
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
};
const press = async (label: string | RegExp) => {
  const hit = app.root.findAll(n => typeof n.props.onPress === 'function' && !n.props.disabled && (typeof label === 'string' ? n.props.accessibilityLabel === label || n.props.label === label : label.test(String(n.props.accessibilityLabel ?? n.props.label ?? ''))));
  if (!hit.length) throw new Error(`No button "${label}"`);
  await act(async () => { hit[0].props.onPress(); });
  await settle();
};
/** Presses the button that shows this text. */
const tap = async (text: string) => {
  const hits = app.root.findAll(n => typeof n.props.onPress === 'function' && n.findAllByType(Text).some(x => x.props.children === text));
  if (!hits.length) throw new Error(`No "${text}"`);
  await act(async () => { hits[hits.length - 1].props.onPress(); });
  await settle();
};
const input = (label: RegExp) => app.root.findAllByType(TextInput).find(n => label.test(String(n.props.accessibilityLabel)))!;
const type = (label: RegExp, text: string) => act(async () => { input(label).props.onChangeText(text); });
const says = (text: string | RegExp) => app.root.findAllByType(Text).some(n => { const s = [n.props.children].flat().join(''); return typeof text === 'string' ? s === text : text.test(s); });
const today = localToday();
afterEach(() => act(async () => app.unmount()));

test('X: the gain shows while typing, a lower total is refused, and saving stores the day', async () => {
  const { data } = await supabase.from('progress_entries').select('*').eq('user_id', 'me').order('entry_date', { ascending: false }).limit(1).maybeSingle();
  await open('X');
  await press("Log today's impressions");
  await type(/^Total impressions/, String(data.total - 10));
  await press('Save log');
  expect((await supabase.from('progress_entries').select('*').eq('user_id', 'me').eq('entry_date', today)).data).toHaveLength(0);
  await type(/^Total impressions/, String(data.total + 9000));
  expect(app.root.findAll(n => n.props.accessibilityLabel === '+9,000').length).toBeGreaterThan(0);
  expect(says('Best day ever')).toBe(true);
  await press('Save log');
  expect((await supabase.from('progress_entries').select('*').eq('user_id', 'me').eq('entry_date', today).maybeSingle()).data.total).toBe(data.total + 9000);
  await press('Done');
  expect(app.root.findAll(n => /^Today is logged/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
});

const clear = async () => {
  await supabase.from('weight_logs').delete().eq('day', today);
  await supabase.from('workout_sets').delete().eq('day', today);
};
const inGym = async (muscle: string) => {
  await clear();
  await open('Fit');
  await press("Log today's weight and training");
  await press(/^Gym\. Gym day/);
  await press(muscle);
  await press('Start with these muscles');
};
/** Today's sets as the server has them: "set number: kg×reps". */
const stored = async () => {
  await settle();
  return ((await supabase.from('workout_sets').select('*').eq('day', today)).data as any[]).sort((a, b) => a.set_no - b.set_no || b.weight_kg - a.weight_kg).map(r => `${r.set_no}: ${r.weight_kg}×${r.reps}`);
};
const dayRow = async () => (await supabase.from('weight_logs').select('*').eq('day', today).maybeSingle()).data;

test('Fit: a set that falls short goes on with less weight, and stays one set', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await type(/^Weight in/, '5');
  await press('Log set 1');
  await type(/^Reps/, '10');
  await press('Log set 2');
  await tap('Finish 2 reps lighter');
  await press('Log lighter reps');
  expect(app.root.findAll(n => /set 2: 5×10 \+ 2.5×2/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
  await press('Log set 3');
  expect(says(/^Finish \d/)).toBe(false);
  await press('Next exercise');
  // The next set is back at the working weight, not the lighter one.
  expect(await stored()).toEqual(['1: 5×12', '2: 5×10', '2: 2.5×2', '3: 5×12']);
  // Nobody weighed in: the last weight is carried, and the badge still asks.
  expect(await dayRow()).toMatchObject({ gym: true, muscles: ['chest'] });
  await press('Weigh in. Not done yet');
  await type(/^Body weight in/, '75.4');
  await press('Weigh in');
  await settle();
  expect((await dayRow()).kg).toBe(75.4);
  await press('Finish workout');
  expect(says('Bar loaded')).toBe(true);
  expect(app.root.findAll(n => n.props.children === 'Body weight').length).toBeGreaterThan(0);
  expect(await stored()).toHaveLength(4);
  await press('Done');
  expect(app.root.findAll(n => /^Today is logged/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
});

test('Fit: the exercise is still there after the app was closed, and a set can be put right or removed', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await type(/^Weight in/, '20');
  await press('Log set 1');
  await press('Log set 2');
  await act(async () => app.unmount());
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
  await press('Back to your workout');
  await press('Log set 3');
  await press(/set 2: 20×12/);
  await type(/^Part 1: reps/, '9');
  await press('Save');
  await press(/set 1: 20×12/);
  await press('Remove set');
  await press('Next exercise');
  expect(await stored()).toEqual(['1: 20×9', '2: 20×12']);
  await press(/^Bench press.*Open it$/i);
  await type(/^Reps/, '4');
  await press('Next exercise');
  expect(says('Not logged yet')).toBe(true);
  await press('Log it');
  expect(await stored()).toEqual(['1: 20×9', '2: 20×12', '3: 20×4']);
});

test('Fit: push-ups need no weight but can take one, and a long plank is one hold', async () => {
  await inGym('Abs');
  await tap('All exercises');
  await type(/^Search exercises/, 'push-up');
  await press(/^Push-up/i);
  await press('Log set 1');
  await tap('Add weight');
  await type(/^Added weight/, '10');
  await press('Log set 2');
  await press('Next exercise');
  expect(await stored()).toEqual(['1: 0×12', '2: 10×12']);
  await supabase.from('workout_sets').delete().eq('day', today);
  await tap('All exercises');
  await type(/^Search exercises/, 'plank');
  await press(/^Plank/);
  await tap('Type it in');
  await type(/^Seconds/, '130');
  await press('Log set 1');
  await press('Next exercise');
  expect(((await supabase.from('workout_sets').select('*').eq('day', today)).data as any[]).filter(r => r.exercise_key === 'plank').map(r => [r.set_no, r.reps])).toEqual([[1, 100], [1, 30]]);
});

test('Fit: the plank timer logs the hold by itself', async () => {
  await inGym('Abs');
  await AsyncStorage.setItem('fit-hold', '1');
  await act(async () => app.unmount());
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
  await press('Back to your workout');
  await tap('All exercises');
  await type(/^Search exercises/, 'plank');
  await press(/^Plank/);
  await press('Start the timer');
  await settle(4400);
  expect(says('Logged')).toBe(true);
  await press('Done');
  await press('Next exercise');
  expect(await stored()).toEqual(['1: 0×1']);
}, 15000);

test('Fit: a rest day is one tap', async () => {
  await clear();
  await open('Fit');
  await press("Log today's weight and training");
  await press(/^Rest\./);
  await settle();
  expect(await dayRow()).toMatchObject({ gym: false, muscles: [] });
  expect(app.root.findAll(n => /^Today is logged/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
});

test('Fit: with no signal nothing is lost, and it is sent when the signal is back', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await type(/^Weight in/, '20');
  const from = supabase.from;
  supabase.from = () => { throw new Error('offline'); };
  try {
    await press('Log set 1');
    await press('Next exercise');
    expect(says('No signal. Kept on this phone.')).toBe(true);
    await press('Finish workout');
    expect(says('No signal. Kept on this phone.')).toBe(true);
  } finally {
    supabase.from = from;
  }
  expect(await stored()).toEqual([]);
  await press('Done');
  await settle(200);
  expect(await stored()).toEqual(['1: 20×12']);
});

test('every tab and account screen opens', async () => {
  for (const [product, tabs, account] of [['X', ['Ranks', 'Share', 'Analytics'], 'Public profile'], ['Fit', ['Food', 'Coach', 'Home'], 'Your profile']] as const) {
    await open(product);
    for (const name of tabs) {
      const tab = app.root.findAll(n => n.props.onPress && new RegExp(`^${name}(,|$)`).test(String(n.props['aria-label'] ?? n.props.accessibilityLabel ?? '')))[0];
      await act(async () => { tab.props.onPress({ preventDefault() {}, defaultPrevented: false }); });
      await settle();
    }
    await press('Profile');
    expect(app.root.findAll(n => n.props.accessibilityLabel === account).length).toBeGreaterThan(0);
    if (product === 'X') await act(async () => app.unmount());
  }
});

test('with no answer from the server, a page shows its saved copy within a second', async () => {
  await open('X');
  await act(async () => app.unmount());
  const from = supabase.from;
  const hang: any = new Proxy({}, { get: (_, k) => (k === 'then' ? () => undefined : () => hang) });
  supabase.from = () => hang;
  try {
    await act(async () => { app = ReactTestRenderer.create(<App />); });
    await settle();
    expect(says("When you'll reach 500K")).toBe(false);
    await settle(900);
    await settle(900);
    expect(says("When you'll reach 500K")).toBe(true);
  } finally {
    supabase.from = from;
  }
});

test('Fit: a past day with no sets yet is kept while it is fresh, and forgotten hours later', async () => {
  await open('Fit');
  const w: Workout = { day: '2026-01-05', at: Date.now(), rev: 'a', unit: 'kg', gym: true, muscles: ['chest'], kept: [], blocks: [], removed: [], queue: [], kg: null, carry: null, own: [], cur: null, entries: {}, short: null, live: false, open: true, pending: true };
  putWorkout('me', w);
  await flushWorkouts('me');
  expect((await readWorkout('me', w.day))?.muscles).toEqual(['chest']);
  putWorkout('me', { ...w, at: Date.now() - 5 * 3_600_000 });
  await flushWorkouts('me');
  expect(await readWorkout('me', w.day)).toBeNull();
});
