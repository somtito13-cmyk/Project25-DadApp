// DadApp — Stripe Webhook Handler
// Receives checkout.session.completed and invoice.paid events
// Records sponsorships and ledger entries in Supabase

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
  const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) {
    console.error('[stripe-webhook] Missing Stripe env vars');
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Server misconfigured — missing Stripe keys' }),
    };
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('[stripe-webhook] Missing Supabase env vars');
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Server misconfigured — missing Supabase keys' }),
    };
  }

  const stripe = require('stripe')(STRIPE_SECRET_KEY);
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Verify webhook signature
  let stripeEvent;
  try {
    const sig = event.headers['stripe-signature'];
    stripeEvent = stripe.webhooks.constructEvent(event.body, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('[stripe-webhook] Signature verification failed:', err.message);
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Invalid signature' }),
    };
  }

  console.log(`[stripe-webhook] Received event: ${stripeEvent.type}`);

  try {
    if (stripeEvent.type === 'checkout.session.completed') {
      const session = stripeEvent.data.object;
      const metadata = session.metadata || {};

      const sponsorId = metadata.sponsorId;
      const type = metadata.type || 'general';
      const targetId = metadata.targetId !== 'none' ? metadata.targetId : null;
      const frequency = metadata.frequency || 'one-time';

      // Amount is in cents for one-time payments
      const amountCents = session.amount_total || 0;
      const amount = amountCents / 100;

      if (!sponsorId || sponsorId === 'anonymous') {
        console.log('[stripe-webhook] Anonymous donation — recording without sponsor link');
      }

      // Create the sponsorship record
      const { data: sponsorship, error: sponsorError } = await supabase
        .from('sponsorships')
        .insert({
          sponsor_id: sponsorId !== 'anonymous' ? sponsorId : null,
          amount,
          type: frequency,
          target_type: type,
          target_id: targetId,
          stripe_session_id: session.id,
          stripe_subscription_id: session.subscription || null,
          status: 'active',
        })
        .select()
        .single();

      if (sponsorError) {
        console.error('[stripe-webhook] Failed to create sponsorship:', sponsorError);
        // Don't return 500 — Stripe will retry. Log and acknowledge.
      } else {
        // Create the initial ledger entry
        const { error: ledgerError } = await supabase.from('sponsorship_ledger').insert({
          sponsorship_id: sponsorship.id,
          amount,
          type: 'payment',
          description: `${frequency === 'monthly' ? 'Monthly' : 'One-time'} sponsorship — ${type}`,
        });

        if (ledgerError) {
          console.error('[stripe-webhook] Failed to create ledger entry:', ledgerError);
        }

        console.log(`[stripe-webhook] Sponsorship ${sponsorship.id} created — $${amount}`);
      }
    } else if (stripeEvent.type === 'invoice.paid') {
      // Recurring payment — find the existing sponsorship by subscription ID
      const invoice = stripeEvent.data.object;
      const subscriptionId = invoice.subscription;
      const amountCents = invoice.amount_paid || 0;
      const amount = amountCents / 100;

      if (!subscriptionId) {
        console.log('[stripe-webhook] invoice.paid without subscription — skipping');
        return { statusCode: 200, headers, body: JSON.stringify({ received: true }) };
      }

      // Find the sponsorship with this subscription ID
      const { data: sponsorships, error: findError } = await supabase
        .from('sponsorships')
        .select('id')
        .eq('stripe_subscription_id', subscriptionId)
        .limit(1);

      if (findError || !sponsorships || sponsorships.length === 0) {
        console.warn('[stripe-webhook] No sponsorship found for subscription:', subscriptionId);
        return { statusCode: 200, headers, body: JSON.stringify({ received: true }) };
      }

      const sponsorshipId = sponsorships[0].id;

      // Add a ledger entry for this recurring payment
      const { error: ledgerError } = await supabase.from('sponsorship_ledger').insert({
        sponsorship_id: sponsorshipId,
        amount,
        type: 'payment',
        description: `Monthly recurring payment — $${amount}`,
      });

      if (ledgerError) {
        console.error('[stripe-webhook] Failed to create recurring ledger entry:', ledgerError);
      } else {
        console.log(`[stripe-webhook] Recurring payment logged for sponsorship ${sponsorshipId}`);
      }
    } else {
      console.log(`[stripe-webhook] Unhandled event type: ${stripeEvent.type}`);
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ received: true }),
    };
  } catch (err) {
    console.error('[stripe-webhook] Processing error:', err);
    // Return 200 to prevent Stripe from retrying — log the error for investigation
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ received: true, warning: 'Processing error logged' }),
    };
  }
};
