// DadApp — Create Stripe Checkout Session
// POST { amount, type, targetId, frequency, sponsorId, successUrl, cancelUrl }
// Returns { sessionUrl } for redirect to Stripe-hosted checkout

exports.handler = async (event) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
  };

  // Handle preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const { amount, type, targetId, frequency, sponsorId, successUrl, cancelUrl } =
      JSON.parse(event.body || '{}');

    // Validate required fields
    if (!amount || amount < 1) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Amount must be at least $1' }),
      };
    }

    if (!type || !['gear', 'program', 'general'].includes(type)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid sponsorship type' }),
      };
    }

    if (!frequency || !['one-time', 'monthly'].includes(frequency)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid frequency' }),
      };
    }

    const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

    // Dev mode — no Stripe key, return simulated success
    if (!STRIPE_SECRET_KEY) {
      console.log('[create-checkout] No STRIPE_SECRET_KEY — returning simulated session');
      const simulatedId = `sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          sessionUrl: successUrl || 'https://dadapp.netlify.app/sponsor/success',
          sessionId: simulatedId,
          simulated: true,
        }),
      };
    }

    // Real Stripe integration
    const stripe = require('stripe')(STRIPE_SECRET_KEY);

    // Build description for the checkout
    const typeLabels = {
      gear: "Kid's Gear Sponsorship",
      program: 'Program Sponsorship',
      general: 'General DadApp Donation',
    };

    const metadata = {
      sponsorId: sponsorId || 'anonymous',
      type,
      targetId: targetId || 'none',
      frequency,
    };

    if (frequency === 'monthly') {
      // Create a subscription checkout session
      // First, create or retrieve a price for the recurring amount
      const price = await stripe.prices.create({
        unit_amount: amount * 100, // cents
        currency: 'usd',
        recurring: { interval: 'month' },
        product_data: {
          name: typeLabels[type],
          metadata,
        },
      });

      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price: price.id, quantity: 1 }],
        success_url: successUrl || 'https://dadapp.netlify.app/sponsor/success?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: cancelUrl || 'https://dadapp.netlify.app/sponsor/cancel',
        metadata,
      });

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ sessionUrl: session.url, sessionId: session.id }),
      };
    } else {
      // One-time payment checkout session
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              unit_amount: amount * 100, // cents
              product_data: {
                name: typeLabels[type],
                metadata,
              },
            },
            quantity: 1,
          },
        ],
        success_url: successUrl || 'https://dadapp.netlify.app/sponsor/success?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: cancelUrl || 'https://dadapp.netlify.app/sponsor/cancel',
        metadata,
      });

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ sessionUrl: session.url, sessionId: session.id }),
      };
    }
  } catch (err) {
    console.error('[create-checkout] Error:', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to create checkout session' }),
    };
  }
};
