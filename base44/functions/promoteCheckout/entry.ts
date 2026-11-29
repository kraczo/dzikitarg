import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import Stripe from 'npm:stripe@14.21.0';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { item_id, success_url, cancel_url } = await req.json();

    if (!item_id) {
      return Response.json({ error: 'Brak item_id' }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card', 'blik'],
      line_items: [{
        price: 'price_1TFkbx6yrJkMNRIj0A1D79PC',
        quantity: 1,
      }],
      mode: 'payment',
      success_url: success_url || `${req.headers.get('origin') || 'https://app.base44.com'}/Profile?promoted=1`,
      cancel_url: cancel_url || `${req.headers.get('origin') || 'https://app.base44.com'}/Profile`,
      metadata: {
        item_id,
        base44_app_id: Deno.env.get('BASE44_APP_ID'),
      },
    });

    return Response.json({ url: session.url });
  } catch (error) {
    console.error('promoteCheckout error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});