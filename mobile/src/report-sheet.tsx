import React, { useState } from 'react';
import { report } from './data';
import { Btn, Muted, Notice, Sheet, type Note } from './ui';

/** The one way to report something: what happens in a line, the result in the same window. `children` adds other choices. */
export function ReportSheet({ title, line, label = 'Report', kind, detail, id, children, onClose }: { title: string; line: string; label?: string; kind: Parameters<typeof report>[0]; detail: string; id?: string; children?: React.ReactNode; onClose: () => void }) {
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    const problem = await report(kind, detail, id);
    setBusy(false);
    setNote(problem ? { text: problem } : { ok: true, text: "Reported. We'll review it." });
  }
  const sent = Boolean(note?.ok);
  return (
    <Sheet title={title} onClose={onClose}>
      {sent ? null : <Muted>{line}</Muted>}
      <Notice note={note} />
      {sent ? null : <Btn label={label} onPress={send} busy={busy} />}
      {children}
      <Btn kind="outline" label={sent ? 'Done' : 'Cancel'} onPress={onClose} />
    </Sheet>
  );
}
