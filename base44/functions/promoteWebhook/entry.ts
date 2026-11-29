import Stripe from 'npm:stripe@14.21.0';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));

Deno.serve(async (req) => {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');

  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature error:', err.message);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const item_id = session.metadata?.item_id;

    if (item_id && session.payment_status === 'paid') {
      try {
        const base44 = createClientFromRequest(req);

        // Fetch item details for reference
        const items = await base44.asServiceRole.entities.Item.filter({ id: item_id });
        const item = items[0];

        // Record payment - admin will manually activate
        await base44.asServiceRole.entities.PromotePayment.create({
          item_id,
          item_title: item?.title || '',
          seller_email: item?.created_by || '',
          stripe_session_id: session.id,
          amount: (session.amount_total || 0) / 100,
          type: 'promote',
          status: 'paid'
        });

        console.log(`Payment recorded for item ${item_id}, awaiting admin activation`);
      } catch (err) {
        console.error('Failed to record payment:', err.message);
      }
    }
  }

  return Response.json({ received: true });
});