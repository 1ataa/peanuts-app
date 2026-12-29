import React, { useState, useEffect, useRef } from 'react';
import {
  Heart, X, MessageSquare, User, LogOut, Sparkles, Send,
  ArrowLeft, Loader2, Mic, Square, Plus, Trash2,
  ChevronLeft, ChevronRight, Star, ShieldCheck, SlidersHorizontal, Bell, RotateCcw, BellOff, Image as ImageIcon, RefreshCw,
  Flag, ShieldAlert, BadgeCheck, Mail, KeyRound, ArrowRight, UserMinus
} from 'lucide-react';
import { supabase, verifyAuthClient, PUBLIC_PROFILE_COLUMNS, PUBLIC_PROFILE_COLUMNS_WITH_STATUS } from './lib/supabase';
import PeanutLogo, { PeanutIcon } from './PeanutLogo';

const KU_FACULTIES = [
  'ไม่ระบุ',
  'คณะเกษตร กำแพงแสน',
  'คณะวิศวกรรมศาสตร์ กำแพงแสน',
  'คณะวิทยาศาสตร์การกีฬาและการออกกำลังกาย',
  'คณะศึกษาศาสตร์และเวชศาสตร์การกีฬา',
  'คณะศิลปศาสตร์และวิทยาศาสตร์',
  'คณะอุตสาหกรรมบริการ',
  'คณะประมง (กำแพงแสน)',
  'คณะสัตวแพทยศาสตร์',
  'คณะสิ่งแวดล้อม'
];

export default function PeanutsMain({ 
  session, 
  onOpenPublicChat 
}: { 
  session: any; 
  onOpenPublicChat?: () => void;
}) {
  const [tab, setTab] = useState<'discover' | 'matches' | 'profile'>('discover');
  const [profiles, setProfiles] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [cardPhotoIndex, setCardPhotoIndex] = useState(0);
  const [detailPhotoIndex, setDetailPhotoIndex] = useState(0);
  const [myProfile, setMyProfile] = useState<any>(null);
  const [historyStack, setHistoryStack] = useState<number[]>([]);
  
  // Refreshing States
  const [isRefreshingDiscover, setIsRefreshingDiscover] = useState(false);
  const [isRefreshingMatches, setIsRefreshingMatches] = useState(false);

  // Swipe Animation & Zero-Rerender Touch Drag Refs
  const [swipeDirection, setSwipeDirection] = useState<'like' | 'pass' | 'superlike' | 'rewind' | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const likeBadgeRef = useRef<HTMLDivElement | null>(null);
  const nopeBadgeRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetXRef = useRef(0);
  const dragStartTimeRef = useRef(0);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const swipeLockedAxisRef = useRef<'x' | 'y' | null>(null);
  const isDraggingRef = useRef(false);
  const didDragRef = useRef(false);
  const [infoToast, setInfoToast] = useState<string | null>(null);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});
  const showInfoToast = (msg: string) => {
    setInfoToast(msg);
    setTimeout(() => setInfoToast(null), 2600);
  };

  // Modals & Safety
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [matchedUser, setMatchedUser] = useState<any>(null);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [verifiedFilter, setVerifiedFilter] = useState(false);

  // Verify KU Identity Modal States
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [verifyOtp, setVerifyOtp] = useState('');
  const [verifyStep, setVerifyStep] = useState<'email' | 'otp'>('email');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyToast, setVerifyToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Profile Form States
  const [displayName, setDisplayName] = useState('');
  const [age, setAge] = useState('20');
  const [faculty, setFaculty] = useState('ไม่ระบุ');
  const [year, setYear] = useState('ชั้นปีที่ 1');
  const [gender, setGender] = useState('หญิง');
  const [interestedIn, setInterestedIn] = useState('all');
  const [bio, setBio] = useState('');
  const [photos, setPhotos] = useState<string[]>(['', '', '']);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);

  // Chat, Match & Notification States
  const [matches, setMatches] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadingChatImage, setUploadingChatImage] = useState(false);
  
  // Notification States
  const [unreadCounts, setUnreadCounts] = useState<{ [userId: string]: number }>({});
  const [toastNotification, setToastNotification] = useState<{ senderName: string; text: string; senderObj: any } | null>(null);
  
  // Push Notification Subscribed State
  const [isPushSubscribed, setIsPushSubscribed] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // ตรวจสอบสถานะ Push Subscription & ผูก OneSignal Login ID
  useEffect(() => {
    const checkNotificationStatus = async () => {
      try {
        const savedSubState = localStorage.getItem('peanuts_push_subscribed');
        if (savedSubState !== null) {
          setIsPushSubscribed(savedSubState === 'true');
        }

        const OneSignal = (window as any).OneSignal;
        if (OneSignal) {
          if (session?.user?.id) {
            await OneSignal.login(session.user.id);
          }

          if (OneSignal.User?.PushSubscription) {
            const optedIn = OneSignal.User.PushSubscription.optedIn;
            const subId = OneSignal.User.PushSubscription.id;
            
            setIsPushSubscribed(!!optedIn);
            localStorage.setItem('peanuts_push_subscribed', String(!!optedIn));

            if (subId && session?.user?.id) {
              await supabase
                .from('profiles')
                .update({ onesignal_id: subId })
                .eq('id', session.user.id);
            }

            OneSignal.User.PushSubscription.addEventListener("change", async (event: any) => {
              const isOptedIn = !!event.current?.optedIn;
              setIsPushSubscribed(isOptedIn);
              localStorage.setItem('peanuts_push_subscribed', String(isOptedIn));

              const currentSubId = OneSignal.User.PushSubscription.id;
              if (isOptedIn && currentSubId && session?.user?.id) {
                await supabase
                  .from('profiles')
                  .update({ onesignal_id: currentSubId })
                  .eq('id', session.user.id);
              }
            });
          }
        }
      } catch (e) {
        console.error("Notification status check error:", e);
      }
    };
    checkNotificationStatus();
  }, [session]);

  // ฟังก์ชันสลับเปิด/ปิดการแจ้งเตือน (พร้อมบันทึกลง localStorage)
  const handleTogglePushNotification = async () => {
    try {
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;

      if (isIOS && !isStandalone) {
        alert("บน iPhone/iPad ต้องกดปุ่มแชร์ 📤 ด้านบน แล้วเลือก 'เพิ่มไปยังหน้าโฮม' (Add to Home Screen) ก่อน จึงจะสามารถเปิดการแจ้งเตือนได้ครับ");
        return;
      }

      if (typeof window === 'undefined' || !('Notification' in window)) {
        alert('เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน');
        return;
      }

      if (Notification.permission === 'denied') {
        alert("เบราว์เซอร์ถูกบล็อกการแจ้งเตือนไว้ครับ! กรุณากดไอคอนแม่กุญแจ/การตั้งค่าสิทธิ์ แล้วเปลี่ยน Notifications เป็น 'Allow'");
        return;
      }

      let perm = Notification.permission;
      if (perm === 'default') {
        perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          setIsPushSubscribed(false);
          localStorage.setItem('peanuts_push_subscribed', 'false');
          return;
        }
      }

      const OneSignal = (window as any).OneSignal;
      if (OneSignal?.User?.PushSubscription) {
        if (isPushSubscribed) {
          await OneSignal.User.PushSubscription.optOut();
          setIsPushSubscribed(false);
          localStorage.setItem('peanuts_push_subscribed', 'false');
        } else {
          await OneSignal.User.PushSubscription.optIn();
          setIsPushSubscribed(true);
          localStorage.setItem('peanuts_push_subscribed', 'true');

          const subId = OneSignal.User.PushSubscription.id;
          if (subId && session?.user?.id) {
            await supabase
              .from('profiles')
              .update({ onesignal_id: subId })
              .eq('id', session.user.id);
          }
        }
      } else {
        const newState = !isPushSubscribed;
        setIsPushSubscribed(newState);
        localStorage.setItem('peanuts_push_subscribed', String(newState));
      }
    } catch (err) {
      console.error("Toggle notification failed:", err);
    }
  };

  // ยิง Push Notification ผ่าน Supabase Edge Function (ปลอดภัย 100%)
const sendPushToDevice = async (targetUserId: string, title: string, messageText: string) => {
  try {
    console.log('🚀 Triggering send-push function for:', targetUserId);
    const { data, error } = await supabase.functions.invoke('send-push', {
      body: {
        targetUserId,
        title,
        messageText
      }
    });

    if (error) {
      console.error('Edge Function Push Error:', error);
    } else {
      console.log('Push success:', data);
    }
  } catch (err) {
    console.error('Push send failed:', err);
  }
};

  const playNotificationSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
  };

  // Verified / Non-verified Badge Component
  const VerifiedBadge = ({ size = 'sm', verified = true }: { size?: 'sm' | 'md'; verified?: boolean }) =>
    verified ? (
      <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 font-semibold shrink-0 ${size === 'md' ? 'text-[11px]' : 'text-[9px]'}`}>
        <BadgeCheck className={size === 'md' ? 'w-3.5 h-3.5 text-emerald-600' : 'w-3 h-3 text-emerald-600'} /> KU Verified
      </span>
    ) : (
      <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full bg-neutral-100 border border-neutral-200/80 text-neutral-500 font-medium shrink-0 ${size === 'md' ? 'text-[11px]' : 'text-[9px]'}`}>
        non verified
      </span>
    );

  // ===== ระบบยืนยันตัวตน @ku.th ภายหลัง =====
  const showVerifyToastMsg = (msg: string, type: 'success' | 'error' = 'success') => {
    setVerifyToast({ msg, type });
    setTimeout(() => setVerifyToast(null), 3500);
  };

  const handleVerifyKuEmail = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedEmail = verifyEmail.trim().toLowerCase();
    if (!trimmedEmail.endsWith('@ku.th')) {
      showVerifyToastMsg('⚠️ กรุณาใช้อีเมลที่ลงท้ายด้วย @ku.th เท่านั้น', 'error');
      return;
    }

    // ตรวจสอบว่า ku_email นี้ถูกใช้ยืนยันกับบัญชีอื่นแล้วหรือยัง
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('ku_email', trimmedEmail);

    if (existing && existing.length > 0 && existing.some((p) => p.id !== session.user.id)) {
      showVerifyToastMsg('❌ อีเมล @ku.th นี้ถูกใช้ยืนยันกับบัญชีอื่นไปแล้ว', 'error');
      return;
    }

    setVerifyLoading(true);
    const { error } = await verifyAuthClient.auth.signInWithOtp({
      email: trimmedEmail,
      options: { shouldCreateUser: true }
    });
    setVerifyLoading(false);

    if (error) {
      showVerifyToastMsg('❌ ส่ง OTP ไม่สำเร็จ: ' + error.message, 'error');
    } else {
      showVerifyToastMsg('✉️ ส่งรหัส OTP ไปที่ ' + trimmedEmail + ' เรียบร้อยแล้ว!', 'success');
      setVerifyStep('otp');
    }
  };

  const handleConfirmVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setVerifyLoading(true);
    const trimmedEmail = verifyEmail.trim().toLowerCase();

    const { error } = await verifyAuthClient.auth.verifyOtp({
      email: trimmedEmail,
      token: verifyOtp.trim(),
      type: 'email'
    });

    if (error) {
      setVerifyLoading(false);
      showVerifyToastMsg('❌ รหัส OTP ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง', 'error');
      return;
    }

    // OTP ถูกต้อง — อัปเดตตาราง profiles ของบัญชีปัจจุบัน
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        is_verified: true,
        ku_email: trimmedEmail
      })
      .eq('id', session.user.id);

    setVerifyLoading(false);

    if (updateError) {
      showVerifyToastMsg('❌ อัปเดตสถานะไม่สำเร็จ: ' + updateError.message, 'error');
      return;
    }

    showVerifyToastMsg('🎉 ยืนยันตัวตนนิสิต มก. สำเร็จเรียบร้อย!', 'success');
    setMyProfile((prev: any) => ({
      ...prev,
      is_verified: true,
      ku_email: trimmedEmail
    }));

    setTimeout(() => {
      setShowVerifyModal(false);
      setVerifyStep('email');
      setVerifyEmail('');
      setVerifyOtp('');
    }, 1500);
  };

  const getProfilePhotos = (profile: any) => {
    if (!profile) return [];
    const list: string[] = [];
    
    let rawPhotos = profile.photos;
    if (typeof rawPhotos === 'string') {
      try {
        rawPhotos = JSON.parse(rawPhotos);
      } catch (e) {
        if (rawPhotos.trim() !== '') list.push(rawPhotos.trim());
      }
    }
    
    if (Array.isArray(rawPhotos)) {
      rawPhotos.forEach((p: any) => {
        if (p && typeof p === 'string' && p.trim() !== '') {
          list.push(p.trim());
        }
      });
    }
    
    if (list.length === 0 && profile.avatar_url && typeof profile.avatar_url === 'string' && profile.avatar_url.trim() !== '') {
      list.push(profile.avatar_url.trim());
    }
    
    return list;
  };

  // Local persistence helpers (graceful fallback if SQL migration not run yet)
  const getLastReadMap = (): { [userId: string]: string } => {
    try {
      return JSON.parse(localStorage.getItem(`peanuts_last_read_${session.user.id}`) || '{}');
    } catch {
      return {};
    }
  };
  const markChatAsRead = (partnerId: string) => {
    const map = getLastReadMap();
    map[partnerId] = new Date().toISOString();
    localStorage.setItem(`peanuts_last_read_${session.user.id}`, JSON.stringify(map));
  };
  const getLocalPassedIds = (): string[] => {
    try {
      return JSON.parse(localStorage.getItem(`peanuts_passed_${session.user.id}`) || '[]');
    } catch {
      return [];
    }
  };
  const addLocalPassedId = (targetId: string) => {
    const ids = new Set(getLocalPassedIds());
    ids.add(targetId);
    localStorage.setItem(`peanuts_passed_${session.user.id}`, JSON.stringify(Array.from(ids)));
  };
  const removeLocalPassedId = (targetId: string) => {
    const ids = getLocalPassedIds().filter((id) => id !== targetId);
    localStorage.setItem(`peanuts_passed_${session.user.id}`, JSON.stringify(ids));
  };

  const handleOpenProfileDetail = async (userProfile: any) => {
    if (!userProfile) return;
    setDetailPhotoIndex(0);
    try {
      const { data } = await supabase
        .from('profiles')
        .select(PUBLIC_PROFILE_COLUMNS)
        .eq('id', userProfile.id)
        .single();

      if (data) {
        setSelectedProfile(data);
      } else {
        setSelectedProfile(userProfile);
      }
    } catch (err) {
      setSelectedProfile(userProfile);
    }
  };

  const handleOpenChat = (matchUser: any) => {
    setActiveChat(matchUser);
    markChatAsRead(matchUser.id);
    setUnreadCounts((prev) => {
      const copy = { ...prev };
      delete copy[matchUser.id];
      return copy;
    });
  };

  const fetchBlockedUsers = async () => {
    if (!session?.user?.id) return [];
    const { data } = await supabase
      .from('blocks')
      .select('blocked_user_id')
      .eq('blocker_id', session.user.id);

    const blockedIds = data ? data.map((b) => b.blocked_user_id) : [];
    setBlockedUserIds(blockedIds);
    return blockedIds;
  };

  const handleReportUser = async (targetUser: any) => {
    const reason = prompt(`กรุณาระบุเหตุผลในการรายงาน ${targetUser.display_name}:`);
    if (!reason || !reason.trim()) return;

    const { error } = await supabase.from('reports').insert({
      reporter_id: session.user.id,
      reported_user_id: targetUser.id,
      reason: reason.trim()
    });

    if (error) {
      alert('รายงานไม่สำเร็จ: ' + error.message);
    } else {
      alert('ส่งรายงานผู้ใช้เรียบร้อยแล้ว ทีมงานจะตรวจสอบโดยเร็วที่สุดครับ');
    }
  };

  const handleBlockUser = async (targetUser: any) => {
    if (!confirm(`คุณต้องการบล็อก ${targetUser.display_name} หรือไม่? (จะไม่เห็นโปรไฟล์กันและกันอีกต่อไป)`)) return;

    const { error } = await supabase.from('blocks').insert({
      blocker_id: session.user.id,
      blocked_user_id: targetUser.id
    });

    if (error) {
      alert('บล็อกไม่สำเร็จ: ' + error.message);
    } else {
      alert(`บล็อก ${targetUser.display_name} เรียบร้อยแล้ว`);
      setSelectedProfile(null);
      if (activeChat?.id === targetUser.id) setActiveChat(null);
      const updatedBlocked = [...blockedUserIds, targetUser.id];
      setBlockedUserIds(updatedBlocked);
      fetchDiscoverProfiles(interestedIn, updatedBlocked);
      fetchMatches(updatedBlocked);
    }
  };

  const handleUnblockUser = async (targetUserId: string) => {
    await supabase
      .from('blocks')
      .delete()
      .eq('blocker_id', session.user.id)
      .eq('blocked_user_id', targetUserId);

    const updatedBlocked = blockedUserIds.filter((id) => id !== targetUserId);
    setBlockedUserIds(updatedBlocked);
    fetchDiscoverProfiles(interestedIn, updatedBlocked);
    fetchMatches(updatedBlocked);
  };

  const handleUnmatchUser = async (targetUser: any) => {
    if (!confirm(`ต้องการยกเลิก Match กับ ${targetUser.display_name} หรือไม่?`)) return;

    const { error } = await supabase
      .from('likes')
      .delete()
      .eq('user_id', session.user.id)
      .eq('liked_user_id', targetUser.id);

    if (error) {
      alert('ยกเลิก Match ไม่สำเร็จ: ' + error.message);
      return;
    }

    if (activeChat?.id === targetUser.id) setActiveChat(null);
    setMatches((prev) => prev.filter((m) => m.id !== targetUser.id));
    setUnreadCounts((prev) => {
      const copy = { ...prev };
      delete copy[targetUser.id];
      return copy;
    });
    showInfoToast(`ยกเลิก Match กับ ${targetUser.display_name} แล้ว`);
  };

  const handleDeleteAccount = async () => {
    const confirmed = confirm(
      'ต้องการลบบัญชีและข้อมูลทั้งหมดของคุณถาวรหรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้'
    );
    if (!confirmed) return;

    const userId = session.user.id;
    try {
      // ลบไฟล์รูปโปรไฟล์ของตัวเองออกจาก Storage (best effort)
      const pathsToRemove = photos
        .map((url) => extractStoragePath(url, 'avatars'))
        .filter((p): p is string => Boolean(p));
      if (pathsToRemove.length > 0) {
        await supabase.storage.from('avatars').remove(pathsToRemove);
      }

      await supabase.from('messages').delete().or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);
      await supabase.from('likes').delete().or(`user_id.eq.${userId},liked_user_id.eq.${userId}`);
      await supabase.from('blocks').delete().or(`blocker_id.eq.${userId},blocked_user_id.eq.${userId}`);
      try {
        await supabase.from('passes').delete().or(`user_id.eq.${userId},passed_user_id.eq.${userId}`);
      } catch {}
      await supabase.from('profiles').delete().eq('id', userId);

      localStorage.removeItem(`peanuts_passed_${userId}`);
      localStorage.removeItem(`peanuts_last_read_${userId}`);
      await supabase.auth.signOut();
    } catch (err: any) {
      alert('ลบบัญชีไม่สำเร็จ: ' + (err?.message || 'เกิดข้อผิดพลาด'));
    }
  };

  useEffect(() => {
    if (session?.user) {
      loadMyProfile();
      fetchBlockedUsers().then((blockedIds) => {
        fetchMatches(blockedIds);
      });
    }
  }, [session]);

  useEffect(() => {
    if (!session?.user) return;

    const globalChannel = supabase
      .channel(`global_messages_${session.user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${session.user.id}`
        },
        (payload) => {
          const newMsg = payload.new as any;
          if (blockedUserIds.includes(newMsg.sender_id)) return;

          playNotificationSound();

          let msgPreview = newMsg.content;
          if (newMsg.content.startsWith('[VOICE]:')) msgPreview = '🎙️ ข้อความเสียง';
          if (newMsg.content.startsWith('[IMAGE]:')) msgPreview = '📷 รูปภาพ';

          setMatches((prevMatches) => {
            const updated = prevMatches.map((m) =>
              m.id === newMsg.sender_id
                ? { ...m, lastMessage: msgPreview, lastMessageAt: newMsg.created_at }
                : m
            );
            return updated.sort((a, b) =>
              (b.lastMessageAt || '').localeCompare(a.lastMessageAt || '')
            );
          });

          if (!activeChat || activeChat.id !== newMsg.sender_id) {
            setUnreadCounts((prev) => ({
              ...prev,
              [newMsg.sender_id]: (prev[newMsg.sender_id] || 0) + 1
            }));

            setMatches((prevMatches) => {
              const sender = prevMatches.find((m) => m.id === newMsg.sender_id);
              if (sender) {
                setToastNotification({
                  senderName: sender.display_name,
                  text: msgPreview,
                  senderObj: sender
                });
                setTimeout(() => setToastNotification(null), 4500);
              }
              return prevMatches;
            });
          } else {
            markChatAsRead(newMsg.sender_id);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(globalChannel);
    };
  }, [session, activeChat, blockedUserIds]);

  // Realtime Chat Listener: รองรับทั้งการส่งข้อความใหม่ (INSERT) และยกเลิกข้อความ (DELETE)
  useEffect(() => {
    if (!activeChat || !session?.user) return;

    fetchMessages(activeChat.id);

    const channel = supabase
      .channel(`match_chat_${activeChat.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const newMsg = payload.new as any;
          if (
            (newMsg.sender_id === session.user.id && newMsg.receiver_id === activeChat.id) ||
            (newMsg.sender_id === activeChat.id && newMsg.receiver_id === session.user.id)
          ) {
            setMessages((prev) => {
              if (prev.some((m) => m.id.toString() === newMsg.id.toString())) return prev;
              return [...prev, newMsg];
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'messages' },
        (payload) => {
          const deletedId = payload.old?.id;
          if (deletedId) {
            setMessages((prev) => prev.filter((m) => m.id.toString() !== deletedId.toString()));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeChat, session]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadMyProfile = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    const userEmail = session.user.email?.trim().toLowerCase() || '';
    const isKuAccount = userEmail.endsWith('@ku.th');

    if (data) {
      // ตรวจสอบความถูกต้องของสถานะ is_verified:
      // - ถ้าสมัครด้วย @ku.th -> is_verified = true
      // - ถ้าสมัครด้วยอีเมลทั่วไป -> ต้องมี ku_email ที่ลงท้ายด้วย @ku.th และ is_verified เป็น true
      const hasVerifiedKu = Boolean(
        data.ku_email &&
        data.ku_email.trim().toLowerCase().endsWith('@ku.th') &&
        data.is_verified === true
      );
      const isVerified = isKuAccount || hasVerifiedKu;
      const finalKuEmail = isKuAccount ? (data.ku_email || userEmail) : (hasVerifiedKu ? data.ku_email : null);

      const hasPhotos =
        (Array.isArray(data.photos) && data.photos.some((p: string) => p && p.trim() !== '')) ||
        Boolean(data.avatar_url && data.avatar_url.trim() !== '');
      const isCompleted =
        data.is_profile_completed !== undefined && data.is_profile_completed !== null
          ? Boolean(data.is_profile_completed)
          : hasPhotos;

      const profileObj = {
        ...data,
        is_verified: isVerified,
        ku_email: finalKuEmail,
        is_profile_completed: isCompleted
      };

      // ซิงก์สถานะกลับไปยัง Database ทันทีหากค่าใน DB ไม่ตรงกับความจริง
      if (data.is_verified !== isVerified || (isKuAccount && data.ku_email !== finalKuEmail)) {
        await supabase
          .from('profiles')
          .update({ is_verified: isVerified, ku_email: finalKuEmail })
          .eq('id', session.user.id);
      }

      setMyProfile(profileObj);
      setDisplayName(data.display_name || '');
      setAge(data.age || '20');
      setFaculty(data.faculty || 'ไม่ระบุ');
      setYear(data.year || 'ชั้นปีที่ 1');
      setGender(data.gender || 'หญิง');
      setInterestedIn(data.interested_in || 'all');
      setBio(data.bio || '');

      let loadedPhotos = ['', '', ''];
      if (Array.isArray(data.photos) && data.photos.length > 0) {
        loadedPhotos = [data.photos[0] || '', data.photos[1] || '', data.photos[2] || ''];
      } else if (data.avatar_url) {
        loadedPhotos[0] = data.avatar_url;
      }
      setPhotos(loadedPhotos);

      // ถ้ายังไม่เคยบันทึกโปรไฟล์ ให้สลับมาที่แท็บโปรไฟล์ก่อน
      if (!isCompleted) {
        setTab('profile');
      }

      fetchDiscoverProfiles(data.interested_in || 'all');
    } else {
      const defaultProfile = {
        id: session.user.id,
        display_name: 'นิสิตใหม่',
        age: '20',
        faculty: 'ไม่ระบุ',
        year: 'ชั้นปีที่ 1',
        gender: 'หญิง',
        interested_in: 'all',
        bio: '',
        photos: [],
        is_verified: isKuAccount,
        ku_email: isKuAccount ? userEmail : null,
        is_profile_completed: false
      };
      const { error: insertErr } = await supabase.from('profiles').insert(defaultProfile);
      if (insertErr && insertErr.message?.includes('is_profile_completed')) {
        const { is_profile_completed, ...fallbackProfile } = defaultProfile;
        await supabase.from('profiles').insert(fallbackProfile);
      }
      setMyProfile(defaultProfile);
      setTab('profile');
      fetchDiscoverProfiles('all');
    }
  };

  const fetchDiscoverProfiles = async (targetGender: string, overrideBlocked?: string[], onlyVerified?: boolean) => {
    setIsRefreshingDiscover(true);
    const currentBlocked = overrideBlocked || blockedUserIds;
    const useVerifiedFilter = onlyVerified !== undefined ? onlyVerified : verifiedFilter;

    // ดึงคนที่เราเคยไลก์ + คนที่มาไลก์เรา + คนที่เคยกดข้าม
    const [{ data: myLikes }, { data: likesMe }] = await Promise.all([
      supabase.from('likes').select('liked_user_id').eq('user_id', session.user.id),
      supabase.from('likes').select('user_id').eq('liked_user_id', session.user.id)
    ]);

    let passedFromDb: string[] = [];
    try {
      const { data: passRows, error: passErr } = await supabase
        .from('passes')
        .select('passed_user_id')
        .eq('user_id', session.user.id);
      if (!passErr && passRows) {
        passedFromDb = passRows.map((p) => p.passed_user_id);
      }
    } catch {}

    const excludeSet = new Set<string>([
      session.user.id,
      ...(myLikes ? myLikes.map((l) => l.liked_user_id) : []),
      ...currentBlocked,
      ...passedFromDb,
      ...getLocalPassedIds()
    ]);

    const likedMeSet = new Set<string>(likesMe ? likesMe.map((l) => l.user_id) : []);

    let query = supabase
      .from('profiles')
      .select(PUBLIC_PROFILE_COLUMNS_WITH_STATUS)
      .eq('is_profile_completed', true)
      .limit(100);

    if (targetGender && targetGender !== 'all') {
      query = query.eq('gender', targetGender);
    }

    if (useVerifiedFilter) {
      query = query.eq('is_verified', true);
    }

    const { data, error } = await query;

    let resultData: any[] | null = data;
    if (error) {
      // Fallback กรณีที่ยังไม่ได้เพิ่มคอลัมน์ is_profile_completed ใน Database
      let fallbackQuery = supabase
        .from('profiles')
        .select(PUBLIC_PROFILE_COLUMNS)
        .limit(100);

      if (targetGender && targetGender !== 'all') {
        fallbackQuery = fallbackQuery.eq('gender', targetGender);
      }

      if (useVerifiedFilter) {
        fallbackQuery = fallbackQuery.eq('is_verified', true);
      }

      const { data: fallbackData, error: fallbackError } = await fallbackQuery;
      if (fallbackError) {
        console.error('fetchDiscoverProfiles fallback error:', fallbackError);
      }
      resultData = fallbackData;
    }

    if (resultData) {
      // กรอง excluded IDs ฝั่ง client เพื่อหลีกเลี่ยง URL length limit จาก .not('id', 'in', ...)
      const validProfiles = resultData.filter((p) => {
        if (excludeSet.has(p.id)) return false;
        if (p.is_profile_completed !== undefined && p.is_profile_completed !== null) {
          if (!p.is_profile_completed) return false;
        }
        return getProfilePhotos(p).length > 0;
      });

      const shuffleArr = (arr: any[]) => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };

      // ดันคนที่เคยกดไลก์เรามาไว้บนสุดของคิวเพื่อเพิ่มโอกาสแมทช์จริง
      const admirers = shuffleArr(validProfiles.filter((p) => likedMeSet.has(p.id)));
      const others = shuffleArr(validProfiles.filter((p) => !likedMeSet.has(p.id)));

      setProfiles([...admirers, ...others]);
      setCurrentIndex(0);
      setCardPhotoIndex(0);
      setHistoryStack([]);
    }
    setIsRefreshingDiscover(false);
  };

  const fetchMatches = async (overrideBlocked?: string[]) => {
    setIsRefreshingMatches(true);
    const currentBlocked = overrideBlocked || blockedUserIds;

    const { data: myLikes } = await supabase
      .from('likes')
      .select('liked_user_id')
      .eq('user_id', session.user.id);

    if (!myLikes || myLikes.length === 0) {
      setMatches([]);
      setIsRefreshingMatches(false);
      return;
    }

    const likedIds = myLikes.map((l) => l.liked_user_id);

    const { data: mutualLikes } = await supabase
      .from('likes')
      .select('user_id')
      .eq('liked_user_id', session.user.id)
      .in('user_id', likedIds);

    if (mutualLikes && mutualLikes.length > 0) {
      const matchIds = mutualLikes
        .map((m) => m.user_id)
        .filter((id) => !currentBlocked.includes(id));

      if (matchIds.length === 0) {
        setMatches([]);
        setIsRefreshingMatches(false);
        return;
      }

      const { data: matchedProfiles, error: matchProfileErr } = await supabase
        .from('profiles')
        .select(PUBLIC_PROFILE_COLUMNS)
        .in('id', matchIds);

      if (matchProfileErr) {
        console.error('fetchMatches profiles error:', matchProfileErr);
      }

      if (matchedProfiles) {
        const lastReadMap = getLastReadMap();
        const nextUnread: { [userId: string]: number } = {};

        const matchesWithLastMsg = await Promise.all(
          matchedProfiles.map(async (profile) => {
            const { data: lastMsg } = await supabase
              .from('messages')
              .select('content, created_at, sender_id')
              .or(`and(sender_id.eq.${session.user.id},receiver_id.eq.${profile.id}),and(sender_id.eq.${profile.id},receiver_id.eq.${session.user.id})`)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();

            // คำนวณ unread จากเวลาที่อ่านล่าสุดในเครื่อง
            const lastReadAt = lastReadMap[profile.id];
            let unreadQuery = supabase
              .from('messages')
              .select('id', { count: 'exact', head: true })
              .eq('sender_id', profile.id)
              .eq('receiver_id', session.user.id);
            if (lastReadAt) {
              unreadQuery = unreadQuery.gt('created_at', lastReadAt);
            }
            const { count } = await unreadQuery;
            if (count && count > 0) {
              nextUnread[profile.id] = count;
            }

            let msgPreview = 'เริ่มส่งข้อความทักทายกันเลย!';
            if (lastMsg) {
              if (lastMsg.content.startsWith('[VOICE]:')) msgPreview = '🎙️ ข้อความเสียง';
              else if (lastMsg.content.startsWith('[IMAGE]:')) msgPreview = '📷 รูปภาพ';
              else msgPreview = lastMsg.content;
            }

            return {
              ...profile,
              lastMessage: msgPreview,
              lastMessageAt: lastMsg?.created_at || ''
            };
          })
        );

        // เรียงลำดับคู่ Match ตามเวลาข้อความล่าสุด
        matchesWithLastMsg.sort((a, b) =>
          (b.lastMessageAt || '').localeCompare(a.lastMessageAt || '')
        );

        setUnreadCounts(nextUnread);
        setMatches(matchesWithLastMsg);
      }
    } else {
      setMatches([]);
    }
    setIsRefreshingMatches(false);
  };

  const triggerSwipe = (dir: 'like' | 'pass' | 'superlike', action: () => void) => {
    if (isAnimating || currentIndex >= profiles.length) return;
    setIsAnimating(true);
    setSwipeDirection(dir);

    if (cardRef.current) {
      const el = cardRef.current;
      el.style.transition = 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease-out';
      if (dir === 'like') {
        el.style.transform = 'translate3d(130%, 24px, 0) rotate(16deg)';
        el.style.opacity = '0';
      } else if (dir === 'pass') {
        el.style.transform = 'translate3d(-130%, 24px, 0) rotate(-16deg)';
        el.style.opacity = '0';
      } else {
        el.style.transform = 'translate3d(0, -110%, 0) scale(0.95)';
        el.style.opacity = '0';
      }
    }
    if (likeBadgeRef.current) {
      likeBadgeRef.current.style.transition = 'opacity 140ms ease-out';
      likeBadgeRef.current.style.opacity = dir === 'like' ? '1' : '0';
    }
    if (nopeBadgeRef.current) {
      nopeBadgeRef.current.style.transition = 'opacity 140ms ease-out';
      nopeBadgeRef.current.style.opacity = dir === 'pass' ? '1' : '0';
    }

    setTimeout(() => {
      action();
      resetCardStylesImmediate();
      setSwipeDirection(null);
      setIsAnimating(false);
    }, 260);
  };

  const handleLike = async (isSuperLike = false) => {
    if (currentIndex >= profiles.length) return;
    const targetUser = profiles[currentIndex];

    const { error: likeErr } = await supabase.from('likes').insert({
      user_id: session.user.id,
      liked_user_id: targetUser.id,
      is_super_like: isSuperLike
    });
    if (likeErr && likeErr.message?.includes('is_super_like')) {
      await supabase.from('likes').insert({
        user_id: session.user.id,
        liked_user_id: targetUser.id
      });
    }

    const { data: isMutual } = await supabase
      .from('likes')
      .select('user_id')
      .eq('user_id', targetUser.id)
      .eq('liked_user_id', session.user.id)
      .maybeSingle();

    if (isMutual) {
      setMatchedUser(targetUser);
      sendPushToDevice(targetUser.id, "It's a Match!", `${displayName || 'มีคน'} ได้ถูกใจคุณกลับแล้ว เข้าไปทักทายเลย`);
    } else if (isSuperLike) {
      showInfoToast(`ส่ง Super Like ให้ ${targetUser.display_name} แล้ว`);
      sendPushToDevice(targetUser.id, 'มีคนส่ง Super Like ให้คุณ', `${displayName || 'ใครบางคน'} สนใจโปรไฟล์ของคุณเป็นพิเศษ`);
    }

    setHistoryStack((prev) => [...prev, currentIndex]);
    setCurrentIndex((prev) => prev + 1);
    setCardPhotoIndex(0);
    resetCardStylesImmediate();
    if (isMutual) fetchMatches();
  };

  const onLikeClick = (isSuperLike = false) => {
    triggerSwipe(isSuperLike ? 'superlike' : 'like', () => handleLike(isSuperLike));
  };

  const onPassClick = () => {
    triggerSwipe('pass', async () => {
      const targetUser = profiles[currentIndex];
      if (targetUser) {
        addLocalPassedId(targetUser.id);
        try {
          await supabase.from('passes').insert({
            user_id: session.user.id,
            passed_user_id: targetUser.id
          });
        } catch {}
      }
      setHistoryStack((prev) => [...prev, currentIndex]);
      setCurrentIndex((prev) => prev + 1);
      setCardPhotoIndex(0);
      resetCardStylesImmediate();
    });
  };

  const onRewindClick = async () => {
    if (historyStack.length === 0 || isAnimating) return;
    const lastIndex = historyStack[historyStack.length - 1];
    const rewoundUser = profiles[lastIndex];
    if (rewoundUser) {
      removeLocalPassedId(rewoundUser.id);
      try {
        await supabase
          .from('passes')
          .delete()
          .eq('user_id', session.user.id)
          .eq('passed_user_id', rewoundUser.id);
      } catch {}
    }
    setHistoryStack((prev) => prev.slice(0, -1));
    setCurrentIndex(lastIndex);
    setCardPhotoIndex(0);
    resetCardStylesImmediate();
    setSwipeDirection('rewind');
    setTimeout(() => setSwipeDirection(null), 250);
  };

  const handleResetPasses = async () => {
    localStorage.removeItem(`peanuts_passed_${session.user.id}`);
    try {
      await supabase
        .from('passes')
        .delete()
        .eq('user_id', session.user.id);
    } catch {}
    showInfoToast('รีเซ็ตคนที่เคยปัดข้ามแล้ว');
    await fetchDiscoverProfiles(interestedIn);
  };

  // GPU-accelerated zero-rerender Touch Swipe Gesture handlers
  const resetCardStylesImmediate = () => {
    if (cardRef.current) {
      // Clear inline styles completely so CSS classes never get overridden
      cardRef.current.style.transition = '';
      cardRef.current.style.transform = '';
      cardRef.current.style.opacity = '';
    }
    if (likeBadgeRef.current) {
      likeBadgeRef.current.style.transition = '';
      likeBadgeRef.current.style.opacity = '0';
    }
    if (nopeBadgeRef.current) {
      nopeBadgeRef.current.style.transition = '';
      nopeBadgeRef.current.style.opacity = '0';
    }
    dragOffsetXRef.current = 0;
  };

  const handleCardTouchStart = (e: React.TouchEvent) => {
    if (isAnimating || e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
    dragStartTimeRef.current = performance.now();
    dragOffsetXRef.current = 0;
    swipeLockedAxisRef.current = null;
    isDraggingRef.current = true;
    didDragRef.current = false;
    if (cardRef.current) cardRef.current.style.transition = 'none';
    if (likeBadgeRef.current) likeBadgeRef.current.style.transition = 'none';
    if (nopeBadgeRef.current) nopeBadgeRef.current.style.transition = 'none';
  };

  const handleCardTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingRef.current || touchStartXRef.current === null || touchStartYRef.current === null) return;
    const dx = e.touches[0].clientX - touchStartXRef.current;
    const dy = e.touches[0].clientY - touchStartYRef.current;

    if (!swipeLockedAxisRef.current) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      swipeLockedAxisRef.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }

    if (swipeLockedAxisRef.current !== 'x') return;

    didDragRef.current = true;
    dragOffsetXRef.current = dx;

    if (cardRef.current) {
      const rotate = Math.max(-16, Math.min(16, dx * 0.055));
      const followY = Math.max(-28, Math.min(36, dy * 0.14));
      cardRef.current.style.transform = `translate3d(${dx}px, ${followY}px, 0px) rotate(${rotate}deg)`;
    }

    const progress = Math.min(1, Math.max(0, (Math.abs(dx) - 14) / 68));
    if (likeBadgeRef.current) {
      likeBadgeRef.current.style.opacity = dx > 0 ? String(progress) : '0';
    }
    if (nopeBadgeRef.current) {
      nopeBadgeRef.current.style.opacity = dx < 0 ? String(progress) : '0';
    }
  };

  const handleCardTouchEnd = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    const dx = dragOffsetXRef.current;
    const dt = Math.max(1, performance.now() - dragStartTimeRef.current);
    const velocity = dx / dt; // px/ms

    const shouldLike = swipeLockedAxisRef.current === 'x' && (dx > 85 || (dx > 36 && velocity > 0.4));
    const shouldPass = swipeLockedAxisRef.current === 'x' && (dx < -85 || (dx < -36 && velocity < -0.4));
    swipeLockedAxisRef.current = null;

    if (shouldLike || shouldPass) {
      const dir = shouldLike ? 'like' : 'pass';
      setIsAnimating(true);

      if (cardRef.current) {
        const endX = shouldLike ? '130%' : '-130%';
        const endRot = shouldLike ? '16deg' : '-16deg';
        cardRef.current.style.transition = 'transform 250ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out';
        cardRef.current.style.transform = `translate3d(${endX}, 28px, 0px) rotate(${endRot})`;
        cardRef.current.style.opacity = '0';
      }
      if (likeBadgeRef.current) {
        likeBadgeRef.current.style.transition = 'opacity 140ms ease-out';
        likeBadgeRef.current.style.opacity = shouldLike ? '1' : '0';
      }
      if (nopeBadgeRef.current) {
        nopeBadgeRef.current.style.transition = 'opacity 140ms ease-out';
        nopeBadgeRef.current.style.opacity = shouldPass ? '1' : '0';
      }

      setTimeout(async () => {
        if (dir === 'like') {
          await handleLike(false);
        } else {
          const targetUser = profiles[currentIndex];
          if (targetUser) {
            addLocalPassedId(targetUser.id);
            try {
              await supabase.from('passes').insert({
                user_id: session.user.id,
                passed_user_id: targetUser.id
              });
            } catch {}
          }
          setHistoryStack((prev) => [...prev, currentIndex]);
          setCurrentIndex((prev) => prev + 1);
          setCardPhotoIndex(0);
        }
        resetCardStylesImmediate();
        setIsAnimating(false);
      }, 240);
    } else {
      // Smooth physical spring back to center
      if (cardRef.current) {
        cardRef.current.style.transition = 'transform 280ms cubic-bezier(0.34, 1.4, 0.64, 1)';
        cardRef.current.style.transform = 'translate3d(0px, 0px, 0px) rotate(0deg)';
      }
      if (likeBadgeRef.current) {
        likeBadgeRef.current.style.transition = 'opacity 180ms ease-out';
        likeBadgeRef.current.style.opacity = '0';
      }
      if (nopeBadgeRef.current) {
        nopeBadgeRef.current.style.transition = 'opacity 180ms ease-out';
        nopeBadgeRef.current.style.opacity = '0';
      }
      dragOffsetXRef.current = 0;
      setTimeout(() => {
        if (!isDraggingRef.current && !isAnimating) {
          resetCardStylesImmediate();
        }
      }, 290);
    }

    if (didDragRef.current) {
      setTimeout(() => {
        didDragRef.current = false;
      }, 60);
    }
  };

  const fetchMessages = async (targetId: string) => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .or(`and(sender_id.eq.${session.user.id},receiver_id.eq.${targetId}),and(sender_id.eq.${targetId},receiver_id.eq.${session.user.id})`)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages(data);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeChat) return;

    const textToSend = chatInput.trim();
    setChatInput('');

    const tempMsg = {
      id: `temp_${Date.now()}`,
      sender_id: session.user.id,
      receiver_id: activeChat.id,
      content: textToSend,
      created_at: new Date().toISOString()
    };
    setMessages((prev) => [...prev, tempMsg]);

    const { data, error } = await supabase.from('messages').insert({
      sender_id: session.user.id,
      receiver_id: activeChat.id,
      content: textToSend
    }).select().single();

    if (!error && data) {
      setMessages((prev) => prev.map((m) => (m.id === tempMsg.id ? data : m)));
      markChatAsRead(activeChat.id);
      setMatches((prev) =>
        prev
          .map((m) =>
            m.id === activeChat.id
              ? { ...m, lastMessage: textToSend, lastMessageAt: data.created_at }
              : m
          )
          .sort((a, b) => (b.lastMessageAt || '').localeCompare(a.lastMessageAt || ''))
      );
      sendPushToDevice(activeChat.id, displayName || 'ข้อความใหม่', textToSend);
    }
  };

  // ฟังก์ชันยกเลิกการส่งข้อความ (Unsend Message - ลบ Realtime ทั้งสองฝั่ง)
  const handleUnsendMessage = async (messageId: string) => {
    if (!confirm('คุณต้องการยกเลิกการส่งข้อความนี้ใช่หรือไม่? (อีกฝ่ายจะไม่เห็นข้อความนี้อีกต่อไป)')) return;

    setMessages((prev) => prev.filter((m) => m.id.toString() !== messageId.toString()));

    const { error } = await supabase
      .from('messages')
      .delete()
      .match({ id: messageId, sender_id: session.user.id });

    if (error) {
      alert('ไม่สามารถยกเลิกข้อความได้: ' + error.message);
      if (activeChat) fetchMessages(activeChat.id);
    }
  };

  const getAudioConfig = () => {
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isIOS || MediaRecorder.isTypeSupported('audio/mp4')) {
      return { mimeType: 'audio/mp4', ext: 'm4a', contentType: 'audio/mp4' };
    }
    if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
      return { mimeType: 'audio/webm;codecs=opus', ext: 'webm', contentType: 'audio/webm' };
    }
    return { mimeType: 'audio/webm', ext: 'webm', contentType: 'audio/webm' };
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const { mimeType } = getAudioConfig();
      const options = mimeType ? { mimeType } : undefined;
      
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const { mimeType: configMime, ext, contentType } = getAudioConfig();
        const recordedType = mediaRecorder.mimeType || configMime;
        const audioBlob = new Blob(audioChunksRef.current, { type: recordedType });
        stream.getTracks().forEach((track) => track.stop());
        await uploadAndSendAudio(audioBlob, ext, contentType);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      alert('ไม่สามารถเข้าถึงไมโครโฟนได้');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const uploadAndSendAudio = async (blob: Blob, ext: string, contentType: string) => {
    if (!activeChat) return;
    setUploadingAudio(true);
    const fileName = `${session.user.id}_${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('audio-messages')
      .upload(fileName, blob, { 
        contentType, 
        upsert: true,
        cacheControl: '3600000'
      });

    if (uploadError) {
      alert('ส่งข้อความเสียงไม่สำเร็จ: ' + uploadError.message);
      setUploadingAudio(false);
      return;
    }

    const { data } = supabase.storage.from('audio-messages').getPublicUrl(fileName);

    await supabase.from('messages').insert({
      sender_id: session.user.id,
      receiver_id: activeChat.id,
      content: `[VOICE]:${data.publicUrl}`
    });

    setUploadingAudio(false);
    sendPushToDevice(activeChat.id, displayName || 'ข้อความใหม่', '🎙️ ส่งข้อความเสียงถึงคุณ');
  };

  // บีบอัดรูปภาพ ย่อ Resolution สูงสุด 800px เพื่อประหยัด Cached Egress
  const convertToJpeg = (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob((blob) => {
            resolve(blob || file);
          }, 'image/jpeg', 0.75);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, slotIndex: number) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const originalFile = e.target.files[0];
    setUploadingSlot(slotIndex);

    const imageBlob = await convertToJpeg(originalFile);
    const fileName = `${session.user.id}_slot${slotIndex}_${Date.now()}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(fileName, imageBlob, { 
        contentType: 'image/jpeg', 
        upsert: true,
        cacheControl: '3600000'
      });

    if (uploadError) {
      alert('อัปโหลดรูปไม่สำเร็จ: ' + uploadError.message);
      setUploadingSlot(null);
      return;
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
    const newPhotos = [...photos];
    newPhotos[slotIndex] = data.publicUrl;
    setPhotos(newPhotos);
    setUploadingSlot(null);
  };

  const handleChatImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !activeChat) return;
    const originalFile = e.target.files[0];
    setUploadingChatImage(true);

    try {
      const imageBlob = await convertToJpeg(originalFile);
      const fileName = `chat_${session.user.id}_${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, imageBlob, { 
          contentType: 'image/jpeg', 
          upsert: true,
          cacheControl: '3600000'
        });

      if (uploadError) {
        alert('ส่งรูปภาพไม่สำเร็จ: ' + uploadError.message);
        setUploadingChatImage(false);
        return;
      }

      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);

      await supabase.from('messages').insert({
        sender_id: session.user.id,
        receiver_id: activeChat.id,
        content: `[IMAGE]:${data.publicUrl}`
      });

      sendPushToDevice(activeChat.id, displayName || 'ข้อความใหม่', '📷 ส่งรูปภาพถึงคุณ');
    } catch (err) {
      console.error('Chat image upload error:', err);
    } finally {
      setUploadingChatImage(false);
    }
  };

  const extractStoragePath = (publicUrl: string, bucket: string): string | null => {
    if (!publicUrl) return null;
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(publicUrl.slice(idx + marker.length).split('?')[0]);
  };

  const handleRemovePhoto = async (slotIndex: number) => {
    const oldUrl = photos[slotIndex];
    const newPhotos = [...photos];
    newPhotos[slotIndex] = '';
    setPhotos(newPhotos);

    const path = extractStoragePath(oldUrl, 'avatars');
    if (path) {
      try {
        await supabase.storage.from('avatars').remove([path]);
      } catch (err) {
        console.error('Remove old storage file error:', err);
      }
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    const validPhotos = photos.filter((p) => p.trim() !== '');

    if (validPhotos.length === 0) {
      alert('กรุณาอัปโหลดรูปโปรไฟล์อย่างน้อย 1 รูป ก่อนบันทึกครับ!');
      return;
    }

    setSaving(true);

    const updatedData = {
      display_name: displayName,
      age,
      faculty,
      year,
      gender,
      interested_in: interestedIn,
      bio,
      photos: validPhotos,
      avatar_url: validPhotos[0] || '',
      is_profile_completed: true
    };

    let { error } = await supabase
      .from('profiles')
      .update(updatedData)
      .eq('id', session.user.id);

    if (error && error.message?.includes('is_profile_completed')) {
      const { is_profile_completed, ...fallbackData } = updatedData;
      const res = await supabase
        .from('profiles')
        .update(fallbackData)
        .eq('id', session.user.id);
      error = res.error;
    }

    setSaving(false);

    if (error) {
      alert('บันทึกไม่สำเร็จ: ' + error.message);
    } else {
      alert('บันทึกการเปลี่ยนแปลงเรียบร้อย! โปรไฟล์ของคุณพร้อมสำหรับการค้นหาแล้ว 🎉');
      setMyProfile({ ...myProfile, ...updatedData, is_profile_completed: true });
      fetchDiscoverProfiles(interestedIn);
    }
  };

  const totalUnreadCount = Object.values(unreadCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="flex justify-center items-center min-h-screen bg-[#F7F9F8] font-sans p-0 sm:p-6 text-neutral-900 selection:bg-emerald-100 selection:text-emerald-900">
      <div className="w-full max-w-md h-[100vh] sm:h-[860px] bg-[#F7F9F8] sm:rounded-[32px] flex flex-col justify-between overflow-hidden sm:border border-neutral-200/80 relative">
        
        {/* INFO TOAST */}
        {infoToast && (
          <div className="absolute top-3 inset-x-4 z-50 bg-neutral-900 text-white text-xs font-medium px-4 py-2.5 rounded-2xl text-center animate-fade-up pointer-events-none">
            {infoToast}
          </div>
        )}

        {/* TOAST NOTIFICATION FLOATING BANNER */}
        {toastNotification && (
          <div 
            onClick={() => {
              handleOpenChat(toastNotification.senderObj);
              setTab('matches');
              setToastNotification(null);
            }}
            className="absolute top-3 inset-x-3 z-50 bg-white border border-neutral-200/80 p-3.5 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-neutral-50 active:scale-[0.98] transition-all duration-150 ease-out animate-fade-up"
          >
            <div className="w-10 h-10 rounded-full bg-neutral-100 border border-emerald-200 overflow-hidden shrink-0">
              <img src={getProfilePhotos(toastNotification.senderObj)[0] || toastNotification.senderObj.avatar_url} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-center gap-2">
                <span className="text-xs font-semibold text-neutral-900 truncate">{toastNotification.senderName}</span>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-semibold px-2 py-0.5 rounded-full shrink-0">ข้อความใหม่</span>
              </div>
              <p className="text-[11px] text-neutral-500 truncate font-sans mt-0.5">{toastNotification.text}</p>
            </div>
          </div>
        )}

        {/* --- FILTER & GUIDE MODAL --- */}
        {showFilterModal && (
          <div className="absolute inset-0 bg-neutral-900/35 z-50 flex flex-col justify-end backdrop-blur-[2px] animate-fade-in">
            <div className="bg-white border-t border-neutral-200/80 rounded-t-3xl p-6 space-y-6 max-h-[85vh] overflow-y-auto animate-sheet-up">
              <div className="flex justify-between items-center border-b border-neutral-200/80 pb-3.5">
                <h3 className="text-sm font-semibold tracking-tight text-neutral-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-600" /> ตั้งค่า & คู่มือการใช้งาน
                </h3>
                <button onClick={() => setShowFilterModal(false)} className="p-1.5 -mr-1.5 rounded-xl text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors duration-200">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label className="text-xs text-neutral-900 font-semibold block mb-2.5">
                  อยากปัดเจอเพศไหน
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'all', label: 'ทั้งหมด' },
                    { id: 'ชาย', label: 'ผู้ชาย' },
                    { id: 'หญิง', label: 'ผู้หญิง' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        setInterestedIn(opt.id);
                        fetchDiscoverProfiles(opt.id, undefined, verifiedFilter);
                        setShowFilterModal(false);
                      }}
                      className={`py-2.5 rounded-xl text-xs font-medium border active:scale-[0.97] transition-all duration-150 ${
                        interestedIn === opt.id
                          ? 'bg-emerald-50 border-emerald-500/50 text-emerald-700 font-semibold'
                          : 'bg-white border-neutral-200/80 text-neutral-600 hover:bg-neutral-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* KU Verified Filter */}
              <div className="pt-4 border-t border-neutral-200/80">
                <label className="text-xs text-neutral-900 font-semibold block mb-2.5">
                  การยืนยันตัวตนนิสิต มก.
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setVerifiedFilter(false);
                      fetchDiscoverProfiles(interestedIn, undefined, false);
                      setShowFilterModal(false);
                    }}
                    className={`py-2.5 rounded-xl text-xs font-medium border active:scale-[0.97] transition-all duration-150 ${
                      !verifiedFilter
                        ? 'bg-emerald-50 border-emerald-500/50 text-emerald-700 font-semibold'
                        : 'bg-white border-neutral-200/80 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    แสดงทั้งหมด
                  </button>
                  <button
                    onClick={() => {
                      setVerifiedFilter(true);
                      fetchDiscoverProfiles(interestedIn, undefined, true);
                      setShowFilterModal(false);
                    }}
                    className={`py-2.5 px-2 rounded-xl text-xs font-medium border active:scale-[0.97] transition-all duration-150 flex items-center justify-center gap-1 ${
                      verifiedFilter
                        ? 'bg-emerald-50 border-emerald-500/50 text-emerald-700 font-semibold'
                        : 'bg-white border-neutral-200/80 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" /> เฉพาะ @ku.th
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-200/80 space-y-3">
                <label className="text-xs text-neutral-900 font-semibold block">
                  วิธีเพิ่มแอปไปยังหน้าจอโฮม (เพื่อรับการแจ้งเตือน)
                </label>

                <div className="space-y-3 text-[12px] font-sans text-neutral-600">
                  <div className="space-y-1">
                    <span className="font-semibold text-neutral-800 block">
                      สำหรับ iPhone / iPad (Safari):
                    </span>
                    <ol className="list-decimal list-inside text-neutral-500 space-y-0.5 pl-1 leading-relaxed">
                      <li>กดปุ่มแชร์บริเวณด้านล่างของจอ Safari</li>
                      <li>เลื่อนลงมาเลือก <span className="text-neutral-800 font-medium">"เพิ่มไปยังหน้าจอโฮม"</span> (Add to Home Screen)</li>
                      <li>กด <span className="text-emerald-700 font-medium">"เพิ่ม"</span> ที่มุมขวาบน</li>
                    </ol>
                  </div>

                  <div className="pt-3 border-t border-neutral-200/60 space-y-1">
                    <span className="font-semibold text-neutral-800 block">
                      สำหรับ Android (Chrome):
                    </span>
                    <ol className="list-decimal list-inside text-neutral-500 space-y-0.5 pl-1 leading-relaxed">
                      <li>กดปุ่มเมนู 3 จุดที่มุมขวาบนของ Chrome</li>
                      <li>เลือก <span className="text-neutral-800 font-medium">"เพิ่มไปยังหน้าจอโฮม"</span> หรือ <span className="text-neutral-800 font-medium">"ติดตั้งแอป"</span></li>
                      <li>กด <span className="text-emerald-700 font-medium">"เพิ่ม"</span> เพื่อยืนยัน</li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- VERIFY KU IDENTITY MODAL --- */}
        {showVerifyModal && (
          <div className="absolute inset-0 bg-neutral-900/35 z-50 flex flex-col justify-end backdrop-blur-[2px] animate-fade-in">
            <div className="bg-white border-t border-neutral-200/80 rounded-t-3xl p-6 space-y-4 max-h-[85vh] overflow-y-auto animate-sheet-up">
              <div className="flex justify-between items-center border-b border-neutral-200/80 pb-3.5">
                <h3 className="text-sm font-semibold tracking-tight text-neutral-900 flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-emerald-600" /> ยืนยันตัวตนนิสิต มก. (@ku.th)
                </h3>
                <button
                  onClick={() => {
                    setShowVerifyModal(false);
                    setVerifyStep('email');
                    setVerifyToast(null);
                  }}
                  className="p-1.5 -mr-1.5 rounded-xl text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors duration-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {verifyToast && (
                <div className={`p-3 rounded-xl text-xs text-center font-medium border animate-fade-in ${
                  verifyToast.type === 'error'
                    ? 'bg-rose-50 border-rose-200/80 text-rose-700'
                    : 'bg-emerald-50 border-emerald-200/80 text-emerald-700'
                }`}>
                  {verifyToast.msg}
                </div>
              )}

              {verifyStep === 'email' ? (
                <form onSubmit={handleVerifyKuEmail} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label className="text-xs text-neutral-600 font-medium block">
                      กรอกอีเมลนิสิต มก. ของคุณ (@ku.th)
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400" />
                      <input
                        type="email"
                        required
                        placeholder="first.last@ku.th"
                        value={verifyEmail}
                        onChange={(e) => setVerifyEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={verifyLoading}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl active:scale-[0.97] transition-all duration-150 ease-out flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span>{verifyLoading ? 'กำลังส่งรหัส...' : 'ส่งรหัส OTP เข้าอีเมล @ku.th'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="pt-1 text-[11px] text-neutral-500 flex items-start gap-2">
                    <Mail className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      ระบบจะส่งรหัส OTP ไปที่กล่องข้อความอีเมล @ku.th ของคุณ หากไม่พบกรุณาตรวจสอบในโฟลเดอร์ <span className="text-neutral-800 font-medium">Junk / Spam</span>
                    </p>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleConfirmVerifyOtp} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs text-neutral-600 font-medium">
                        กรอกรหัส OTP 8 หลัก
                      </label>
                      <span className="text-[11px] text-emerald-700 font-mono truncate max-w-[180px]">
                        {verifyEmail}
                      </span>
                    </div>
                    <div className="relative">
                      <KeyRound className="absolute left-3.5 top-3.5 w-4 h-4 text-neutral-400" />
                      <input
                        type="text"
                        required
                        maxLength={8}
                        placeholder="12345678"
                        value={verifyOtp}
                        onChange={(e) => setVerifyOtp(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl text-neutral-900 text-center font-mono tracking-[0.3em] text-base focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={verifyLoading}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl active:scale-[0.97] transition-all duration-150 ease-out flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span>{verifyLoading ? 'กำลังตรวจสอบ...' : 'ยืนยันรหัส OTP'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setVerifyStep('email')}
                    className="w-full text-center text-xs text-neutral-500 hover:text-neutral-900 transition-colors duration-200 py-1"
                  >
                    ย้อนกลับไปเปลี่ยนอีเมล
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* --- MATCH MODAL --- */}
        {matchedUser && (
          <div className="absolute inset-0 bg-white/95 z-50 flex flex-col items-center justify-center p-6 text-center backdrop-blur-sm animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200/80 flex items-center justify-center mb-4 animate-fade-up">
              <Heart className="w-8 h-8 text-emerald-600 fill-emerald-600" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
              It&apos;s a Match!
            </h1>
            <p className="text-xs text-neutral-500 mt-1.5">
              คุณและ <span className="font-semibold text-neutral-900">{matchedUser.display_name}</span> แมทช์กันแล้ว
            </p>

            <div className="flex items-center justify-center gap-4 my-8 animate-fade-up">
              <div className="w-20 h-20 rounded-2xl bg-neutral-100 border border-neutral-200/80 overflow-hidden">
                <img src={myProfile?.avatar_url || photos[0]} alt="" className="w-full h-full object-cover" />
              </div>
              <PeanutLogo size="sm" />
              <div className="w-20 h-20 rounded-2xl bg-neutral-100 border border-neutral-200/80 overflow-hidden">
                <img src={matchedUser.avatar_url || (matchedUser.photos && matchedUser.photos[0])} alt="" className="w-full h-full object-cover" />
              </div>
            </div>

            <button
              onClick={() => {
                handleOpenChat(matchedUser);
                setMatchedUser(null);
                setTab('matches');
              }}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-2xl active:scale-[0.97] transition-all duration-150 ease-out mb-2"
            >
              ส่งข้อความทักทายเลย
            </button>
            <button onClick={() => setMatchedUser(null)} className="text-xs text-neutral-500 hover:text-neutral-900 py-2 transition-colors duration-200">
              ไว้ทีหลัง
            </button>
          </div>
        )}

        {/* --- SELECTED PROFILE DETAIL MODAL --- */}
        {selectedProfile && (
          <div className="absolute inset-0 bg-[#F7F9F8] z-50 flex flex-col overflow-y-auto p-4 animate-fade-up">
            <div className="flex justify-between items-center mb-3">
              <button 
                onClick={() => setSelectedProfile(null)} 
                className="text-xs text-neutral-600 hover:text-neutral-900 flex items-center gap-1.5 bg-white px-3.5 py-2 rounded-full border border-neutral-200/80 active:scale-[0.97] transition-all duration-150"
              >
                <ArrowLeft className="w-4 h-4" /> ย้อนกลับ
              </button>

              {selectedProfile.id !== session.user.id && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleReportUser(selectedProfile)}
                    className="p-2 text-neutral-500 hover:text-amber-700 hover:bg-amber-50 rounded-full border border-transparent hover:border-amber-200/80 transition-colors duration-200"
                    title="รายงานโปรไฟล์นี้"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleBlockUser(selectedProfile)}
                    className="p-2 text-neutral-500 hover:text-rose-600 hover:bg-rose-50 rounded-full border border-transparent hover:border-rose-200/80 transition-colors duration-200"
                    title="บล็อกโปรไฟล์นี้"
                  >
                    <ShieldAlert className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white border border-neutral-200/80 rounded-3xl overflow-hidden flex-1 flex flex-col">
              <div className="h-96 bg-neutral-100 relative group shrink-0">
                {(() => {
                  const detailPhotos = getProfilePhotos(selectedProfile);
                  const activePhoto = detailPhotos[detailPhotoIndex] || detailPhotos[0];

                  return (
                    <>
                      {activePhoto ? (
                        <img src={activePhoto} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-neutral-100 text-neutral-400 gap-2">
                          <User className="w-16 h-16" />
                          <span className="text-xs text-neutral-500">ไม่มีรูปภาพโปรไฟล์</span>
                        </div>
                      )}

                      {detailPhotos.length > 1 && (
                        <div className="absolute top-3 inset-x-0 flex justify-center gap-1.5 z-10 px-12">
                          {detailPhotos.map((_: any, idx: number) => (
                            <div 
                              key={idx} 
                              className={`h-1 rounded-full flex-1 transition-all duration-200 ${idx === detailPhotoIndex ? 'bg-white' : 'bg-white/40'}`} 
                            />
                          ))}
                        </div>
                      )}

                      {detailPhotos.length > 1 && (
                        <>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailPhotoIndex((prev) => (prev > 0 ? prev - 1 : detailPhotos.length - 1));
                            }} 
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 text-neutral-800 hover:bg-white transition-all duration-150 z-10"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailPhotoIndex((prev) => (prev < detailPhotos.length - 1 ? prev + 1 : 0));
                            }} 
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 text-neutral-800 hover:bg-white transition-all duration-150 z-10"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="p-6 space-y-4 flex-1 overflow-y-auto">
                <h2 className="text-xl font-semibold tracking-tight text-neutral-900 flex items-center gap-2 flex-wrap">
                  <span>{selectedProfile.display_name}</span>
                  <span className="text-lg font-normal text-neutral-400">{selectedProfile.age || 20}</span>
                  <VerifiedBadge size="md" verified={!!selectedProfile.is_verified} />
                </h2>

                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-3 py-1 bg-[#F7F9F8] border border-neutral-200/80 text-neutral-700 rounded-full flex items-center gap-1 font-medium">
                    {selectedProfile.faculty || 'ไม่ระบุ'} · {selectedProfile.year || 'ชั้นปีที่ 1'} · {selectedProfile.gender || 'ไม่ระบุ'}
                  </span>
                  {selectedProfile.is_verified ? (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-medium flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> ยืนยันนิสิต @ku.th
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-neutral-100 border border-neutral-200/80 text-neutral-500 text-[11px] font-medium">
                      ยังไม่ยืนยันอีเมล @ku.th
                    </span>
                  )}
                </div>

                <div className="pt-4 border-t border-neutral-200/80">
                  <h4 className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-1.5">เกี่ยวกับฉัน</h4>
                  <p className="text-xs text-neutral-600 leading-relaxed font-sans whitespace-pre-line">
                    {selectedProfile.bio || 'ไม่ได้ระบุข้อความแนะนำตัว'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- ACTIVE MATCH CHAT VIEW --- */}
        {activeChat ? (
          <div className="h-full flex flex-col bg-[#F7F9F8] overflow-hidden animate-fade-in">
            <header className="px-5 py-3.5 bg-white border-b border-neutral-200/80 flex items-center justify-between shrink-0 z-10">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <button onClick={() => setActiveChat(null)} className="p-1.5 -ml-1.5 rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors duration-200 shrink-0">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                
                <div 
                  onClick={() => handleOpenProfileDetail(activeChat)}
                  className="flex items-center gap-3 cursor-pointer flex-1 min-w-0 hover:opacity-80 transition-opacity duration-200"
                >
                  <div className="w-9 h-9 rounded-full bg-neutral-100 overflow-hidden border border-neutral-200/80 shrink-0">
                    <img 
                      src={getProfilePhotos(activeChat)[0] || activeChat.avatar_url} 
                      alt="" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5 truncate">
                      <span className="truncate">{activeChat.display_name}</span>
                      <VerifiedBadge size="sm" verified={!!activeChat.is_verified} />
                    </h3>
                    <span className="text-[11px] text-neutral-500 truncate block">{activeChat.faculty}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleUnmatchUser(activeChat)}
                  className="p-2 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-xl transition-colors duration-200"
                  title="ยกเลิก Match"
                >
                  <UserMinus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleReportUser(activeChat)}
                  className="p-2 text-neutral-400 hover:text-amber-700 hover:bg-amber-50 rounded-xl transition-colors duration-200"
                  title="รายงานผู้ใช้"
                >
                  <Flag className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleBlockUser(activeChat)}
                  className="p-2 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors duration-200"
                  title="บล็อกผู้ใช้"
                >
                  <ShieldAlert className="w-4 h-4" />
                </button>
              </div>
            </header>

            <main className="flex-1 overflow-y-auto min-h-0 p-5 flex flex-col gap-2.5 font-sans text-xs bg-[#F7F9F8]">
              {messages.map((m) => {
                const isMe = m.sender_id === session.user.id;
                const isVoice = m.content.startsWith('[VOICE]:');
                const isImage = m.content.startsWith('[IMAGE]:');
                const audioUrl = isVoice ? m.content.replace('[VOICE]:', '') : '';
                const imageUrl = isImage ? m.content.replace('[IMAGE]:', '') : '';

                const timeLabel = m.created_at
                  ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : '';

                return (
                  <div key={m.id} className={`flex flex-col gap-0.5 animate-fade-in ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className={`flex items-center gap-1.5 group w-full ${isMe ? 'justify-end' : 'justify-start'}`}>
                      {isMe && (
                        <button
                          onClick={() => handleUnsendMessage(m.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-rose-600 transition-all duration-150"
                          title="ยกเลิกการส่งข้อความ (Unsend)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <div className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs relative ${
                        isMe ? 'bg-emerald-600 text-white font-medium' : 'bg-white text-neutral-900 border border-neutral-200/80'
                      }`}>
                        {isVoice ? (
                          <audio controls preload="metadata" playsInline src={audioUrl} className="h-8 max-w-[210px] my-0.5" />
                        ) : isImage ? (
                          <img src={imageUrl} alt="Chat Attachment" loading="lazy" className="rounded-xl max-w-full max-h-60 object-cover my-0.5 cursor-pointer hover:opacity-95 transition-opacity" onClick={() => window.open(imageUrl, '_blank')} />
                        ) : (
                          <span className="break-all leading-relaxed">{m.content}</span>
                        )}
                      </div>
                    </div>
                    {timeLabel && (
                      <span className="text-[10px] text-neutral-400 px-1 tabular-nums">{timeLabel}</span>
                    )}
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </main>

            <form onSubmit={handleSendMessage} className="p-3.5 bg-white border-t border-neutral-200/80 flex items-center gap-2 shrink-0 z-10">
              {isRecording ? (
                <div className="flex-1 flex items-center justify-between bg-rose-50 border border-rose-200/80 rounded-xl px-4 py-2 text-xs text-rose-700">
                  <span>กำลังอัดเสียง...</span>
                  <button type="button" onClick={stopRecording} className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-3 py-1.5 rounded-lg text-[11px] active:scale-[0.97] transition-all duration-150">
                    <Square className="w-3 h-3 fill-white" /> หยุดและส่ง
                  </button>
                </div>
              ) : uploadingAudio || uploadingChatImage ? (
                <div className="flex-1 flex items-center justify-center gap-2 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl py-2.5 text-xs text-emerald-700">
                  <Loader2 className="w-4 h-4 animate-spin" /> {uploadingChatImage ? 'กำลังอัปโหลดรูปภาพ...' : 'กำลังส่งเสียง...'}
                </div>
              ) : (
                <>
                  <label className="w-9 h-9 rounded-xl bg-[#F7F9F8] border border-neutral-200/80 text-neutral-500 hover:text-emerald-600 hover:border-emerald-200 flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.97] transition-all duration-150">
                    <ImageIcon className="w-4 h-4" />
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleChatImageUpload} 
                      className="hidden" 
                      disabled={uploadingChatImage}
                    />
                  </label>

                  <button type="button" onClick={startRecording} className="w-9 h-9 rounded-xl bg-[#F7F9F8] border border-neutral-200/80 text-neutral-500 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center shrink-0 active:scale-[0.97] transition-all duration-150">
                    <Mic className="w-4 h-4" />
                  </button>

                  <input
                    type="text"
                    placeholder="พิมพ์ข้อความ..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl px-3.5 py-2.5 text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200 font-sans"
                  />
                  <button type="submit" className="w-9 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center shrink-0 active:scale-[0.97] transition-all duration-150">
                    <Send className="w-4 h-4" />
                  </button>
                </>
              )}
            </form>
          </div>
        ) : (
          <>
            {/* --- MAIN TABS CONTENT --- */}
            <div className={`flex-1 min-h-0 ${tab === 'discover' ? 'overflow-hidden' : 'overflow-y-auto'}`}>
              
              {/* TAB 1: DISCOVER */}
              {tab === 'discover' && (
                <div className="p-4 sm:p-5 h-full flex flex-col justify-between min-h-0 overflow-hidden animate-fade-in">
                  <div className="flex justify-between items-center pb-2 px-0.5 shrink-0">
                    <div className="flex items-center gap-2.5">
                      <PeanutLogo size="sm" />
                      <div>
                        <h1 className="text-sm font-semibold tracking-tight text-neutral-900 leading-tight">
                          Peanuts KU KPS
                        </h1>
                        <p className="text-[11px] text-neutral-500 font-medium flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" /> นิสิต ม.เกษตร กำแพงแสน
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => fetchDiscoverProfiles(interestedIn)} 
                        disabled={isRefreshingDiscover}
                        className="w-9 h-9 rounded-full bg-white border border-neutral-200/80 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 flex items-center justify-center active:scale-[0.97] transition-all duration-150"
                        title="รีเฟรช / สุ่มโปรไฟล์ใหม่"
                      >
                        <RefreshCw className={`w-4 h-4 ${isRefreshingDiscover ? 'animate-spin text-emerald-600' : ''}`} />
                      </button>

                      <button 
                        onClick={() => setShowFilterModal(true)} 
                        className="w-9 h-9 rounded-full bg-white border border-neutral-200/80 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 flex items-center justify-center active:scale-[0.97] transition-all duration-150"
                        title="ตัวกรอง"
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {!myProfile?.is_profile_completed ? (
                    <div className="flex-1 my-2 bg-white border border-neutral-200/80 rounded-3xl flex flex-col items-center justify-center p-6 text-center space-y-3 animate-fade-up">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 mx-auto">
                        <User className="w-7 h-7" />
                      </div>
                      <h3 className="text-base font-semibold tracking-tight text-neutral-900">ตั้งค่าโปรไฟล์เพื่อเริ่มปัดหาคู่</h3>
                      <p className="text-xs text-neutral-500 max-w-xs leading-relaxed">
                        อัปโหลดรูปภาพและกด <span className="text-emerald-700 font-medium">"บันทึกการเปลี่ยนแปลง"</span> ก่อน โปรไฟล์ของคุณจึงจะแสดงในหน้าค้นหานี้
                      </p>
                      <button
                        onClick={() => setTab('profile')}
                        className="mt-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl active:scale-[0.97] transition-all duration-150 flex items-center gap-1.5"
                      >
                        <User className="w-4 h-4" /> ไปหน้าแก้ไขโปรไฟล์
                      </button>
                    </div>
                  ) : profiles.length > 0 && currentIndex < profiles.length ? (
                    <div className="flex-1 my-2 bg-white border border-neutral-200/80 rounded-[28px] overflow-hidden flex flex-col relative min-h-0 animate-fade-up">
                      <div
                        ref={cardRef}
                        onTouchStart={handleCardTouchStart}
                        onTouchMove={handleCardTouchMove}
                        onTouchEnd={handleCardTouchEnd}
                        onTouchCancel={handleCardTouchEnd}
                        style={{ transformOrigin: '50% 85%' }}
                        className={`flex-1 bg-neutral-100 relative group min-h-0 touch-pan-y select-none will-change-transform ${
                          swipeDirection === 'rewind' ? 'animate-fade-up' : ''
                        }`}
                      >
                        {(() => {
                          const currentCard = profiles[currentIndex];
                          const cardPhotos = getProfilePhotos(currentCard);
                          const activePhoto = cardPhotos[cardPhotoIndex] || cardPhotos[0];

                          return (
                            <>
                              <div className="absolute inset-0">
                                {activePhoto && !brokenPhotos[activePhoto] ? (
                                  <img
                                    src={activePhoto}
                                    alt=""
                                    draggable={false}
                                    onError={() => setBrokenPhotos((prev) => ({ ...prev, [activePhoto]: true }))}
                                    className="w-full h-full object-cover pointer-events-none"
                                  />
                                ) : (
                                  <div className="w-full h-full flex flex-col items-center justify-center bg-neutral-100 gap-2">
                                    <User className="w-16 h-16 text-neutral-300" />
                                    <span className="text-[11px] text-neutral-400">ไม่สามารถโหลดรูปภาพได้</span>
                                  </div>
                                )}
                              </div>

                              <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none">
                                {currentCard.is_verified ? (
                                  <span className="px-2.5 py-1 rounded-full bg-emerald-50/95 border border-emerald-200/80 text-emerald-700 text-[10px] font-semibold flex items-center gap-1 backdrop-blur-sm">
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> ยืนยันนิสิต @ku.th
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-full bg-neutral-100/95 border border-neutral-200/80 text-neutral-500 text-[10px] font-medium flex items-center backdrop-blur-sm">
                                    non verified
                                  </span>
                                )}
                              </div>

                              <div
                                ref={likeBadgeRef}
                                style={{ opacity: swipeDirection === 'like' ? 1 : 0 }}
                                className="absolute top-8 left-6 z-30 border-2 border-emerald-600 text-emerald-700 text-lg font-semibold px-4 py-1 rounded-xl -rotate-6 uppercase tracking-wider bg-white/90 pointer-events-none"
                              >
                                LIKE
                              </div>
                              <div
                                ref={nopeBadgeRef}
                                style={{ opacity: swipeDirection === 'pass' ? 1 : 0 }}
                                className="absolute top-8 right-6 z-30 border-2 border-rose-500 text-rose-600 text-lg font-semibold px-4 py-1 rounded-xl rotate-6 uppercase tracking-wider bg-white/90 pointer-events-none"
                              >
                                NOPE
                              </div>
                              {swipeDirection === 'superlike' && (
                                <div className="absolute bottom-28 inset-x-0 mx-auto w-max z-30 border-2 border-emerald-600 text-emerald-700 text-lg font-semibold px-5 py-1 rounded-xl uppercase tracking-wider bg-white/90 animate-fade-in">
                                  SUPER LIKE
                                </div>
                              )}

                              {cardPhotos.length > 1 && (
                                <div className="absolute top-3.5 inset-x-0 flex justify-center gap-1.5 z-10 px-24">
                                  {cardPhotos.map((_: any, idx: number) => (
                                    <div key={idx} className={`h-1 rounded-full flex-1 transition-all duration-200 ${idx === cardPhotoIndex ? 'bg-white' : 'bg-white/45'}`} />
                                  ))}
                                </div>
                              )}

                              {cardPhotos.length > 1 && (
                                <>
                                  <button onClick={() => setCardPhotoIndex((prev) => (prev > 0 ? prev - 1 : cardPhotos.length - 1))} className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 text-neutral-800 opacity-0 group-hover:opacity-100 transition-all duration-150 z-10">
                                    <ChevronLeft className="w-5 h-5" />
                                  </button>
                                  <button onClick={() => setCardPhotoIndex((prev) => (prev < cardPhotos.length - 1 ? prev + 1 : 0))} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 text-neutral-800 opacity-0 group-hover:opacity-100 transition-all duration-150 z-10">
                                    <ChevronRight className="w-5 h-5" />
                                  </button>
                                </>
                              )}
                            </>
                          );
                        })()}

                        <div 
                          onClick={() => {
                            if (didDragRef.current) return;
                            handleOpenProfileDetail(profiles[currentIndex]);
                          }} 
                          className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 via-black/35 to-transparent p-5 pb-4 cursor-pointer space-y-1 z-20 hover:opacity-95 transition-opacity duration-200"
                        >
                          <h2 className="text-xl font-semibold tracking-tight text-white flex items-center gap-2 flex-wrap">
                            <span>{profiles[currentIndex].display_name}</span>
                            <span className="text-lg font-normal text-white/85">{profiles[currentIndex].age || 20}</span>
                            <VerifiedBadge size="md" verified={!!profiles[currentIndex].is_verified} />
                          </h2>

                          <p className="text-[11px] text-white/90 font-medium">
                            {profiles[currentIndex].faculty} · {profiles[currentIndex].year} · {profiles[currentIndex].gender || 'ไม่ระบุ'}
                          </p>

                          <p className="text-xs text-white/80 line-clamp-2 pt-0.5 font-sans leading-snug">
                            {profiles[currentIndex].bio || 'ไม่มีข้อความแนะนำตัว'}
                          </p>
                        </div>
                      </div>

                      <div className="py-3.5 px-6 bg-white flex justify-center items-center gap-4 border-t border-neutral-200/80 shrink-0 z-20">
                        <button 
                          onClick={onRewindClick}
                          disabled={historyStack.length === 0 || isAnimating}
                          className="w-11 h-11 rounded-full bg-[#F7F9F8] border border-neutral-200/80 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 flex items-center justify-center active:scale-[0.97] transition-all duration-150 disabled:opacity-35"
                          title="ย้อนกลับ"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>

                        <button 
                          onClick={onPassClick} 
                          disabled={isAnimating}
                          className="w-14 h-14 rounded-full bg-white border border-neutral-200/80 text-rose-500 hover:bg-rose-50 hover:border-rose-200 flex items-center justify-center active:scale-[0.97] transition-all duration-150"
                          title="ข้าม"
                        >
                          <X className="w-6 h-6" />
                        </button>

                        <button 
                          onClick={() => onLikeClick(true)} 
                          disabled={isAnimating}
                          className="w-11 h-11 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center active:scale-[0.97] transition-all duration-150"
                          title="Super Like!"
                        >
                          <Star className="w-5 h-5 fill-emerald-600" />
                        </button>

                        <button 
                          onClick={() => onLikeClick(false)} 
                          disabled={isAnimating}
                          className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center active:scale-[0.97] transition-all duration-150"
                          title="ถูกใจ"
                        >
                          <Heart className="w-6 h-6 fill-white" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 my-2 bg-white border border-neutral-200/80 rounded-3xl flex flex-col items-center justify-center p-6 text-center animate-fade-up">
                      <Sparkles className="w-10 h-10 text-emerald-600 mb-3" />
                      <p className="text-sm font-semibold tracking-tight text-neutral-900">ไม่มีโปรไฟล์เพิ่มเติมในขณะนี้</p>
                      <p className="text-xs text-neutral-500 mt-1 mb-5 max-w-xs leading-relaxed">ลองกดรีเฟรชหรือเปลี่ยนตัวกรอง "อยากปัดเจอเพศไหน" เพื่อค้นหาใหม่</p>
                      <div className="flex flex-col items-center gap-2 w-full max-w-[220px]">
                        <button 
                          onClick={() => fetchDiscoverProfiles(interestedIn)}
                          disabled={isRefreshingDiscover}
                          className="w-full px-4 py-2.5 bg-white border border-neutral-200/80 rounded-xl text-xs font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 flex items-center justify-center gap-2 active:scale-[0.97] transition-all duration-150"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingDiscover ? 'animate-spin text-emerald-600' : ''}`} />
                          โหลดโปรไฟล์ใหม่
                        </button>
                        <button
                          onClick={handleResetPasses}
                          disabled={isRefreshingDiscover}
                          className="w-full px-4 py-2.5 bg-emerald-50 border border-emerald-200/80 rounded-xl text-xs font-medium text-emerald-700 hover:bg-emerald-100/70 flex items-center justify-center gap-2 active:scale-[0.97] transition-all duration-150"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          รีเซ็ตคนที่เคยปัดข้าม
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: MATCHES */}
              {tab === 'matches' && (
                <div className="p-5 h-full flex flex-col animate-fade-up">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-base font-semibold tracking-tight text-neutral-900 flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-emerald-600" /> คู่ Match ({matches.length})
                    </h2>
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => fetchMatches()}
                        disabled={isRefreshingMatches}
                        className="w-8 h-8 rounded-full bg-white border border-neutral-200/80 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 flex items-center justify-center active:scale-[0.97] transition-all duration-150"
                        title="รีเฟรชรายการคู่ Match"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingMatches ? 'animate-spin text-emerald-600' : ''}`} />
                      </button>

                      <button
                        onClick={handleTogglePushNotification}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border active:scale-[0.97] transition-all duration-150 ${
                          isPushSubscribed 
                            ? 'bg-emerald-50 border-emerald-200/80 text-emerald-700' 
                            : 'bg-white border-neutral-200/80 text-neutral-500 hover:text-neutral-900'
                        }`}
                        title={isPushSubscribed ? "คลิกเพื่อปิดการแจ้งเตือน" : "คลิกเพื่อเปิดการแจ้งเตือน"}
                      >
                        {isPushSubscribed ? (
                          <>
                            <Bell className="w-3.5 h-3.5 text-emerald-600" />
                            <span>เปิดแจ้งเตือนแล้ว</span>
                          </>
                        ) : (
                          <>
                            <BellOff className="w-3.5 h-3.5 text-neutral-400" />
                            <span>ปิดแจ้งเตือนอยู่</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  
                  {matches.length > 0 ? (
                    <div className="space-y-2">
                      {matches.map((m) => {
                        const unreadCount = unreadCounts[m.id] || 0;

                        return (
                          <div 
                            key={m.id} 
                            className={`p-3.5 bg-white border rounded-2xl flex items-center gap-3 active:scale-[0.99] transition-all duration-150 ${
                              unreadCount > 0 ? 'border-emerald-300 bg-emerald-50/40' : 'border-neutral-200/80 hover:border-neutral-300'
                            }`}
                          >
                            <div 
                              onClick={() => handleOpenProfileDetail(m)} 
                              className="w-12 h-12 rounded-full bg-neutral-100 overflow-hidden shrink-0 border border-neutral-200/80 cursor-pointer hover:opacity-85 transition-opacity duration-200 relative group"
                              title="คลิกดูโปรไฟล์"
                            >
                              <img src={getProfilePhotos(m)[0] || m.avatar_url} alt="" loading="lazy" className="w-full h-full object-cover" />
                            </div>

                            <div 
                              onClick={() => handleOpenChat(m)} 
                              className="flex-1 min-w-0 cursor-pointer"
                            >
                              <div className="flex justify-between items-center gap-2">
                                <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5 truncate">
                                  <span className="truncate">{m.display_name}</span>
                                  <VerifiedBadge size="sm" verified={!!m.is_verified} />
                                  {unreadCount > 0 && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                                  )}
                                </h3>
                                <span className="text-[10px] text-neutral-400 shrink-0 truncate max-w-[110px]">{m.faculty}</span>
                              </div>
                              <p className={`text-[11px] mt-0.5 truncate ${unreadCount > 0 ? 'text-emerald-700 font-medium' : 'text-neutral-500'}`}>
                                {m.lastMessage}
                              </p>
                            </div>

                            {unreadCount > 0 ? (
                              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-semibold text-[10px] flex items-center justify-center shrink-0">
                                {unreadCount}
                              </span>
                            ) : (
                              <button
                                onClick={() => handleOpenProfileDetail(m)}
                                className="p-2 text-neutral-400 hover:text-emerald-600 rounded-xl hover:bg-neutral-50 transition-colors duration-200 shrink-0"
                                title="ดูโปรไฟล์"
                              >
                                <User className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-xs text-neutral-500 gap-2 py-16">
                      <Heart className="w-8 h-8 text-neutral-300" />
                      <span>ยังไม่มีคู่ Match ในขณะนี้ ลองปัดการ์ดเพิ่มดูนะ</span>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PROFILE FORM & BLOCKED USERS */}
              {tab === 'profile' && (
                <div className="p-5 space-y-5 animate-fade-up">
                  <div className="flex justify-between items-center gap-2">
                    <h2 className="text-base font-semibold tracking-tight text-neutral-900 flex items-center gap-2">
                      <User className="w-5 h-5 text-emerald-600" /> โปรไฟล์ของฉัน
                    </h2>
                    {myProfile?.is_verified ? (
                      <span className="text-[11px] bg-emerald-50 border border-emerald-200/80 text-emerald-700 px-2.5 py-1 rounded-full flex items-center gap-1 font-medium shrink-0">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> ยืนยันตัวตนแล้ว
                      </span>
                    ) : (
                      <span className="text-[11px] bg-neutral-100 border border-neutral-200/80 text-neutral-500 px-2.5 py-1 rounded-full flex items-center gap-1 font-medium shrink-0">
                        ยังไม่ยืนยันนิสิต มก.
                      </span>
                    )}
                  </div>

                  {/* กล่องสำหรับยืนยันตัวตนนิสิต @ku.th (สำหรับคนที่สมัครด้วยอีเมลทั่วไป หรือยังไม่ verified) */}
                  {!myProfile?.is_verified ? (
                    <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white border border-emerald-200/80 flex items-center justify-center text-emerald-600 shrink-0">
                          <BadgeCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-neutral-900">ยืนยันตัวตนนิสิต มก. (@ku.th)</h4>
                          <p className="text-[11px] text-neutral-500">รับป้าย Verified สีเขียว แสดงในการ์ดและแชท</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setVerifyStep('email');
                          setVerifyEmail('');
                          setVerifyOtp('');
                          setVerifyToast(null);
                          setShowVerifyModal(true);
                        }}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl active:scale-[0.97] transition-all duration-150 flex items-center justify-center gap-1.5"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>ยืนยันตัวตนด้วยอีเมล @ku.th</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center gap-2 text-xs">
                      <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-emerald-700 text-[11px] font-medium">
                        ยืนยันตัวตนนิสิตเรียบร้อยแล้ว {myProfile?.ku_email ? `(${myProfile.ku_email})` : ''}
                      </span>
                    </div>
                  )}

                  <div className="bg-white border border-neutral-200/80 rounded-2xl p-5 space-y-3">
                    <label className="text-xs font-semibold text-neutral-900 block">
                      รูปโปรไฟล์ของคุณ <span className="font-normal text-neutral-400">(อย่างน้อย 1 รูป, สูงสุด 3 รูป)</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      {photos.map((photoUrl, idx) => (
                        <div key={idx} className="aspect-[3/4] bg-[#F7F9F8] border border-neutral-200/80 rounded-xl relative overflow-hidden flex flex-col items-center justify-center group">
                          {photoUrl ? (
                            <>
                              <img src={photoUrl} alt="" className="w-full h-full object-cover" />
                              <button type="button" onClick={() => handleRemovePhoto(idx)} className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-white/90 text-rose-600 border border-neutral-200/80 opacity-0 group-hover:opacity-100 transition-all duration-150">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center text-neutral-400 hover:text-emerald-600 transition-colors duration-200">
                              {uploadingSlot === idx ? (
                                <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
                              ) : (
                                <>
                                  <Plus className="w-5 h-5 mb-1" />
                                  <span className="text-[10px] font-medium">เพิ่มรูป {idx + 1}</span>
                                </>
                              )}
                              <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, idx)} className="hidden" />
                            </label>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={handleSaveProfile} className="bg-white border border-neutral-200/80 rounded-2xl p-5 space-y-4">
                    <h3 className="text-xs font-semibold text-neutral-900">แก้ไขข้อมูลส่วนตัว</h3>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2">
                        <label className="text-xs text-neutral-500 font-medium block mb-1.5">ชื่อที่แสดง</label>
                        <input
                          type="text"
                          required
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl text-xs text-neutral-900 focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-neutral-500 font-medium block mb-1.5">อายุ</label>
                        <input
                          type="number"
                          required
                          min={15}
                          max={60}
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl text-xs text-neutral-900 text-center focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-neutral-500 font-medium block mb-1.5">คณะ (KU KPS)</label>
                      <select
                        value={faculty}
                        onChange={(e) => setFaculty(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl text-xs text-neutral-900 focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
                      >
                        {KU_FACULTIES.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-neutral-500 font-medium block mb-1.5">เพศของคุณ</label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl text-xs text-neutral-900 focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
                        >
                          <option value="ชาย">ชาย</option>
                          <option value="หญิง">หญิง</option>
                          <option value="อื่นๆ">อื่นๆ</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs text-neutral-500 font-medium block mb-1.5">อยากปัดเจอเพศไหน</label>
                        <select
                          value={interestedIn}
                          onChange={(e) => setInterestedIn(e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#F7F9F8] border border-emerald-200/80 rounded-xl text-xs text-emerald-700 font-medium focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
                        >
                          <option value="all">ทั้งหมด / ทุกเพศ</option>
                          <option value="ชาย">เฉพาะผู้ชาย</option>
                          <option value="หญิง">เฉพาะผู้หญิง</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-neutral-500 font-medium block mb-1.5">ชั้นปี</label>
                      <select
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl text-xs text-neutral-900 focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
                      >
                        <option value="ชั้นปีที่ 1">ชั้นปีที่ 1</option>
                        <option value="ชั้นปีที่ 2">ชั้นปีที่ 2</option>
                        <option value="ชั้นปีที่ 3">ชั้นปีที่ 3</option>
                        <option value="ชั้นปีที่ 4">ชั้นปีที่ 4</option>
                        <option value="บัณฑิตศึกษา">บัณฑิตศึกษา</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-neutral-500 font-medium block mb-1.5">ประวัติย่อ / Bio</label>
                      <textarea
                        rows={3}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl text-xs text-neutral-900 focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200 resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl active:scale-[0.97] transition-all duration-150 disabled:opacity-50"
                    >
                      {saving ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
                    </button>
                  </form>

                  {/* รายการบล็อกผู้ใช้งาน */}
                  {blockedUserIds.length > 0 && (
                    <div className="bg-white border border-neutral-200/80 rounded-2xl p-5 space-y-3">
                      <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-rose-500" /> รายการที่บล็อก ({blockedUserIds.length})
                      </h3>
                      <div className="divide-y divide-neutral-200/70">
                        {blockedUserIds.map((blockedId) => (
                          <div key={blockedId} className="flex justify-between items-center py-2.5 first:pt-0 last:pb-0 text-xs">
                            <span className="text-neutral-500 font-mono text-[11px] truncate max-w-[200px]">ID: {blockedId}</span>
                            <button
                              onClick={() => handleUnblockUser(blockedId)}
                              className="text-[11px] text-neutral-700 hover:text-neutral-900 font-medium px-2.5 py-1 bg-[#F7F9F8] hover:bg-neutral-100 rounded-lg border border-neutral-200/80 active:scale-[0.97] transition-all duration-150"
                            >
                              ปลดบล็อก
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={onOpenPublicChat}
                      className="w-full py-3 bg-white border border-neutral-200/80 text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 font-medium text-xs rounded-2xl flex items-center justify-center gap-2 active:scale-[0.97] transition-all duration-150"
                    >
                      <MessageSquare className="w-4 h-4 text-emerald-600" /> 
                      ห้องพูดคุยสาธารณะ & ข้อเสนอแนะ
                    </button>

                    <button
                      onClick={() => supabase.auth.signOut()}
                      className="w-full py-3 bg-white border border-neutral-200/80 text-neutral-700 hover:bg-neutral-50 font-medium text-xs rounded-2xl flex items-center justify-center gap-2 active:scale-[0.97] transition-all duration-150"
                    >
                      <LogOut className="w-4 h-4" /> ออกจากระบบ
                    </button>

                    <button
                      type="button"
                      onClick={handleDeleteAccount}
                      className="w-full py-2.5 text-rose-600 hover:bg-rose-50 font-medium text-xs rounded-2xl flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all duration-150"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> ลบบัญชีและข้อมูลถาวร
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Nav */}
            <nav className="h-16 bg-white border-t border-neutral-200/80 grid grid-cols-3 items-center text-xs shrink-0">
              <button onClick={() => setTab('discover')} className={`flex flex-col items-center gap-1 py-1 active:scale-[0.97] transition-all duration-200 ${tab === 'discover' ? 'text-emerald-600 font-semibold' : 'text-neutral-400 hover:text-neutral-600'}`}>
                <PeanutIcon monochrome className="w-5 h-5" />
                <span className="text-[10px]">ค้นหา</span>
              </button>
              
              <button onClick={() => setTab('matches')} className={`flex flex-col items-center gap-1 py-1 relative active:scale-[0.97] transition-all duration-200 ${tab === 'matches' ? 'text-emerald-600 font-semibold' : 'text-neutral-400 hover:text-neutral-600'}`}>
                <div className="relative">
                  <MessageSquare className="w-5 h-5" />
                  {totalUnreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 bg-emerald-600 text-white font-semibold text-[9px] w-4 h-4 rounded-full flex items-center justify-center border border-white">
                      {totalUnreadCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px]">แชทคู่ Match</span>
              </button>

              <button onClick={() => setTab('profile')} className={`flex flex-col items-center gap-1 py-1 active:scale-[0.97] transition-all duration-200 ${tab === 'profile' ? 'text-emerald-600 font-semibold' : 'text-neutral-400 hover:text-neutral-600'}`}>
                <User className="w-5 h-5" />
                <span className="text-[10px]">โปรไฟล์</span>
              </button>
            </nav>
          </>
        )}

      </div>
    </div>
  );
}