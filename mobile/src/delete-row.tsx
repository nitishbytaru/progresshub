import React, { useState } from 'react';
import { DELETE_CONFIRM_WORD } from '../../src/lib/validation';
import { signOut } from './data';
import { Trash2, UserRound, ChartSpline, Trophy, Dumbbell } from './icons';
import { SettingRow } from './setting-row';
import { supabase } from './supabase';
import { Btn, Pair, Field, Muted, Notice, Sheet, type Note } from './ui';
import { Facts } from './visual';

/** Delete account as one line of a settings list. The window asks for the word first. Shared by both products. */
export function DeleteRow() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  function show(on: boolean) {
    setNote(null);
    setTyped('');
    setOpen(on);
  }
  async function remove() {
    setBusy(true);
    const { error } = await supabase.rpc('delete_my_account');
    setBusy(false);
    if (error) return setNote({ text: "Couldn't delete your account. Nothing was removed. Try again in a moment." });
    await signOut(true);
  }
  return (
    <>
      <SettingRow icon={Trash2} label="Delete account" danger onPress={() => show(true)} />
      {open ? (
        <Sheet title="Delete your account" onClose={() => show(false)}>
          <Facts say="This erases your profile, impression logs, leaderboard spot and all fit data. It can't be undone." items={[{ Icon: UserRound, label: 'Profile', state: 'gone' }, { Icon: ChartSpline, label: 'X logs', state: 'gone' }, { Icon: Trophy, label: 'Rank', state: 'gone' }, { Icon: Dumbbell, label: 'All of Fit', state: 'gone' }]} />
          <Muted>This can't be undone.</Muted>
          <Field label={`Type ${DELETE_CONFIRM_WORD} to confirm`} value={typed} onChangeText={setTyped} autoCorrect={false} />
          <Notice note={note} />
          <Pair>
            <Btn kind="outline" label="Cancel" onPress={() => show(false)} />
            <Btn kind="danger" label="Delete account" onPress={remove} busy={busy} disabled={typed.trim().toLowerCase() !== DELETE_CONFIRM_WORD} />
          </Pair>
        </Sheet>
      ) : null}
    </>
  );
}
