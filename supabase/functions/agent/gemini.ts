/** Calls Gemini through the Interactions API. Nothing is stored at Google (`store: false`). */
import { AgentError } from '../../../src/features/agent/protocol.ts';

export type FunctionCall = { type: 'function_call'; id: string; name: string; arguments?: unknown };
/** Steps go back to the model exactly as received, so unknown fields must survive. */
export type ModelStep = { type: string; [key: string]: unknown };
export type Tool = { type: 'function'; name: string; description: string; parameters: object };
export type ModelRequest = { system: string; tools: Tool[]; input: ModelStep[]; signal: AbortSignal };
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
const CALL_TIMEOUT = 30_000;

type Options = { apiKey: string; model: string; fetch?: typeof fetch };

export function gemini({ apiKey, model, fetch: send = fetch }: Options): Model {
  return async ({ system, tools, input, signal }) => {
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
          generation_config: { thinking_level: 'low', tool_choice: 'any', max_output_tokens: 4096 },
        }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(CALL_TIMEOUT)]),
      });
      body = await response.json().catch(() => ({}));
    } catch (error) {
      const late = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
      throw new AgentError(late ? 'timeout' : 'busy');
    }
    if (!response.ok) {
      console.error(`Gemini ${response.status}: ${String(body.error?.message ?? '').slice(0, 300)}`);
      if (response.status === 429) throw new QuotaError(Number(response.headers.get('retry-after')) || undefined);
      throw new AgentError(response.status >= 500 ? 'busy' : 'setup');
    }
    if (!Array.isArray(body.steps) || body.status === 'failed') throw new AgentError('invalid');
    return body.steps;
  };
}
