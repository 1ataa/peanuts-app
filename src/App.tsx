import React, { useState, useEffect, useRef } from 'react';
import OneSignal from 'react-onesignal';
import { supabase, ONESIGNAL_APP_ID } from './lib/supabase';
import PeanutsLanding from './PeanutsLanding';
import AuthOTP from './AuthOTP';
import PeanutsMain from './PeanutsMain';
import PublicChat from './PublicChat';

export { supabase };

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'landing' | 'otp' | 'public_chat'>('landing');
  const currentUserIdRef = useRef<string | null>(null);

  // บันทึกรหัสมือถือผู้ใช้ลง Supabase เพื่อให้ส่ง Push Notification หาเครื่องนี้ได้
  const saveOneSignalSubscription = async (userId: string) => {
    try {
      const subId = OneSignal.User?.PushSubscription?.id;
      if (subId && userId) {
        await supabase
          .from('profiles')
          .update({ onesignal_id: subId })
          .eq('id', userId);
      }
    } catch (err) {
      console.error('OneSignal Subscription Error:', err);
    }
  };

  useEffect(() => {
    let oneSignalListenerAdded = false;

    const handleSubscriptionChange = (event: any) => {
      const subId = event?.current?.id || OneSignal.User?.PushSubscription?.id;
      if (subId && currentUserIdRef.current) {
        supabase
          .from('profiles')
          .update({ onesignal_id: subId })
          .eq('id', currentUserIdRef.current);
      }
    };

    // Initialize OneSignal & ขอสิทธิ์ส่งแจ้งเตือน
    OneSignal.init({
      appId: ONESIGNAL_APP_ID,
      allowLocalhostAsSecureOrigin: true,
      serviceWorkerPath: "OneSignalSDKWorker.js",
      serviceWorkerParam: { scope: "/" },
    }).then(async () => {
      if (OneSignal.User?.PushSubscription?.addEventListener) {
        OneSignal.User.PushSubscription.addEventListener('change', handleSubscriptionChange);
        oneSignalListenerAdded = true;
      }
      await OneSignal.Notifications.requestPermission();
      if (currentUserIdRef.current) {
        await saveOneSignalSubscription(currentUserIdRef.current);
      }
    }).catch((err) => {
      console.error('OneSignal init error:', err);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      currentUserIdRef.current = session?.user?.id ?? null;
      if (session?.user) saveOneSignalSubscription(session.user.id);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      currentUserIdRef.current = session?.user?.id ?? null;
      if (session?.user) saveOneSignalSubscription(session.user.id);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
      if (oneSignalListenerAdded && OneSignal.User?.PushSubscription?.removeEventListener) {
        OneSignal.User.PushSubscription.removeEventListener('change', handleSubscriptionChange);
      }
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F9F8] flex items-center justify-center text-neutral-500 text-xs font-sans animate-fade-in">
        กำลังโหลดระบบ...
      </div>
    );
  }

  if (viewMode === 'public_chat') {
    return <PublicChat session={session} onBack={() => setViewMode('landing')} />;
  }

  if (session) {
    return (
      <PeanutsMain 
        session={session} 
        onOpenPublicChat={() => setViewMode('public_chat')} 
      />
    );
  }

  if (viewMode === 'otp') {
    return <AuthOTP onBack={() => setViewMode('landing')} />;
  }

  return (
    <PeanutsLanding 
      onAccept={() => setViewMode('otp')} 
      onOpenPublicChat={() => setViewMode('public_chat')} 
    />
  );
}