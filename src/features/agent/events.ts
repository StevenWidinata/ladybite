import { AgentError, type AgentEvent } from './protocol.ts';

const NEWLINE = 10;

/** Reads one JSON event per line. Lines are decoded whole, so split characters stay intact. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<AgentEvent> {
  const reader = body.getReader();
  let rest: number[] = [];
  try {
    for (;;) {
      let part;
      try {
        part = await reader.read();
      } catch {
        throw new AgentError('offline');
      }
      if (part.done) return;
      for (const byte of part.value) {
        if (byte !== NEWLINE) rest.push(byte);
        else {
          const line = new TextDecoder().decode(new Uint8Array(rest));
          rest = [];
          if (line.trim()) yield parse(line);
        }
      }
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

function parse(line: string): AgentEvent {
  try {
    return JSON.parse(line) as AgentEvent;
  } catch {
    throw new AgentError('invalid');
  }
}
