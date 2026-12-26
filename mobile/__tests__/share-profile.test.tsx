import React from 'react';
import { TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { supabase } from '../store/sample-supabase';

// Made-up account, no network.
jest.mock('../src/supabase', () => require('../store/sample-supabase'));
jest.mock('../src/specs/NativeSounds', () => ({ __esModule: true, default: { play: () => undefined } }));

let app: ReactTestRenderer.ReactTestRenderer;
const settle = () => act(async () => { await new Promise<void>(done => setTimeout(done, 60)); });
const label = (n: ReactTestRenderer.ReactTestInstance) => String(n.props['aria-label'] ?? n.props.accessibilityLabel ?? n.props.label ?? '');
const buttons = (match: RegExp) => app.root.findAll(n => typeof n.props.onPress === 'function' && !n.props.disabled && match.test(label(n)));
const press = async (match: RegExp) => {
  const [hit] = buttons(match);
  if (!hit) throw new Error(`No button ${match}`);
  await act(async () => { hit.props.onPress({ preventDefault() {}, defaultPrevented: false }); });
  await settle();
};
const field = (match: RegExp) => app.root.findAllByType(TextInput).find(n => match.test(label(n)))!;
const type = (match: RegExp, text: string) => act(async () => { field(match).props.onChangeText(text); });

beforeEach(async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem('product', 'X');
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
});
afterEach(() => act(async () => app.unmount()));

test('Share: a card shows only its own control, and typed post text survives closing the window', async () => {
  await press(/^Share/);
  expect(buttons(/^Change the/)).toHaveLength(0);
  await press(/^Target$/);
  expect(buttons(/^Change the day for 500K/).length).toBeGreaterThan(0);
  await press(/^Share your target card/);
  await type(/^Post text/, 'My own words');
  await press(/^Close$/);
  await press(/^Share your target card/);
  expect(field(/^Post text/).props.value).toBe('My own words');
});

test('Profile: a new name is saved, and deleting needs the word typed', async () => {
  const erase = jest.spyOn(supabase, 'rpc' as never);
  await press(/profile/i);
  await press(/^Name: /);
  await type(/^Display name/, 'New Name');
  await press(/^Save name$/);
  expect((await supabase.from('profiles').select('*').eq('id', 'me').maybeSingle()).data.display_name).toBe('New Name');
  expect(buttons(/^Name: New Name$/).length).toBeGreaterThan(0);
  expect(field(/^Display name/)).toBeUndefined();
  await press(/^Delete account$/);
  expect(buttons(/^Delete account$/).filter(n => n.props.kind === 'danger' || n.props.accessibilityState?.disabled === false)).toHaveLength(0);
  expect(erase).not.toHaveBeenCalled();
});

test('Profile: signing out asks first, and is not in the same box as deleting', async () => {
  const out = jest.spyOn(supabase.auth, 'signOut' as never);
  await press(/profile/i);
  await press(/^Sign out$/);
  expect(out).not.toHaveBeenCalled();
  await press(/^Stay$/);
  expect(buttons(/^Stay$/)).toHaveLength(0);
  const erase = app.root.findAll(n => n.props.accessibilityLabel === 'Erase')[0];
  expect(erase.findAll(n => label(n) === 'Delete account').length).toBeGreaterThan(0);
  expect(erase.findAll(n => label(n) === 'Sign out')).toHaveLength(0);
  await press(/^Sign out$/);
  const sure = buttons(/^Sign out$/).at(-1)!;
  await act(async () => { await sure.props.onPress(); });
  await settle();
  expect(out).toHaveBeenCalledWith({ scope: 'local' });
  expect(buttons(/Google/).length).toBeGreaterThan(0);
  expect(buttons(/profile/i)).toHaveLength(0);
});
