import React from 'react';
import { Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, NavigationRouteContext } from '@react-navigation/native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { askCoach } from '../src/api';
import { AuthProvider } from '../src/auth';
import { CoachScreen } from '../src/screens/coach';
import { FoodScreen } from '../src/screens/food';
import { LeaderboardScreen } from '../src/screens/leaderboard';
import { OnboardingScreen, ShareScreen } from '../src/screens/x';
import { supabase } from '../store/sample-supabase';

const mockNet = { down: false };
jest.mock('../src/supabase', () => {
  const sample = require('../store/sample-supabase');
  return { ...sample, supabase: { ...sample.supabase, from: (table: string) => { if (mockNet.down) throw new Error('Network request failed'); return sample.supabase.from(table); } } };
});
jest.mock('../src/api', () => ({ askCoach: jest.fn(), linkTelegram: jest.fn() }));

let app: ReactTestRenderer.ReactTestRenderer;
const settle = () => act(async () => { await new Promise<void>(done => setTimeout(done, 60)); });
const open = async (screen: React.ReactElement) => {
  await act(async () => { app = ReactTestRenderer.create(<AuthProvider><NavigationContainer><NavigationRouteContext.Provider value={{ key: 'a', name: 'A' }}>{screen}</NavigationRouteContext.Provider></NavigationContainer></AuthProvider>); });
  await settle();
};
const button = (label: string) => app.root.findAll(n => typeof n.props.onPress === 'function' && !n.props.disabled && (n.props.accessibilityLabel ?? n.props.label) === label)[0];
const press = async (label: string) => { await act(async () => { button(label).props.onPress(); }); await settle(); };
const type = (label: string, text: string) => act(async () => { app.root.findAllByType(TextInput).find(n => n.props.accessibilityLabel === label)!.props.onChangeText(text); });
const words = () => app.root.findAllByType(Text).map(n => [n.props.children].flat(3).filter(c => typeof c === 'string').join('')).join(' | ');
beforeEach(async () => { mockNet.down = false; await AsyncStorage.clear(); });
afterEach(() => act(async () => app.unmount()));

test.each([['Coach', <CoachScreen key="c" />], ['Food', <FoodScreen key="f" />], ['Ranks', <LeaderboardScreen key="r" />], ['Share', <ShareScreen key="s" />]])('%s with no signal and nothing saved offers to try again', async (_, screen) => {
  mockNet.down = true;
  await open(screen);
  expect(words()).toContain("Couldn't load");
  mockNet.down = false;
  await press('Try again');
  expect(words()).not.toContain("Couldn't load");
});

test("Coach's answer stays when the page can't be read again, and a new question isn't overwritten", async () => {
  await open(<CoachScreen />);
  (askCoach as jest.Mock).mockImplementationOnce(async () => { mockNet.down = true; return { reply: 'Squat first.' }; });
  await type('Message Coach', 'Squat or press?');
  await press('Send');
  expect(words()).toContain('Squat first.');
  expect(words()).toContain('Squat or press?');
  let fail!: (e: Error) => void;
  (askCoach as jest.Mock).mockImplementationOnce(() => new Promise((_, no) => { fail = no; }));
  await type('Message Coach', 'And legs?');
  await press('Send');
  await type('Message Coach', 'Something new');
  await act(async () => fail(new Error('Network request failed')));
  expect(app.root.findAllByType(TextInput)[0].props.value).toBe('Something new');
});

test('joining with an impossible total saves nothing', async () => {
  const done = jest.fn();
  await open(<OnboardingScreen onDone={done} />);
  await type('X handle', '@newname');
  await type('Display name', 'New Name');
  for (const total of ['0', '500001']) {
    await type('Total impressions (X analytics)', total);
    await press('Start the race');
  }
  expect(done).not.toHaveBeenCalled();
  expect((await supabase.from('profiles').select('*').eq('id', 'me').single()).data.handle).toBe('sample_creator');
});
