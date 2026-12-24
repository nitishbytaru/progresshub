import React from 'react';
import { Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { AuthProvider } from '../src/auth';
import { MeScreen } from '../src/screens/me';
import { ThemeProvider, plates } from '../src/theme';
import { supabase } from '../store/sample-supabase';

// Made-up account, no network.
jest.mock('../src/supabase', () => require('../store/sample-supabase'));

let app: ReactTestRenderer.ReactTestRenderer;
const settle = (ms = 60) => act(async () => { await new Promise<void>(done => setTimeout(done, ms)); });
const open = async () => {
  await AsyncStorage.clear();
  await act(async () => {
    app = ReactTestRenderer.create(<AuthProvider><NavigationContainer><ThemeProvider value={plates}><MeScreen /></ThemeProvider></NavigationContainer></AuthProvider>);
  });
  await settle();
};
const buttons = (label: string | RegExp) => app.root.findAll(n => typeof n.props.onPress === 'function' && (typeof label === 'string' ? n.props.accessibilityLabel === label || n.props.label === label : label.test(String(n.props.accessibilityLabel ?? n.props.label ?? ''))));
const press = async (label: string | RegExp) => {
  const hit = buttons(label).filter(n => !n.props.disabled);
  if (!hit.length) throw new Error(`No button "${label}"`);
  await act(async () => { hit[0].props.onPress(); });
  await settle();
};
const type = (label: RegExp, text: string) => act(async () => { app.root.findAllByType(TextInput).find(n => label.test(String(n.props.accessibilityLabel)))!.props.onChangeText(text); });
const says = (text: RegExp) => app.root.findAllByType(Text).some(n => text.test([n.props.children].flat().join('')));
const saved = async () => (await supabase.from('fit_profiles').select('*').eq('user_id', 'me').maybeSingle()).data;
afterEach(() => act(async () => app.unmount()));

test('a window saves its own part and leaves the rest of the profile as it was', async () => {
  const before = await saved();
  await open();
  await press(/^Goal:/);
  await type(/^Target weight/, '10');
  await press('Save');
  expect(says(/^Target: /)).toBe(true);
  await type(/^Target weight/, '70.5');
  await press('Save');
  expect(await saved()).toMatchObject({ ...before, target_kg: 70.5, updated_at: expect.any(String) });
  expect(buttons(/^Goal: .*70\.5 kg/).length).toBeGreaterThan(0);
});

test('closing a window drops its changes, the weight unit too', async () => {
  const before = await saved();
  await open();
  await press(/^Habits:/);
  await press(/^Vegan\./);
  await press('Close');
  await press(/^Habits:/);
  expect(buttons('Save').every(b => b.props.disabled)).toBe(true);
  await press('Close');
  await press(/^Goal:/);
  await press('lb');
  await press('Close');
  expect(buttons(/^Goal: .* kg$/).length).toBeGreaterThan(0);
  expect(await saved()).toEqual(before);
});

test('changing only the unit keeps the stored target', async () => {
  const before = await saved();
  await open();
  await press(/^Goal:/);
  await press('lb');
  await press('Save');
  expect(buttons(/^Goal: .* lb$/).length).toBeGreaterThan(0);
  expect(await saved()).toEqual(before);
});

test('clearing needs the word typed', async () => {
  await open();
  await press('Clear fit logs');
  expect(app.root.findAll(n => n.props.kind === 'danger').every(b => b.props.disabled)).toBe(true);
  await type(/to confirm$/, 'nope');
  expect(app.root.findAll(n => n.props.kind === 'danger').every(b => b.props.disabled)).toBe(true);
  await press('Cancel');
  expect((await supabase.from('weight_logs').select('*').eq('user_id', 'me')).data.length).toBeGreaterThan(0);
});

test('a new account is led through all three parts, and a slip does not lose them', async () => {
  await supabase.from('fit_profiles').delete().eq('user_id', 'me');
  await open();
  await press('Set up your profile');
  await press('Next');
  expect(says(/^Pick male or female/)).toBe(true);
  await press('Female');
  await press(/^Birth year/);
  await press('Earlier years');
  await press('Later years');
  await press('1996');
  expect(buttons(/^Birth year, 1996/).length).toBeGreaterThan(0);
  await type(/^Height/, '164');
  await press('Close');
  await press('Set up your profile');
  await press('Next');
  await press('Maintain');
  await press('Next');
  await press(/^Vegetarian\./);
  await press('Finish set up');
  expect(await saved()).toMatchObject({ sex: 'female', birth_year: 1996, height_cm: 164, goal: 'maintain', weekly_rate_kg: 0, target_kg: null, diet: 'veg', gym_days_target: 4, activity: 'moderate' });
  expect(buttons(/^You:/).length).toBeGreaterThan(0);
});
