import React, { useState } from 'react';
import { report } from './data';
import { Btn, Pair, Notice, Sheet, type Note } from './ui';
import { Facts, type Fact } from './visual';

/** The one way to report something: what happens as pictures, the result in the same window. `children` adds other choices. */
export function ReportSheet({ title, line, facts, label = 'Report', kind, detail, id, children, onClose }: { title: string; /** What happens, for screen readers. */ line: string; /** The same as pictures. */ facts: Fact[]; label?: string; kind: Parameters<typeof report>[0]; detail: string; id?: string; children?: React.ReactNode; onClose: () => void }) {
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    const problem = await report(kind, detail, id);
    setBusy(false);
    setNote(problem ? { text: problem } : { ok: true, text: 'Reported' });
  }
  const sent = Boolean(note?.ok);
  return (
    <Sheet title={title} onClose={onClose}>
      {sent ? null : <Facts say={line} items={facts} />}
      <Notice note={note} />
      <Pair>
        {children ?? (sent ? null : <Btn kind="outline" label="Cancel" onPress={onClose} />)}
        {sent ? <Btn label="Done" onPress={onClose} /> : <Btn label={label} onPress={send} busy={busy} />}
      </Pair>
    </Sheet>
  );
}
