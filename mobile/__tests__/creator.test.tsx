import React from 'react';
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { supabase } from '../src/supabase';

// Made-up accounts, no network.
jest.mock('../src/supabase', () => require('../store/sample-supabase'));
jest.mock('../src/specs/NativeSounds', () => ({ __esModule: true, default: { play: () => undefined } }));

let app: ReactTestRenderer.ReactTestRenderer;
const settle = () => act(async () => { await new Promise<void>(done => setTimeout(done, 50)); });
const pressable = (match: RegExp) => app.root.findAll(n => n.props.onPress && match.test(String(n.props['aria-label'] ?? n.props.accessibilityLabel ?? '')))[0];
const press = async (match: RegExp) => {
  await act(async () => { pressable(match).props.onPress({ preventDefault() {}, defaultPrevented: false }); });
  await settle();
};
const labels = () => app.root.findAll(n => typeof n.props.accessibilityLabel === 'string').map(n => n.props.accessibilityLabel as string);

beforeEach(async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem('product', 'X');
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
  await press(/^Ranks/);
});
afterEach(() => act(async () => app.unmount()));

test('tapping a creator opens their page in the app, not the website', async () => {
  const web = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await press(/^2\. Sample Two/);
  expect(web).not.toHaveBeenCalled();
  expect(labels()).toEqual(expect.arrayContaining(['356,900 of 500,000 impressions', 'Place 2 of 5 on the leaderboard', 'On the grid: place 2 of 5, 61,300 to place 1']));
  await press(/^Open @sample_two on X/);
  expect(web).toHaveBeenCalledWith('https://x.com/sample_two');
});

test('a creator who went private shows no numbers', async () => {
  await supabase.from('profiles').update({ is_public: false }).eq('id', 'c');
  await press(/^3\. Sample Three/);
  expect(app.root.findAll(n => n.props.children === "@sample_three isn't public").length).toBeGreaterThan(0);
  expect(labels()).not.toContain('338,400 of 500,000 impressions');
});
