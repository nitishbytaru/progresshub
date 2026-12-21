import React from 'react';
import { Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { localToday } from '../src/data';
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

test('Fit: gym, weight, muscles and ticked sets are saved; unticked sets are not', async () => {
  await open('Fit');
  await press("Log today's weight and training");
  await press(/^Gym\. Gym day/);
  await settle(700);
  await type(/^Body weight in/, '75.4');
  await press('Weigh in');
  await press('Next: muscles');
  await press('Chest');
  await press('Next: sets');
  await press(/^Repeat Chest/);
  await press(/Bench press, set 1 done/i);
  await press('Save 1 set');
  await settle();
  expect(says('Bar loaded')).toBe(true);
  const log = (await supabase.from('weight_logs').select('*').eq('day', today).maybeSingle()).data;
  expect(log).toMatchObject({ kg: 75.4, gym: true });
  expect(log.muscles).toContain('chest');
  expect((await supabase.from('workout_sets').select('*').eq('day', today)).data).toHaveLength(1);
});

test('Fit: a rest day needs only a weight, and what was typed survives closing the window', async () => {
  await supabase.from('weight_logs').delete().eq('day', today);
  await supabase.from('workout_sets').delete().eq('day', today);
  await open('Fit');
  await press("Log today's weight and training");
  await press(/^Rest\./);
  await settle(700);
  await type(/^Body weight in/, '75.9');
  await settle();
  await press('Close');
  await press("Log today's weight and training");
  await press(/^Weight,/);
  expect(input(/^Body weight in/).props.value).toBe('75.9');
  await press('Weigh in');
  await press('Save rest day');
  await settle();
  expect((await supabase.from('weight_logs').select('*').eq('day', today).maybeSingle()).data).toMatchObject({ kg: 75.9, gym: false, muscles: [] });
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
