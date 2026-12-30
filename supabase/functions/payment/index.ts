import { env, serve } from '../_shared/runtime.ts';
import { shop } from '../shop/parts.ts';
import { createPaymentHandler } from './handler.ts';

serve(createPaymentHandler({ serverKey: env('MIDTRANS_SERVER_KEY'), settle: shop.settle }));
