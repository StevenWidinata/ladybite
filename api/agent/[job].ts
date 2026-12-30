/** The agent for the web app and the demo mode, hosted on Vercel next to the web page. */
import { geminis } from '../../supabase/functions/agent/gemini.ts';
import { createHandler } from '../../supabase/functions/agent/handler.ts';
import { listOf } from '../../supabase/functions/_shared/http.ts';

const { AI_API_KEY, AI_MODEL, ALLOWED_ORIGINS, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL } = process.env;
/** Vercel names only one production address, and the web app has two. */
const PAGES = ['ladybite.vercel.app', 'ladybite-app.vercel.app'];
const ownPages = [...PAGES, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL].flatMap((host) => host ? [`https://${host}`] : []);
const handle = createHandler({ models: geminis(AI_API_KEY, AI_MODEL), origins: [...ownPages, ...listOf(ALLOWED_ORIGINS)] });

export const maxDuration = 120;

export default {
  // Vercel writes this header itself, so visitors cannot fake their address.
  fetch: (request: Request) => handle(request, request.headers.get('x-forwarded-for') ?? 'unknown'),
};
