// DadApp — Server-Side Push Notification Sender
// POST { userId, title, body, data }
// Looks up expo_push_token from profiles, sends via Expo Push API

const { createClient } = require('@supabase/supabase-js');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

exports.handler = async (event) => {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const { userId, title, body, data } = JSON.parse(event.body);

    // Validate required fields
    if (!userId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'userId is required' }),
      };
    }
    if (!title || !body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'title and body are required' }),
      };
    }

    // Initialize Supabase with service role key (bypasses RLS)
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Look up the user's push token
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('expo_push_token, display_name')
      .eq('id', userId)
      .single();

    if (profileError) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: 'User not found', details: profileError.message }),
      };
    }

    if (!profile.expo_push_token) {
      // Log the notification even if we can't push it
      await supabase.from('notifications_log').insert({
        user_id: userId,
        title,
        body,
        data: data || {},
      });

      return {
        statusCode: 200,
        body: JSON.stringify({
          sent: false,
          reason: 'User has no push token registered',
          logged: true,
        }),
      };
    }

    // Send via Expo Push API
    const pushPayload = {
      to: profile.expo_push_token,
      sound: 'default',
      title,
      body,
      data: data || {},
    };

    const pushResponse = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pushPayload),
    });

    const pushResult = await pushResponse.json();

    // Check for Expo push errors
    if (pushResult.data?.[0]?.status === 'error') {
      const pushError = pushResult.data[0];

      // If the token is invalid, clear it from the profile
      if (pushError.details?.error === 'DeviceNotRegistered') {
        await supabase
          .from('profiles')
          .update({ expo_push_token: null })
          .eq('id', userId);
      }

      // Still log the notification attempt
      await supabase.from('notifications_log').insert({
        user_id: userId,
        title,
        body,
        data: data || {},
      });

      return {
        statusCode: 200,
        body: JSON.stringify({
          sent: false,
          reason: pushError.message,
          logged: true,
        }),
      };
    }

    // Log the successful notification
    await supabase.from('notifications_log').insert({
      user_id: userId,
      title,
      body,
      data: data || {},
      sent_at: new Date().toISOString(),
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        sent: true,
        ticket: pushResult.data?.[0],
      }),
    };
  } catch (err) {
    console.error('send-push error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error', details: err.message }),
    };
  }
};
