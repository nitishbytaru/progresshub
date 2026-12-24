import React from 'react';
import { TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EXERCISES } from '../../src/lib/fit-exercises';
import { SaySheet } from '../src/say-sheet';

jest.mock('../src/supabase', () => require('../store/sample-supabase'));
jest.mock('../src/specs/NativeSounds', () => ({ __esModule: true, default: { play: () => undefined } }));
const mockRead = jest.fn();
jest.mock('../src/api', () => ({ ...jest.requireActual('../src/api'), readWorkout: (...a: unknown[]) => mockRead(...a) }));

let app: ReactTestRenderer.ReactTestRenderer;
const press = async (label: RegExp) => {
  const hit = app.root.findAll(n => typeof n.props.onPress === 'function' && !n.props.disabled && label.test(String(n.props.accessibilityLabel ?? n.props.label ?? n.findAll(c => typeof c.props.children === 'string').map(c => c.props.children)[0] ?? '')));
  if (!hit.length) throw new Error(`No button ${label}`);
  await act(async () => { await hit[0].props.onPress(); });
};
const shown = () => JSON.stringify(app.toJSON());

test('say it: a failed read keeps the text; an unclear exercise is asked about; only whole sets are added', async () => {
  const onAdd = jest.fn();
  const metrics = { frame: { x: 0, y: 0, width: 390, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
  await act(async () => { app = ReactTestRenderer.create(<SafeAreaProvider initialMetrics={metrics}><SaySheet unit="kg" all={EXERCISES} onAdd={onAdd} onClose={() => undefined} /></SafeAreaProvider>); });
  await act(async () => { app.root.findByType(TextInput).props.onChangeText('bench 40x10, curls 10x12, leg press x12'); });

  mockRead.mockRejectedValueOnce(new Error('No sets found in that.'));
  await press(/^Read it$/);
  expect(shown()).toContain('No sets found in that.');
  expect(app.root.findByType(TextInput).props.value).toBe('bench 40x10, curls 10x12, leg press x12');

  mockRead.mockResolvedValueOnce([
    { name: 'Bench press', muscle: 'chest', sets: [{ reps: 10, kg: 40 }] },
    { name: 'bicep curl', muscle: 'biceps', sets: [{ reps: 12, kg: 10 }] },
    { name: 'Leg press', muscle: 'legs', sets: [{ reps: 12, kg: null }] },
  ]);
  await press(/^Read it$/);
  expect(shown()).toContain('Which one?');
  await press(/^Dumbbell curl$/);
  await press(/^Add 2 sets$/);
  expect(onAdd.mock.calls[0][0].map((b: { key: string; rows: unknown[] }) => [EXERCISES.find(e => e.key === b.key)?.name, b.rows.length])).toEqual([['Bench press', 1], ['Dumbbell curl', 1]]);
  await act(async () => app.unmount());
});
