import React from 'react';
import { Dimensions, Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { rowGap } from '../../src/lib/fit-sheet';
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
/** Taps are a second apart, so two sets in a row are never one double tap. */
let later = 0;
const clock = Date.now;
beforeAll(() => { Date.now = () => clock() + later; });
afterAll(() => { Date.now = clock; });
const press = async (label: string | RegExp) => {
  later += 1000;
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
const inGym = async (...muscles: string[]) => {
  await clear();
  await open('Fit');
  await press("Log today's weight and training");
  await press(/^Gym\. Gym day/);
  for (const m of muscles) await press(m);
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
  await type(/^Reps/, '12');
  await press('Log set 1');
  await type(/^Reps/, '10');
  await press('Log set 2');
  await tap('Finish 2 reps lighter');
  await press('Log lighter reps');
  expect(app.root.findAll(n => /^Set 2: (.*today )?5×10 \+ 2.5×2/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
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
  expect(says('Workout saved')).toBe(true);
  expect(app.root.findAll(n => n.props.children === 'Body weight').length).toBeGreaterThan(0);
  expect(await stored()).toHaveLength(4);
  await press('Done');
  expect(app.root.findAll(n => /^Today is logged/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
});

test('Fit: the arrow goes one page back at a time, and leaving keeps the workout open', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  expect(input(/^Reps/)).toBeTruthy();
  await press('Go back'); // the exercise
  expect(input(/^Reps/)).toBeUndefined();
  // The day. A second tap while it closes does nothing, and warns about nothing.
  const warned = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const arrow = app.root.findAll(n => n.props.accessibilityLabel === 'Go back' && typeof n.props.onPress === 'function')[0].props.onPress;
  await act(async () => { arrow(); });
  await act(async () => { arrow(); });
  await settle();
  expect(warned).not.toHaveBeenCalled();
  warned.mockRestore();
  expect(app.root.findAll(n => n.props.accessibilityLabel === 'Go back')).toHaveLength(0);
  expect(app.root.findAll(n => n.props.accessibilityLabel === 'Back to your workout').length).toBeGreaterThan(0);
});

test('Fit: the workout page starts the exercise on its card, and the rest is in More', async () => {
  await inGym('Chest');
  expect(says('Save without sets')).toBe(false);
  await press(/^More: /);
  expect(app.root.findAll(n => n.props.accessibilityLabel === 'Chest. Change muscles').length).toBeGreaterThan(0);
  await press('Close');
  await press('Start');
  expect(input(/^Reps/)).toBeTruthy();
  await press('Go back');
  await press(/^More: /);
  await press('Make it a rest day');
  expect(await dayRow()).toMatchObject({ gym: false, muscles: [] });
});

test('Fit: the scale can be scrolled to the weight, and only by a finger', async () => {
  await inGym('Chest');
  await press(/^Weigh in\. Not done yet|^Weight .*Change it/);
  const scale = () => app.root.findAll(n => n.props.accessibilityLabel === 'Scale')[0];
  const kg = () => parseFloat(scale().props.accessibilityValue.text);
  await act(async () => { scale().props.onLayout({ nativeEvent: { layout: { width: 200 } } }); });
  const ruler = () => scale().findAll(n => n.props.snapToInterval && n.props.onScrollBeginDrag)[0].props;
  const from = kg();
  const x = ruler().contentOffset.x;
  const to = { nativeEvent: { contentOffset: { x: x - 3 * ruler().snapToInterval, y: 0 } } };
  await act(async () => { ruler().onScroll(to); });
  expect(kg()).toBe(from);
  await act(async () => { ruler().onScrollBeginDrag(); ruler().onScroll(to); ruler().onMomentumScrollEnd(); });
  expect(kg()).toBeCloseTo(from - 0.3, 5);
  await press('0.1 kg more');
  expect(kg()).toBeCloseTo(from - 0.2, 5);
});

test('Fit: with several muscles the workout page can show one of them, and nothing is lost', async () => {
  await inGym('Chest', 'Legs');
  const cards = () => app.root.findAll(n => typeof n.type === 'string' && /^(Bench press|Back squat)/.test(String(n.props.accessibilityLabel))).map(n => String(n.props.accessibilityLabel).split(',')[0]);
  expect(new Set(cards())).toEqual(new Set(['Bench press', 'Back squat']));
  await press('Show Legs only');
  expect(new Set(cards())).toEqual(new Set(['Back squat']));
  expect(says('Standing lunge')).toBe(true);
  await press('Show all muscles');
  await press(/^Back squat/);
  await type(/^Weight in/, '60');
  await press('Log set 1');
  await press('Next exercise');
  // The same on a phone, now with something done.
  const was = Dimensions.get('window');
  await act(async () => Dimensions.set({ window: { ...was, width: 390, height: 844 } }));
  await press('Show Chest only');
  expect([...new Set(cards())]).toEqual(['Bench press']);
  await press('Show Legs only');
  expect([...new Set(cards())]).toEqual(['Back squat']);
  // Cards to swipe go on past the first six.
  for (const name of ['Standing lunge', 'Goblet squat', 'Calf raise']) expect(says(name)).toBe(true);
  await press('Show all muscles');
  expect(new Set(cards())).toEqual(new Set(['Bench press', 'Back squat']));
  await act(async () => Dimensions.set({ window: was }));
});

test('Fit: the exercise is still there after the app was closed, and a set can be put right or removed', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await type(/^Weight in/, '20');
  await type(/^Reps/, '12');
  await press('Log set 1');
  await press('Log set 2');
  await act(async () => app.unmount());
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
  await press('Back to your workout');
  await press('Log set 3');
  await press(/^Set 2: (.*today )?20×12/);
  await type(/^Part 1: reps/, '9');
  await press('Save');
  await press(/^Set 1: (.*today )?20×12/);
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
  // The first cards, and found by the words people use.
  for (const name of ['Plank', 'Cross-body crunch', 'Mountain climber']) expect(says(name)).toBe(true);
  await press('All exercises');
  for (const [typed, name] of [['cross crunches', 'Cross-body crunch'], ['mountain climbs', 'Mountain climber'], ['overhead rope tricep extension', 'High-pulley overhead rope triceps extension']]) {
    await type(/^Search exercises/, typed);
    expect(says(name)).toBe(true);
  }
  // A picked muscle is the only one searched.
  await type(/^Search exercises/, 'rope');
  await press(/^Triceps$/);
  expect(says('High-pulley overhead rope triceps extension')).toBe(true);
  expect(says('Low-pulley overhead rope triceps extension')).toBe(true);
  expect(says('Rope crunch')).toBe(false);
  await type(/^Search exercises/, 'front plate raises');
  expect(says('Front plate raise')).toBe(false);
  await press('Search all muscles');
  expect(says('Front plate raise')).toBe(true);
  await type(/^Search exercises/, 'push-up');
  await press(/^Push-up/i);
  await press('Log set 1');
  await press('Add weight');
  await type(/^Added weight/, '10');
  await press('Log set 2');
  await press('Next exercise');
  expect(await stored()).toEqual(['1: 0×12', '2: 10×12']);
  await supabase.from('workout_sets').delete().eq('day', today);
  await press('All exercises');
  await type(/^Search exercises/, 'plank');
  await press(/^Plank/);
  await press('Type it in');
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
  await press('All exercises');
  await type(/^Search exercises/, 'plank');
  await press(/^Plank/);
  await press('Start the timer');
  await settle(4400);
  expect(says('Logged')).toBe(true);
  await press('Done');
  await press('Next exercise');
  expect(await stored()).toEqual(['1: 0×1']);
}, 15000);

test('Fit: a loaded hold asks for its weight before the clock starts', async () => {
  await inGym('Arms');
  await press('All exercises');
  await type(/^Search exercises/, '???');
  expect(says(/^No exercise by that name/)).toBe(true);
  await type(/^Search exercises/, "farmer's walk");
  await press(/^Farmer's walk/);
  await press('Start the timer');
  expect(says(/heavy/)).toBe(true);
  expect(says('Get ready')).toBe(false);
  await type(/^Weight/, '20');
  await press('Start the timer');
  expect(says('Get ready')).toBe(true);
});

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
  await type(/^Reps/, '12');
  const from = supabase.from;
  supabase.from = () => { throw new Error('offline'); };
  try {
    await press('Log set 1');
    await press('Next exercise');
    expect(says('On this phone')).toBe(true);
    await press('Finish workout');
    expect(says('On this phone')).toBe(true);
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
    expect(says('500K around')).toBe(false);
    await settle(900);
    await settle(900);
    expect(says('500K around')).toBe(true);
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

test('Fit: 0 kg can be logged on a weighted exercise, and an empty weight is asked for', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await type(/^Reps/, '12');
  await type(/^Weight in/, '');
  await press('Log set 1');
  expect(says('How heavy?')).toBe(true);
  await type(/^Weight in/, '2.5');
  await press(/^Weight in .*less$/);
  expect(input(/^Weight in/).props.value).toBe('0');
  await press('Log set 1');
  expect(app.root.findAll(n => /^Set 1: (.*today )?0×12/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
  await press(/^Set 1: (.*today )?0×12/);
  await type(/^Part 1: reps/, '10');
  await press('Save');
  await press('Next exercise');
  expect(await stored()).toEqual(['1: 0×10']);
});

test('Fit: emptying an added weight keeps its field open, and a weight over the limit says so', async () => {
  await inGym('Chest');
  await press('All exercises');
  await press(/^Push-?up/i);
  await press('Add weight');
  await type(/^Added weight/, '');
  expect(input(/^Added weight/)).toBeDefined();
  await type(/^Added weight/, '601');
  await press('Log set 1');
  expect(says('600 kg is the most for one set.')).toBe(true);
  await type(/^Added weight/, '0');
  await press('Log set 1');
  await press('Next exercise');
  expect(await stored()).toEqual(['1: 0×12']);
});

test('Fit: a double tap on Log set is one set, and half a second is no second', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await type(/^Weight/, '60');
  await type(/^Reps/, '12');
  const log = () => app.root.findAll(n => typeof n.props.onPress === 'function' && /^Log set/.test(String(n.props.label)))[0].props.onPress();
  later += 1000;
  await act(async () => log());
  await act(async () => log());
  await settle();
  await press('Next exercise');
  expect(await stored()).toEqual(['1: 60×12']);
  expect(rowGap({ weight: '', reps: '2.5' }, 'kg', true, true)).toBe('reps');
});

test('Fit: a finished day still shows as finished after a look at another day', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await press('Log set 1');
  await press('Next exercise');
  await press('Finish workout');
  await press('Day before');
  await press('Day after');
  await settle();
  // Its list of exercises, not "Gym or rest?" again.
  expect(app.root.findAll(n => /^Rest\./.test(String(n.props.accessibilityLabel)))).toHaveLength(0);
  expect(says('Bench press')).toBe(true);
});

test('Fit: a loaded hold can be typed in instead of timed', async () => {
  await inGym('Arms');
  await press('All exercises');
  await type(/^Search exercises/, "farmer's walk");
  await press(/^Farmer's walk/);
  await press('Type it in');
  await type(/^Weight/, '24');
  await type(/^Seconds/, '45');
  await press('Log set 1');
  await press('Next exercise');
  expect(await stored()).toEqual(['1: 24×45']);
});

test('Fit: a muscle tagged on another device stays when the workout is finished here', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await press('Log set 1');
  await press('Next exercise');
  await settle();
  await act(async () => app.unmount());
  await settle();
  // The other device: legs, a moment later and with no set yet.
  await supabase.from('weight_logs').update({ muscles: ['chest', 'legs'], updated_at: new Date(Date.now() + 1000).toISOString() }).eq('day', today);
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
  await press('Back to your workout');
  await settle();
  await press(/^More: /);
  expect(app.root.findAll(n => /^Chest( \+ |, )Legs\. Change muscles/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
  await press('Close');
  await press('Finish workout');
  await settle();
  expect((await dayRow()).muscles).toEqual(['chest', 'legs']);
});

test('Fit: sets deleted on another device go here too, but one that was never sent stays', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await type(/^Weight in/, '20');
  await type(/^Reps/, '12');
  await press('Log set 1');
  await press('Log set 2');
  await press('Next exercise');
  await settle();
  expect(await stored()).toHaveLength(2);
  // A third set with no signal, then the app closes. The other device deletes the first two.
  await press(/^Bench press.*Open it$/i);
  const from = supabase.from;
  supabase.from = () => { throw new Error('offline'); };
  try {
    await type(/^Reps/, '9');
    await press('Log set 3');
    await act(async () => app.unmount());
    await settle();
  } finally {
    supabase.from = from;
  }
  await supabase.from('workout_sets').delete().eq('day', today);
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
  await press('Back to your workout');
  await settle(200);
  await press('Next exercise');
  await press('Finish workout');
  await settle(200);
  expect(await stored()).toEqual(['1: 20×9']);
});

test('Fit: a workout deleted on another device is not brought back', async () => {
  await inGym('Chest');
  await press(/^Bench press/i);
  await type(/^Weight in/, '20');
  await press('Log set 1');
  await press('Next exercise');
  await settle();
  await act(async () => app.unmount());
  await settle();
  await supabase.from('workout_sets').delete().eq('day', today);
  await supabase.from('weight_logs').update({ gym: false, muscles: [], updated_at: new Date(Date.now() + 1000).toISOString() }).eq('day', today);
  await act(async () => { app = ReactTestRenderer.create(<App />); });
  await settle();
  await press(/^Back to your workout|^Today is logged/);
  await settle(200);
  expect(says('Finish workout')).toBe(false);
  expect(app.root.findAll(n => /^Rest/.test(String(n.props.accessibilityLabel))).length).toBeGreaterThan(0);
  await act(async () => app.unmount());
  await settle();
  expect(await stored()).toEqual([]);
});

test('Fit: last time shows set by set, each set starts from it, and the drop comes back too', async () => {
  const key = 'incline-bench';
  const day = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const row = (n: number, set_no: number, weight_kg: number, reps: number) => ({ id: `00000000-0000-4000-8000-00000000009${n}`, user_id: 'me', day, exercise_key: key, muscle: 'chest', set_no, reps, weight_kg, created_at: `${day}T10:0${n}:00Z` });
  const user_id = ((await supabase.from('workout_sets').select('*')).data as any[])[0].user_id;
  await supabase.from('workout_sets').insert([row(1, 1, 5, 12), row(2, 2, 7, 12), row(3, 3, 7, 10), row(4, 3, 5, 2)].map(r => ({ ...r, user_id })));
  try {
    await inGym('Chest');
    await press('All exercises');
    await type(/^Search exercises/, 'incline bench press');
    await press(/^Incline bench press/i);
    const strip = () => [...new Set(app.root.findAll(n => /^Set \d+: last time/.test(String(n.props.accessibilityLabel))).map(n => String(n.props.accessibilityLabel)))].join('. ');
    expect(strip()).toMatch('Set 1: last time 5×12, now on the dial 5×12, the same. Set 2: last time 7×12, today not yet. Set 3: last time 7×10 + 5×2, today not yet');
    await type(/^Reps/, '14');
    expect(strip()).toMatch('now on the dial 5×14, better');
    await press('Log set 1');
    expect(strip()).toMatch('Set 1: last time 5×12, today 5×14, better. Set 2: last time 7×12, now on the dial 7×12, the same');
    await press('Log set 2');
    expect(strip()).toMatch('Set 3: last time 7×10 + 5×2, now on the dial 7×10');
    await press('Log set 3');
    await tap('Finish 2 reps lighter');
    expect(strip()).toMatch('now on the dial 7×10 + 5×2, the same');
    await press('Log lighter reps');
    await press('Next exercise');
    expect(says('Finish workout')).toBe(true);
    expect(await stored()).toEqual(['1: 5×14', '2: 7×12', '3: 7×10', '3: 5×2']);
  } finally {
    await supabase.from('workout_sets').delete().eq('day', day).eq('exercise_key', key);
  }
});

test('Fit: three sessions of curls, each compared with the one before it only', async () => {
  const key = 'db-curl';
  const ago = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
  const user_id = ((await supabase.from('workout_sets').select('*')).data as any[])[0].user_id;
  const save = (day: string, tag: string, sets: [number, number, number][]) => supabase.from('workout_sets').insert(sets.map(([set_no, weight_kg, reps], i) => ({ id: `00000000-0000-4000-8000-0000000${tag}0${i}`, user_id, day, exercise_key: key, muscle: 'biceps', set_no, reps, weight_kg, created_at: `${day}T10:0${i}:00Z` })));
  const curls = async () => {
    await inGym('Biceps');
    await press('All exercises');
    await type(/^Search exercises/, 'dumbbell curl');
    await press(/^Dumbbell curl/i);
  };
  const strip = () => [...new Set(app.root.findAll(n => /^Set \d+: last time/.test(String(n.props.accessibilityLabel))).map(n => String(n.props.accessibilityLabel)))].join('. ');
  try {
    // Session 1 is there; this is session 2.
    await save(ago(2), 'a100', [[1, 6, 12], [2, 6, 12], [3, 7.5, 12]]);
    await curls();
    expect(strip()).toMatch('Set 1: last time 6×12, now on the dial 6×12, the same. Set 2: last time 6×12, today not yet. Set 3: last time 7.5×12, today not yet');
    await press('Log set 1');
    await press(/^Weight in .*more$/);
    await press('Log set 2');
    expect(strip()).toMatch('Set 2: last time 6×12, today 7.5×12, better. Set 3: last time 7.5×12, now on the dial 7.5×12');
    await type(/^Reps/, '7');
    await press('Log set 3');
    await tap('Finish 5 reps lighter');
    await press('Log lighter reps');
    await press('Next exercise');
    expect(await stored()).toEqual(['1: 6×12', '2: 7.5×12', '3: 7.5×7', '3: 6×5']);
    await act(async () => app.unmount());
    // Session 3 shows session 2, not session 1.
    await clear();
    await save(ago(1), 'b200', [[1, 6, 12], [2, 7.5, 12], [3, 7.5, 7], [3, 6, 5]]);
    await curls();
    expect(strip()).toMatch('Set 1: last time 6×12, now on the dial 6×12, the same. Set 2: last time 7.5×12, today not yet. Set 3: last time 7.5×7 + 6×5, today not yet');
    await press('Log set 1');
    await press('Log set 2');
    await type(/^Reps/, '12');
    await press('Log set 3');
    expect(strip()).toMatch('Set 3: last time 7.5×7 + 6×5, today 7.5×12, better');
  } finally {
    for (const n of [1, 2]) await supabase.from('workout_sets').delete().eq('day', ago(n)).eq('exercise_key', key);
  }
});
