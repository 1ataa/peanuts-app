import React, { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, Mic, Square, Loader2 } from 'lucide-react';
import { supabase } from './lib/supabase';
import PeanutLogo from './PeanutLogo';

export default function PublicChat({ onBack }: { onBack: () => void }) {
  const [username, setUsername] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [inputMsg, setInputMsg] = useState('');
  const [messages, setMessages] = useState<Array<{ id: number; username: string; content: string; created_at: string }>>([]);
  
  // Voice Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isJoined) return;

    fetchMessages();

    const channel = supabase
      .channel('public_chat_realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'public_chat_messages' },
        (payload) => {
          const newMsg = payload.new as any;
          setMessages((prev) => [...prev, newMsg]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isJoined]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async () => {
    // 1. ดึง 100 ข้อความล่าสุดจาก DB (เรียงจากใหม่ไปเก่า)
    const { data } = await supabase
      .from('public_chat_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (data) {
      // 2. กลับลำดับข้อมูล (reverse) เพื่อให้ข้อความใหม่อยู่ล่างสุดของแชท
      setMessages(data.reverse() as any);
    }
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      setIsJoined(true);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;

    const msgToSend = inputMsg.trim();
    setInputMsg('');

    await supabase.from('public_chat_messages').insert({
      username: username.trim(),
      content: msgToSend
    });
  };

  // --- ฟังก์ชันตรวจจับการอัดเสียงที่รองรับ iOS Safari โดยเฉพาะ ---
  const getAudioConfig = () => {
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isIOS || MediaRecorder.isTypeSupported('audio/mp4')) {
      return { mimeType: 'audio/mp4', ext: 'mp4', contentType: 'audio/mp4' };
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
      alert('ไม่สามารถเข้าถึงไมโครโฟนได้ กรุณาอนุญาตการใช้งานไมค์ในบราวเซอร์');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const uploadAndSendAudio = async (blob: Blob, ext: string, contentType: string) => {
    setUploadingAudio(true);
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('audio-messages')
      .upload(fileName, blob, { 
        contentType: contentType,
        upsert: true
      });

    if (uploadError) {
      alert('ส่งข้อความเสียงไม่สำเร็จ: ' + uploadError.message);
      setUploadingAudio(false);
      return;
    }

    const { data } = supabase.storage.from('audio-messages').getPublicUrl(fileName);

    await supabase.from('public_chat_messages').insert({
      username: username.trim(),
      content: `[VOICE]:${data.publicUrl}`
    });

    setUploadingAudio(false);
  };

  if (!isJoined) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-[#F7F9F8] font-sans p-0 sm:p-6 text-neutral-900">
        <div className="w-full max-w-md h-[100vh] sm:h-[860px] bg-white sm:rounded-[32px] flex flex-col justify-between p-6 sm:border border-neutral-200/80 animate-fade-up">
          <div>
            <button onClick={onBack} className="text-xs text-neutral-500 hover:text-neutral-900 flex items-center gap-1.5 transition-colors duration-200 active:scale-[0.97]">
              <ArrowLeft className="w-4 h-4" /> ย้อนกลับ
            </button>

            <div className="text-center pt-10 pb-6">
              <PeanutLogo size="lg" className="mx-auto mb-3" />
              <h1 className="text-xl font-semibold tracking-tight text-neutral-900">ห้องพูดคุยสาธารณะ & ข้อเสนอแนะ</h1>
              <p className="text-xs text-neutral-500 mt-1">ตั้งชื่อเล่นเพื่อเข้าห้องคุยสดและส่งเสียงได้ทันที</p>
            </div>
          </div>

          <form onSubmit={handleJoin} className="space-y-4 my-auto">
            <div className="space-y-1.5">
              <label className="text-xs text-neutral-600 font-medium block">ชื่อเล่นของคุณ (Display Username)</label>
              <input
                type="text"
                required
                maxLength={20}
                placeholder="ใส่ชื่อเลย"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl active:scale-[0.97] transition-all duration-150 ease-out"
            >
              เข้าสู่ห้องแชท
            </button>
          </form>

          <div className="text-center text-[11px] text-neutral-400 pb-2">
            พูดคุยอย่างสุภาพและงดใช้ถ้อยคำรุนแรง
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center min-h-screen bg-[#F7F9F8] font-sans p-0 sm:p-6 text-neutral-900">
      <div className="w-full max-w-md h-[100vh] sm:h-[860px] bg-white sm:rounded-[32px] flex flex-col overflow-hidden sm:border border-neutral-200/80 animate-fade-up">
        
        {/* Header */}
        <header className="px-5 py-3.5 bg-white border-b border-neutral-200/80 flex justify-between items-center z-10">
          <div className="flex items-center gap-2.5">
            <button onClick={onBack} className="p-1.5 -ml-1.5 rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors duration-200 active:scale-[0.97]">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-xs font-semibold tracking-tight text-neutral-900 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                #public-square (แชทเสียง & ข้อความ)
              </h2>
              <span className="text-[11px] text-neutral-500">ใช้งานในชื่อ: <span className="text-emerald-700 font-medium">{username}</span></span>
            </div>
          </div>
        </header>

        {/* Message Log */}
        <main className="flex-1 overflow-y-auto p-5 flex flex-col gap-2.5 text-xs bg-[#F7F9F8]">
          <div className="p-3.5 rounded-2xl bg-white border border-neutral-200/80 text-[12px] text-neutral-500 leading-relaxed mb-1">
            ยินดีต้อนรับสู่ห้องแชทสาธารณะ พิมพ์ข้อความหรือกดปุ่มไมค์เพื่อส่งข้อความเสียงสั้นๆ ได้ที่นี่
          </div>

          {messages.map((m) => {
            const isMe = m.username === username;
            const timeStr = new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const isVoice = m.content.startsWith('[VOICE]:');
            const audioUrl = isVoice ? m.content.replace('[VOICE]:', '') : '';

            return (
              <div key={m.id} className="flex items-start gap-2 leading-relaxed py-0.5 animate-fade-in">
                <span className="text-[10px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">{timeStr}</span>
                <span className={`font-semibold shrink-0 mt-0.5 ${isMe ? 'text-emerald-700' : 'text-neutral-800'}`}>
                  {m.username}:
                </span>
                
                {isVoice ? (
                  <audio 
                    controls 
                    preload="metadata" 
                    playsInline 
                    src={audioUrl} 
                    className="h-8 max-w-[210px] my-0.5" 
                  />
                ) : (
                  <span className="text-neutral-700 break-all">{m.content}</span>
                )}
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </main>

        {/* Input & Record Form */}
        <form onSubmit={handleSendMessage} className="p-3.5 bg-white border-t border-neutral-200/80 flex items-center gap-2">
          {isRecording ? (
            <div className="flex-1 flex items-center justify-between bg-rose-50 border border-rose-200/80 rounded-xl px-4 py-2 text-xs text-rose-700">
              <span>กำลังอัดเสียง...</span>
              <button
                type="button"
                onClick={stopRecording}
                className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-3 py-1.5 rounded-lg text-[11px] active:scale-[0.97] transition-all duration-150"
              >
                <Square className="w-3 h-3 fill-white" /> หยุดและส่ง
              </button>
            </div>
          ) : uploadingAudio ? (
            <div className="flex-1 flex items-center justify-center gap-2 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl py-2.5 text-xs text-emerald-700">
              <Loader2 className="w-4 h-4 animate-spin" /> กำลังส่งเสียง...
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={startRecording}
                className="w-9 h-9 rounded-xl bg-[#F7F9F8] border border-neutral-200/80 text-neutral-500 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center active:scale-[0.97] transition-all duration-150 shrink-0"
                title="กดเพื่ออัดเสียง"
              >
                <Mic className="w-4 h-4" />
              </button>

              <input
                type="text"
                placeholder="พิมพ์ข้อความ..."
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                className="flex-1 bg-[#F7F9F8] border border-neutral-200/80 rounded-xl px-3.5 py-2.5 text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 transition-colors duration-200"
              />

              <button
                type="submit"
                className="w-9 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center active:scale-[0.97] transition-all duration-150 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </>
          )}
        </form>

      </div>
    </div>
  );
}
