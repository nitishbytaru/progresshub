import React from 'react';
import { TextInput } from 'react-native';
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
const press = async (label: RegExp) => {
  const hit = app.root.findAll(n => typeof n.props.onPress === 'function' && !n.props.disabled && label.test(String(n.props.accessibilityLabel ?? n.props.label ?? '')));
  if (!hit.length) throw new Error(`No button ${label}`);
  await act(async () => { hit[0].props.onPress(); });
  await settle();
};
const type = (label: RegExp, text: string) => act(async () => { app.root.findAllByType(TextInput).find(n => label.test(String(n.props.accessibilityLabel)))!.props.onChangeText(text); });
const logged = async (meal: string) => (await supabase.from('food_logs').select('*').eq('user_id', 'me').eq('day', localToday()).eq('meal', meal)).data;
afterEach(() => act(async () => app.unmount()));

test('Fit food: change a portion, remove, add with one tap and take it back, add your own', async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem('product', 'Fit');
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
  await press(/^Food/);

  await press(/^Breakfast: 544 kcal, 2 foods/);
  await press(/^Boiled eggs, .*Change or remove/);
  await press(/^Less$/);
  await press(/^Save$/);
  expect((await logged('breakfast')).find((r: any) => r.name === 'Boiled eggs')).toMatchObject({ servings: 2, kcal: 156 });
  await press(/^Oats with milk, .*Change or remove/);
  await press(/^Remove Oats with milk$/);
  expect(await logged('breakfast')).toHaveLength(1);
  await press(/^Close$/);

  await press(/^Add food to Snacks$/);
  await press(/^Add Boiled eggs, /);
  expect(await logged('snack')).toHaveLength(1);
  await press(/^Boiled eggs added\. Take it back$/);
  expect(await logged('snack')).toHaveLength(0);
  // A save that comes back late must not close another window with something typed in it.
  await act(async () => {
    const button = (label: RegExp) => app.root.findAll(n => typeof n.props.onPress === 'function' && label.test(String(n.props.accessibilityLabel ?? n.props.label ?? '')))[0];
    const addEggs = button(/^Add Boiled eggs, /);
    const own = button(/Not listed/);
    addEggs.props.onPress();
    own.props.onPress();
  });
  await settle();
  expect(app.root.findAllByType(TextInput).some(n => n.props.accessibilityLabel === 'Calories')).toBe(true);
  await press(/^Close$/);
  await press(/^Boiled eggs added\. Take it back$/);
  await press(/Not listed/);
  await type(/^Name$/, 'Mango lassi');
  await type(/^Calories$/, '1,200');
  await press(/^Add to snacks$/);
  expect((await logged('snack'))[0]).toMatchObject({ name: 'Mango lassi', kcal: 1200, source: 'custom' });
  await press(/^Done, 1 added$/);
  await press(/^Snacks: 1,200 kcal, 1 food\b/);
});

test('Fit food: without a profile the plate shows what was eaten and offers to set targets', async () => {
  await supabase.from('fit_profiles').delete().eq('user_id', 'me');
  await AsyncStorage.clear();
  await AsyncStorage.setItem('product', 'Fit');
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
  await press(/^Food/);
  await press(/kcal and .* g protein eaten\. Show all macros$/);
  expect(app.root.findAll(n => /^Protein: \d+ g eaten$/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
  await press(/^Close$/);
  await press(/^Set up targets$/);
});
