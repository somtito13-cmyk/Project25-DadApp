// DadApp — Checkr Webhook Handler
// Receives background check completion callbacks from Checkr
// Updates mentor_profiles.background_check_status accordingly

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CHECKR_WEBHOOK_SECRET = process.env.CHECKR_WEBHOOK_SECRET;

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' };
  }

  try {
    const payload = JSON.parse(event.body);
    const { type, data } = payload;

    console.log(`Checkr webhook received: ${type}`, data?.object?.id);

    // We care about report completion events
    if (type !== 'report.completed' && type !== 'invitation.completed') {
      return { statusCode: 200, body: JSON.stringify({ received: true, ignored: true }) };
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    // Determine the check result
    const reportStatus = data?.object?.status;
    const adjudication = data?.object?.adjudication;
    const invitationId = data?.object?.invitation_id || data?.object?.id;

    // Map Checkr status to our status
    let bgStatus = 'failed';
    if (reportStatus === 'clear' || adjudication === 'engaged') {
      bgStatus = 'passed';
    }

    // Find mentor by background_check_id and update
    const { data: updated, error } = await supabase
      .from('mentor_profiles')
      .update({
        background_check_status: bgStatus,
        background_check_completed_at: new Date().toISOString(),
        verified_at: bgStatus === 'passed' ? new Date().toISOString() : null,
      })
      .eq('background_check_id', invitationId)
      .select();

    if (error) {
      console.error('Failed to update mentor profile:', error);
      throw error;
    }

    console.log(`Background check ${bgStatus} for invitation ${invitationId}. Updated ${updated?.length || 0} mentor(s).`);

    return {
      statusCode: 200,
      body: JSON.stringify({ received: true, status: bgStatus }),
    };
  } catch (err) {
    console.error('Checkr webhook error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
