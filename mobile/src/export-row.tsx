import React, { useEffect, useRef, useState } from 'react';
import { useUid } from './auth';
import { saveExport } from './export';
import { ChartSpline, Download, Dumbbell, Apple, Scale } from './icons';
import { SettingRow } from './setting-row';
import { buyExport, closeStore, exportOffer } from './store';
import { Btn, Notice, Pair, Sheet, type Note } from './ui';
import { Facts } from './visual';

/** Your logs as spreadsheets, bought once on Google Play. One line of a settings list, shared by both products. */
export function ExportRow() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SettingRow icon={Download} label="Export data" onPress={() => setOpen(true)} />
      {open ? <ExportSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const WAITING = { text: 'Google is still checking the payment. Come back when it is done.' };

function ExportSheet({ onClose }: { onClose: () => void }) {
  const uid = useUid();
  const [owned, setOwned] = useState(false);
  const [price, setPrice] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [note, setNote] = useState<Note>(null);
  const live = useRef(true);

  useEffect(() => {
    live.current = true;
    exportOffer()
      .then(offer => {
        if (!live.current) return;
        setOwned(offer.state === 'owned');
        setPrice(offer.price);
        if (offer.state === 'pending') setNote(WAITING);
        else if (offer.state === 'open' && !offer.price) setNote({ text: "Export isn't on sale yet." });
      })
      .catch(() => live.current && setNote({ text: "Couldn't reach Google Play. Try again." }))
      .finally(() => live.current && setBusy(false));
    return () => {
      live.current = false;
      closeStore();
    };
  }, []);

  async function save() {
    try {
      if (await saveExport(uid)) setNote({ ok: true, text: 'Saved.' });
    } catch {
      setNote({ text: "Couldn't make the file. Try again." });
    }
  }
  async function go() {
    setBusy(true);
    setNote(null);
    if (owned) await save();
    else {
      const got = await buyExport();
      if (got === 'done') {
        setOwned(true);
        await save();
      } else if (got === 'pending') {
        setPrice(null);
        setNote(WAITING);
      } else if (got === 'failed') setNote({ text: "The payment didn't go through. Try again." });
    }
    setBusy(false);
  }

  return (
    <Sheet title="Export data" onClose={onClose}>
      <Facts say="One zip file with all your logs as spreadsheets: impressions, workouts, weight and food. Buy it once, export as often as you like." items={[{ Icon: ChartSpline, label: 'X logs' }, { Icon: Dumbbell, label: 'Sets' }, { Icon: Scale, label: 'Weight' }, { Icon: Apple, label: 'Food' }]} />
      <Notice note={note} />
      <Pair>
        <Btn kind="outline" label="Close" onPress={onClose} />
        <Btn label={owned ? 'Save file' : price ? `Buy · ${price}` : 'Buy'} accessibilityLabel={!owned && price ? `Buy once for ${price}` : undefined} busy={busy} disabled={!owned && !price} onPress={go} />
      </Pair>
    </Sheet>
  );
}
