// DadApp — Background Check via Checkr API
// POST { mentorUserId, firstName, lastName, email, dob, ssn, zipcode }
// Initiates a background check and stores the invitation ID

const { createClient } = require('@supabase/supabase-js');

const CHECKR_API_KEY = process.env.CHECKR_API_KEY;
const CHECKR_API_URL = 'https://api.checkr.com/v1';
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const { mentorUserId, firstName, lastName, email, dob, zipcode } = JSON.parse(event.body);

    if (!mentorUserId || !firstName || !lastName || !email) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Missing required fields: mentorUserId, firstName, lastName, email' }),
      };
    }

    // If no Checkr key configured, simulate for development
    if (!CHECKR_API_KEY || CHECKR_API_KEY === 'YOUR_CHECKR_API_KEY') {
      console.log('Checkr API key not configured — simulating background check');

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
      await supabase
        .from('mentor_profiles')
        .update({
          background_check_status: 'pending',
          background_check_id: `sim_${Date.now()}`,
        })
        .eq('user_id', mentorUserId);

      return {
        statusCode: 200,
        body: JSON.stringify({
          status: 'pending',
          message: 'Background check simulated (no Checkr API key configured)',
          checkId: `sim_${Date.now()}`,
        }),
      };
    }

    // Create candidate in Checkr
    const candidateRes = await fetch(`${CHECKR_API_URL}/candidates`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(CHECKR_API_KEY + ':').toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        first_name: firstName,
        last_name: lastName,
        email,
        dob: dob || undefined,
        zipcode: zipcode || undefined,
      }),
    });

    if (!candidateRes.ok) {
      const err = await candidateRes.text();
      throw new Error(`Checkr candidate creation failed: ${err}`);
    }

    const candidate = await candidateRes.json();

    // Create invitation (sends email to candidate for consent)
    const invitationRes = await fetch(`${CHECKR_API_URL}/invitations`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(CHECKR_API_KEY + ':').toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        candidate_id: candidate.id,
        package: 'tasker_standard', // Standard background check package
      }),
    });

    if (!invitationRes.ok) {
      const err = await invitationRes.text();
      throw new Error(`Checkr invitation creation failed: ${err}`);
    }

    const invitation = await invitationRes.json();

    // Update mentor profile with background check status
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    await supabase
      .from('mentor_profiles')
      .update({
        background_check_status: 'pending',
        background_check_id: invitation.id,
      })
      .eq('user_id', mentorUserId);

    return {
      statusCode: 200,
      body: JSON.stringify({
        status: 'pending',
        message: 'Background check initiated. The mentor will receive an email to complete the process.',
        checkId: invitation.id,
      }),
    };
  } catch (err) {
    console.error('Background check error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
