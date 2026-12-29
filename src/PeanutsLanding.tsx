import React from 'react';
import { ShieldCheck, ArrowRight, MessageSquare, BookOpen, AlertTriangle, Lock } from 'lucide-react';
import PeanutLogo from './PeanutLogo';

export default function PeanutsLanding({
  onAccept,
  onOpenPublicChat
}: {
  onAccept?: () => void;
  onOpenPublicChat?: () => void;
}) {
  return (
    <div className="flex justify-center items-center min-h-screen bg-[#F7F9F8] font-sans p-0 sm:p-6 text-neutral-900 selection:bg-emerald-100 selection:text-emerald-900">
      <div className="w-full max-w-md h-[100vh] sm:h-[860px] bg-white sm:rounded-[32px] flex flex-col justify-between overflow-hidden sm:border border-neutral-200/80 relative animate-fade-up">

        {/* HEADER AREA */}
        <div className="px-6 pt-10 pb-5 text-center space-y-2.5 shrink-0">
          <PeanutLogo size="lg" className="mx-auto" />
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
            Peanuts <span className="text-emerald-600">KU KPS</span>
          </h1>
          <p className="text-xs text-neutral-500 font-medium flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> สังคมนิสิต ม.เกษตรศาสตร์ กำแพงแสน
          </p>
        </div>

        {/* CONTENT BODY */}
        <div className="flex-1 overflow-y-auto px-6 pb-4 space-y-5 text-xs font-sans">
          
          {/* วัตถุประสงค์ */}
          <div className="bg-[#F7F9F8] border border-neutral-200/80 rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold tracking-tight text-neutral-900 flex items-center gap-2 text-xs">
              <BookOpen className="w-4 h-4 text-emerald-600" /> วัตถุประสงค์ของแอปพลิเคชัน
            </h3>
            <ul className="space-y-2 text-neutral-600 text-[12px] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-semibold shrink-0">•</span>
                <span>เพื่อเป็นพื้นที่พบปะ พูดคุย และหาเพื่อนใหม่สำหรับนิสิต KU KPS</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-semibold shrink-0">•</span>
                <span>เชื่อมต่อนิสิตที่มีไลฟ์สไตล์ งานอดิเรก หรือความสนใจตรงกัน</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-semibold shrink-0">•</span>
                <span>สร้างสังคมออนไลน์ที่ปลอดภัย ยืนยันตัวตนนิสิตด้วยอีเมล @ku.th พร้อมเปิดรับผู้ใช้ทั่วไป</span>
              </li>
            </ul>
          </div>

          {/* กฎข้อบังคับ */}
          <div className="border-t border-neutral-200/80 pt-5 space-y-2.5">
            <h3 className="font-semibold tracking-tight text-neutral-900 flex items-center gap-2 text-xs">
              <AlertTriangle className="w-4 h-4 text-rose-500" /> กฎข้อบังคับและข้อห้าม
            </h3>
            <p className="text-[12px] text-rose-700 font-medium leading-relaxed">
              ห้ามใช้รูปภาพส่อไปในทางอนาจาร ลามก หรือแอบอ้างเป็นผู้อื่นเด็ดขาด
            </p>
            <ul className="space-y-1.5 text-neutral-500 text-[12px] list-disc list-inside leading-relaxed">
              <li>ห้ามใช้ถ้อยคำคุกคาม บูลลี่ หรือสร้างความเกลียดชัง</li>
              <li>ห้ามใช้แอปพลิเคชันเพื่อการซื้อขายของผิดกฎหมายหรือการพนัน</li>
              <li>หากพบการทำผิดกฎ บัญชีจะถูกระงับการใช้งานทันที</li>
            </ul>
          </div>

          {/* การรักษาความปลอดภัย */}
          <div className="pt-4 border-t border-neutral-200/80 flex items-start gap-2.5 text-neutral-500 text-[12px] leading-relaxed">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <span>ข้อมูลของคุณจะถูกเก็บเป็นความลับและเปิดเผยเฉพาะกับคู่ Match ในระบบเท่านั้น</span>
          </div>

        </div>

        {/* BUTTONS FOOTER */}
        <div className="p-6 space-y-2.5 shrink-0 bg-white border-t border-neutral-200/80">
          <button
            onClick={onAccept}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-2xl flex items-center justify-center gap-2 active:scale-[0.97] transition-all duration-150 ease-out"
          >
            <span>ยอมรับเงื่อนไขและเข้าสู่ระบบจับคู่</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* 🟢 ปุ่มเข้าห้องแชทสาธารณะ (เปิดใช้ onClick เรียบร้อย) */}
          <button
            type="button"
            onClick={onOpenPublicChat}
            className="w-full py-3 bg-white border border-neutral-200/80 text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 font-medium text-xs rounded-2xl flex items-center justify-center gap-2 active:scale-[0.97] transition-all duration-150 ease-out"
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>ห้องแชทสาธารณะ & ข้อเสนอแนะ (ไม่ต้องล็อกอิน)</span>
          </button>
        </div>

      </div>
    </div>
  );
}
