/** Answers usually take 2 to 5 seconds. */
const SECOND_TRY = 15_000;

/** An answer can get lost on its way to the phone. So after a while this asks once more, and the first good answer wins. */
export async function askTwice<T>(ask: (signal: AbortSignal, again: boolean) => Promise<T>, signal: AbortSignal, wait = SECOND_TRY): Promise<T> {
  const tries: AbortController[] = [];
  // Stays on after the answer, because a plan keeps streaming.
  signal.addEventListener('abort', () => tries.forEach((t) => t.abort()));
  const go = async (again: boolean) => {
    const own = new AbortController();
    tries.push(own);
    if (signal.aborted) own.abort();
    const answer = await ask(own.signal, again);
    tries.forEach((t) => { if (t !== own) t.abort(); });
    return answer;
  };

  const first = go(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => { timer = setTimeout(() => done(null), wait); });
  try {
    const early = await Promise.race([first.then((answer) => ({ answer })), late]);
    if (early) return early.answer;
  } finally {
    clearTimeout(timer);
  }
  const second = go(true);
  return Promise.race([first.catch(() => second), second.catch(() => first)]);
}
