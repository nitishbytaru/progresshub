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
  expect(labels()).toEqual(expect.arrayContaining([expect.stringMatching(/^356,900 of 500,000 impressions, 71\.4% of the way\. 500K around /), 'Place 2 of 5 on the leaderboard']));
  await press(/^356,900 of 500,000/);
  expect(labels()).toEqual(expect.arrayContaining(['Milestones: 14/20', expect.stringMatching(/^7-day pace: \+[\d,]+ a day$/), expect.stringMatching(/^375K next, around: /)]));
  await press(/^Close$/);
  await press(/^On the grid: place 2 of 5, 61,300 to place 1/);
  expect(labels()).toEqual(expect.arrayContaining(['To P1, @sample_one: 61,300', 'Ahead of P3, @sample_three: 18,500']));
  await press(/^Close$/);
  await press(/-day streak\. Logged 7 of the last 7 days/);
  expect(labels()).toEqual(expect.arrayContaining(['Last 28 days: 28/28', expect.stringMatching(/^Best day: \+6,500 on /)]));
  await press(/^Close$/);
  await press(/^Open @sample_two on X/);
  expect(web).toHaveBeenCalledWith('https://x.com/sample_two');
});

test('a creator who went private shows no numbers', async () => {
  await supabase.from('profiles').update({ is_public: false }).eq('id', 'c');
  await press(/^3\. Sample Three/);
  expect(app.root.findAll(n => n.props.children === "@sample_three isn't public").length).toBeGreaterThan(0);
  expect(labels().filter(l => l.startsWith('338,400'))).toEqual([]);
});

test('search opens from its icon, counts matches in every group, and closes clean', async () => {
  const field = () => app.root.findAll(n => n.props.onChangeText && n.props.accessibilityLabel === 'Name or handle')[0];
  expect(field()).toBeUndefined();
  await press(/^Search creators$/);
  await act(async () => { field().props.onChangeText('@sample_five'); });
  await settle();
  expect(labels()).toEqual(expect.arrayContaining(['0 racing', '0 at 500K', '1 inactive']));
  // No racer has that name, so the board goes to the group they are in.
  expect(pressable(/^1\. Sample Five/)).toBeDefined();
  // Your place plate leaves the search and goes back to the race.
  await press(/^You are number 4 of 5\. Go to your row/);
  expect(field()).toBeUndefined();
  expect(labels()).toContain('5 racing');
  expect(pressable(/^4\. Sample Creator, you/)).toBeDefined();
});
