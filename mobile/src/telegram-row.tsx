import React, { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { linkTelegram } from './api';
import { OFFLINE, must, useLoad } from './data';
import { Send, MessageSquare, Bell } from './icons';
import { SettingRow } from './setting-row';
import { supabase } from './supabase';
import { useTheme } from './theme';
import { Btn, Notice, Sheet, type Note } from './ui';
import { Facts } from './visual';

/** What you send the bot, and what it answers. */
const CHAT = { x: ['28,400', 'Logged. +1,200 today'], fit: ['72.4 kg', 'Weight saved'] };

/** Telegram as one line of a settings list. The window links or unlinks the bot. Shared by both products. */
export function TelegramRow({ product }: { product: 'x' | 'fit' }) {
  const t = useTheme();
  const table = product === 'fit' ? 'fit_telegram_links' : 'telegram_links';
  const { uid, data, reload } = useLoad(table, async id => ({ linked: Boolean(must(await supabase.from(table).select('user_id').eq('user_id', id).maybeSingle())) }));
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);

  async function connect() {
    setBusy(true);
    setNote(null);
    try {
      const { url } = await linkTelegram(product);
      if (url) await Linking.openURL(url);
    } catch (e) {
      setNote({ text: e instanceof Error && !/network/i.test(e.message) ? e.message : OFFLINE });
    }
    setBusy(false);
  }
  async function disconnect() {
    const { error } = await supabase.from(table).delete().eq('user_id', uid);
    setNote(error ? { text: OFFLINE } : { ok: true, text: 'Disconnected' });
    reload();
  }

  const bubble = { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 16 } as const;
  return (
    <>
      <SettingRow icon={Send} label="Telegram" value={data ? (data.linked ? 'Linked' : 'Off') : undefined} onPress={() => { setNote(null); setOpen(true); }} />
      {open ? (
        <Sheet title="Telegram" onClose={() => setOpen(false)}>
          <View accessible accessibilityLabel={`An example. You send: ${CHAT[product][0]}. The bot answers: ${CHAT[product][1]}`} style={{ gap: 10, paddingVertical: 6 }}>
            <View style={[bubble, { alignSelf: 'flex-end', backgroundColor: t.accent }]}><Text style={{ color: t.accentInk, fontFamily: t.bold, fontSize: 16 }}>{CHAT[product][0]}</Text></View>
            <View style={[bubble, { alignSelf: 'flex-start', borderWidth: 1, borderColor: t.line }]}><Text style={{ color: t.text, fontFamily: t.body, fontSize: 16 }}>{CHAT[product][1]}</Text></View>
          </View>
          <Facts say="Log by message. Get a nudge on missed days." items={[{ Icon: MessageSquare, label: 'Log by chat' }, { Icon: Bell, label: 'Reminders' }]} />
          <Notice note={note} />
          {data?.linked ? <Btn kind="outline" label="Disconnect Telegram" onPress={disconnect} /> : <Btn label="Link Telegram" onPress={connect} busy={busy} />}
        </Sheet>
      ) : null}
    </>
  );
}
