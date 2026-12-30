import { aiAllowed, models, origins, serve } from '../_shared/runtime.ts';
import { createHandler } from './handler.ts';

const handle = createHandler({
  models: models(),
  origins,
  // The address can be faked, but the limit for all visitors together still holds.
  allow: (ip) => aiAllowed(`demo:${ip}`, 6),
});

serve((request) => handle(request, request.headers.get('x-forwarded-for')?.split(',')[0].trim().slice(0, 45) || 'unknown'));
