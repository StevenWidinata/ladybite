import { runAgent } from '../agent/agent.ts';
import { countPhoto } from '../agent/count.ts';
import { withBackup } from '../agent/gemini.ts';
import { AgentError } from '../../../src/features/agent/protocol.ts';
import { createSnap } from '../payment/midtrans.ts';
import { aiAllowed, background, env, models, store } from '../_shared/runtime.ts';
import { createShop } from './shop.ts';

const serverKey = env('MIDTRANS_SERVER_KEY');

function model() {
  const list = models();
  if (!list.length) throw new AgentError('setup');
  return withBackup(list);
}

export const shop = createShop({
  store,
  createPayment: serverKey ? createSnap(serverKey, env('MIDTRANS_TEST_URL')) : null,
  agent: (snapshot, signal) => runAgent({ shop: snapshot, model: model(), signal }),
  count: async (request, signal) => {
    try {
      return await countPhoto(request, model(), signal);
    } catch (error) {
      if (!(error instanceof AgentError)) console.error(error);
      return { type: 'error', code: error instanceof AgentError ? error.code : 'invalid' };
    }
  },
  aiAllowed: (who) => aiAllowed(who, 12),
  background,
});
