import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';
import Stripe from 'npm:stripe@14';

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY"));

Deno.serve(async (req) => {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature error:', err.message);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const metadata = session.metadata;

    if (metadata?.type === 'portfolio_activation' && metadata?.user_email) {
      try {
        const base44 = createClientFromRequest(req);
        const users = await base44.asServiceRole.entities.User.filter({ email: metadata.user_email });
        if (users.length > 0) {
          await base44.asServiceRole.entities.User.update(users[0].id, {
            portfolio_active: true,
          });
          console.log(`Portfolio activated for ${metadata.user_email}`);
        }
      } catch (err) {
        console.error('Error activating portfolio:', err);
      }
    }
  }

  return Response.json({ received: true });
});