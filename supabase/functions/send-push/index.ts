import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    // Verify caller JWT
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const { targetUserId, title, messageText } = await req.json();
    if (!targetUserId || typeof targetUserId !== 'string' || !title || !messageText) {
      return new Response(JSON.stringify({ error: 'Invalid payload' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    if (targetUserId === user.id) {
      return new Response(JSON.stringify({ skipped: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Prevent push spam if sender is blocked by target
    const { data: blockRow } = await supabaseAdmin
      .from('blocks')
      .select('blocker_id')
      .eq('blocker_id', targetUserId)
      .eq('blocked_user_id', user.id)
      .maybeSingle();

    if (blockRow) {
      return new Response(JSON.stringify({ skipped: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const { data: targetProfile } = await supabaseAdmin
      .from('profiles')
      .select('onesignal_id')
      .eq('id', targetUserId)
      .single();

    if (!targetProfile?.onesignal_id) {
      return new Response(JSON.stringify({ error: 'Target user has no onesignal_id' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const restKey = Deno.env.get('ONESIGNAL_REST_KEY') || '';
    const appId = Deno.env.get('ONESIGNAL_APP_ID') || '';

    // รองรับทั้ง Key รูปแบบใหม่ (os_v2_app_...) และรูปแบบเดิม
    const oneSignalAuth = restKey.startsWith('os_v2_app_') ? `Key ${restKey}` : `Basic ${restKey}`;

    const onesignalRes = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Authorization': oneSignalAuth
      },
      body: JSON.stringify({
        app_id: appId,
        include_subscription_ids: [targetProfile.onesignal_id],
        headings: { en: String(title).slice(0, 80), th: String(title).slice(0, 80) },
        contents: { en: String(messageText).slice(0, 200), th: String(messageText).slice(0, 200) }
      })
    });

    const resData = await onesignalRes.json();

    return new Response(JSON.stringify({ success: true, resData }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
