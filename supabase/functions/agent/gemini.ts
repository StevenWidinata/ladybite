/** Calls Gemini through the Interactions API. Nothing is stored at Google (`store: false`). */
import { AgentError } from '../../../src/features/agent/protocol.ts';
import { listOf } from '../_shared/http.ts';

export type FunctionCall = { type: 'function_call'; id: string; name: string; arguments?: unknown };
/** Steps go back to the model exactly as received, so unknown fields must survive. */
export type ModelStep = { type: string; [key: string]: unknown };
export type Tool = { type: 'function'; name: string; description: string; parameters: object };
export type ModelRequest = { system: string; tools: Tool[]; input: ModelStep[]; signal: AbortSignal; think?: 'low' | 'medium' };
export type Model = (request: ModelRequest) => Promise<ModelStep[]>;

/** The quota is full. `seconds` is how long the server asked to wait, when it said so. */
export class QuotaError extends AgentError {
  seconds?: number;
  constructor(seconds?: number) {
    super('quota');
    this.seconds = seconds;
  }
}

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
/** Free models are sometimes overloaded. Better to ask the next one than to wait long. */
const CALL_TIMEOUT = 15_000;

type Options = { apiKey: string; model: string; fetch?: typeof fetch };

export function gemini({ apiKey, model, fetch: send = fetch }: Options): Model {
  return async ({ system, tools, input, signal, think = 'low' }) => {
    let response: Response;
    let body: { status?: string; steps?: ModelStep[]; error?: { message?: string } };
    try {
      response = await send(ENDPOINT, {
        method: 'POST',
        headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          store: false,
          system_instruction: system,
          tools,
          input,
          generation_config: { thinking_level: think, tool_choice: 'any', max_output_tokens: 4096 },
        }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(CALL_TIMEOUT)]),
      });
      body = await response.json().catch(() => ({}));
    } catch (error) {
      const late = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
      throw new AgentError(late ? 'timeout' : 'busy');
    }
    if (!response.ok) {
      console.error(`${model} ${response.status}: ${String(body.error?.message ?? '').slice(0, 300)}`);
      if (response.status === 429) throw new QuotaError(Number(response.headers.get('retry-after')) || undefined);
      throw new AgentError(response.status >= 500 ? 'busy' : 'setup');
    }
    if (!Array.isArray(body.steps) || body.status === 'failed') throw new AgentError('invalid');
    return body.steps;
  };
}

/**
 * One model for one job, with the others as backup. When a model is full,
 * overloaded or gone, the next one takes over and stays for the rest of the job.
 */
export function withBackup(models: Model[]): Model {
  let current = 0;
  return async (request) => {
    let error: unknown;
    for (let tried = 0; tried < models.length; tried++) {
      try {
        return await models[current](request);
      } catch (e) {
        error = e;
        if (!(e instanceof AgentError) || request.signal.aborted) throw e;
        current = (current + 1) % models.length;
        request.input.splice(0, request.input.length, ...retell(request.input));
      }
    }
    throw error;
  };
}

/** Models sign their thoughts and tool calls, and refuse those of another model. So the next one gets the results as text. */
function retell(input: ModelStep[]): ModelStep[] {
  const calls = new Map(input.filter((s) => s.type === 'function_call').map((s) => [s.id, s]));
  return input.flatMap((step) => {
    if (step.type === 'user_input') return [step];
    if (step.type !== 'function_result') return [];
    const args = JSON.stringify(calls.get(step.call_id)?.arguments ?? {});
    const result = (step.result as { text?: string }[]).map((part) => part.text ?? '').join(' ');
    const text = `Alat ${String(step.name)} sudah dipanggil dengan ${args}. Hasilnya: ${result}`;
    return [{ type: 'user_input', content: [{ type: 'text', text }] }];
  });
}

const DEFAULT_MODELS = 'gemini-3-flash-preview,gemini-3.1-flash-lite,gemini-3.5-flash-lite';

/** Best first. Empty while there is no key. */
export const geminis = (apiKey?: string, names?: string): Model[] =>
  apiKey ? listOf(names || DEFAULT_MODELS).map((model) => gemini({ apiKey, model })) : [];
