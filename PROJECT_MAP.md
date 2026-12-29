# PROJECT_MAP.md — Peanuts KU KPS

> สารบัญอ้างอิงโครงสร้างโปรเจกต์ (ข้าม `node_modules`, `.git`, `dist`, `build` และไฟล์รูปภาพ) — ไม่มีโค้ดจริง

## 1. โครงสร้างโฟลเดอร์และพาธไฟล์

```text
peanuts-app/
├── .env
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── .vscode/
│   ├── extensions.json
│   └── settings.json
├── public/
│   ├── OneSignalSDKUpdaterWorker.js
│   └── OneSignalSDKWorker.js
├── src/
│   ├── App.tsx
│   ├── AuthOTP.tsx
│   ├── main.jsx
│   ├── PeanutLogo.tsx
│   ├── PeanutsLanding.tsx
│   ├── PeanutsMain.tsx
│   ├── PublicChat.tsx
│   └── lib/
│       └── supabase.ts
└── supabase/
    ├── config.toml
    ├── migrations/
    │   └── 20261229_essential_fixes.sql
    └── functions/
        └── send-push/
            ├── .npmrc
            ├── deno.json
            └── index.ts
```

## 2. หน้าที่หลักของแต่ละไฟล์ (1 บรรทัด/ไฟล์)

- `index.html`: หน้า HTML หลัก โหลด Tailwind CDN, favicon และ mount React ที่ `#root`
- `package.json`: กำหนด scripts (`dev`, `build`, `preview`) และ dependencies (React 18, Vite 5, Supabase JS, OneSignal, Lucide)
- `public/OneSignalSDKWorker.js`: Service Worker หลักสำหรับรับ Push Notification จาก OneSignal v16
- `public/OneSignalSDKUpdaterWorker.js`: Service Worker สำหรับอัปเดต OneSignal SDK v16
- `src/main.jsx`: Entry point ของ React ที่ render `App` เข้าสู่ `#root`
- `src/lib/supabase.ts`: สร้าง Supabase client กลาง (`supabase`, `verifyAuthClient`), ค่าคงที่ env/OneSignal และ `PUBLIC_PROFILE_COLUMNS`
- `src/App.tsx`: ตัวควบคุมหน้าหลัก, initialize OneSignal/Supabase Auth และสลับหน้าตาม session และ `viewMode`
- `src/PeanutLogo.tsx`: แสดงโลโก้และไอคอน SVG ของแอป Peanuts KU KPS
- `src/PeanutsLanding.tsx`: หน้าแนะนำแอป กฎข้อบังคับ และปุ่มไปล็อกอินหรือห้องแชทสาธารณะ
- `src/AuthOTP.tsx`: ฟอร์มเข้าสู่ระบบด้วย Email OTP (รองรับ `@ku.th` และอีเมลทั่วไป)
- `src/PublicChat.tsx`: ห้องแชทสาธารณะแบบเรียลไทม์ไม่ต้องล็อกอิน รองรับข้อความและอัดเสียง
- `src/PeanutsMain.tsx`: แอปหลัก 3 แท็บ (Discover ปัดการ์ด, Matches แชทคู่แมทช์, Profile จัดการโปรไฟล์/ยืนยัน `@ku.th`/บล็อก/รายงาน/Unmatch/ลบบัญชี)
- `supabase/config.toml`: ตั้งค่า Supabase Edge Function `send-push` (`verify_jwt = true`)
- `supabase/migrations/20261229_essential_fixes.sql`: SQL migration สำหรับตาราง `passes`, คอลัมน์ `is_super_like`/`is_read`, trigger ป้องกันปลอม `is_verified` และสิทธิ์ลบ `likes`
- `supabase/functions/send-push/deno.json`: import map ของ Deno สำหรับ Edge Function `send-push`
- `supabase/functions/send-push/index.ts`: Edge Function ส่ง Web Push Notification ผ่าน OneSignal REST API

## 3. Component / Function / API / Database หลักของแต่ละไฟล์

- **`src/lib/supabase.ts`**
  - Exports: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ONESIGNAL_APP_ID`, `PUBLIC_PROFILE_COLUMNS`, `supabase`, `verifyAuthClient`

- **`src/App.tsx`**
  - Re-exports: `supabase`; Default export: `App`
  - Functions: `saveOneSignalSubscription`
  - Auth/SDK: `OneSignal.init`, `OneSignal.Notifications.requestPermission`, `OneSignal.User.PushSubscription` (`change` listener), `supabase.auth.getSession`, `supabase.auth.onAuthStateChange`
  - DB: `profiles` (UPDATE `onesignal_id`)

- **`src/PeanutLogo.tsx`**
  - Exports: `PeanutIcon`, `default PeanutLogo`

- **`src/PeanutsLanding.tsx`**
  - Exports: `default PeanutsLanding` (props: `onAccept`, `onOpenPublicChat`)

- **`src/AuthOTP.tsx`**
  - Exports: `default AuthOTP` (props: `onBack`)
  - Functions: `showToast`, `handleSendOtp`, `handleVerifyOtp`
  - Auth: `supabase.auth.signInWithOtp`, `supabase.auth.verifyOtp` (type: `email`)

- **`src/PublicChat.tsx`**
  - Exports: `default PublicChat` (props: `onBack`)
  - Functions: `fetchMessages`, `handleJoin`, `handleSendMessage`, `getAudioConfig`, `startRecording`, `stopRecording`, `uploadAndSendAudio`
  - DB & Realtime: `public_chat_messages` (SELECT, INSERT, channel `public_chat_realtime`)
  - Storage: bucket `audio-messages` (`upload`, `getPublicUrl`)

- **`src/PeanutsMain.tsx`**
  - Exports: `default PeanutsMain` (props: `session`, `onOpenPublicChat`)
  - Local Components: `VerifiedBadge` (รองรับ `verified` true/false → `KU Verified` / `non verified`)
  - Constants: `KU_FACULTIES`
  - Functions (Auth/Push/Verify): `handleTogglePushNotification`, `sendPushToDevice`, `playNotificationSound`, `showVerifyToastMsg`, `handleVerifyKuEmail`, `handleConfirmVerifyOtp`
  - Functions (Profile/Safety): `getProfilePhotos`, `extractStoragePath`, `handleOpenProfileDetail`, `fetchBlockedUsers`, `handleReportUser`, `handleBlockUser`, `handleUnblockUser`, `handleUnmatchUser`, `handleDeleteAccount`, `loadMyProfile`, `convertToJpeg`, `handlePhotoUpload`, `handleRemovePhoto`, `handleSaveProfile`
  - Functions (Discover/Matches/Swipe): `fetchDiscoverProfiles`, `fetchMatches`, `triggerSwipe`, `handleLike`, `onLikeClick`, `onPassClick`, `onRewindClick`, `handleResetPasses`, `handleCardTouchStart`, `handleCardTouchMove`, `handleCardTouchEnd`
  - Functions (Chat/Media/Local State): `getLastReadMap`, `markChatAsRead`, `getLocalPassedIds`, `addLocalPassedId`, `removeLocalPassedId`, `handleOpenChat`, `fetchMessages`, `handleSendMessage`, `handleUnsendMessage`, `getAudioConfig`, `startRecording`, `stopRecording`, `uploadAndSendAudio`, `handleChatImageUpload`
  - DB Tables & Channels:
    - `profiles`: SELECT (`PUBLIC_PROFILE_COLUMNS` สำหรับผู้อื่น), INSERT, UPDATE, DELETE
    - `likes`: SELECT, INSERT (`is_super_like` + fallback), DELETE (Unmatch/Delete Account)
    - `passes`: SELECT, INSERT, DELETE (จำคนที่กดข้าม + fallback `localStorage`)
    - `messages`: SELECT, INSERT, DELETE, Realtime channels `global_messages_<userId>`, `match_chat_<activeChatId>`
    - `blocks`: SELECT, INSERT, DELETE
    - `reports`: INSERT
  - Storage Buckets: `avatars` (รูปโปรไฟล์และรูปในแชท), `audio-messages` (ข้อความเสียงในแชท)
  - API / Edge Function: `supabase.functions.invoke('send-push')`, `OneSignal.login`, `OneSignal.User.PushSubscription` (`optIn`/`optOut`), `supabase.auth.signOut`

- **`supabase/functions/send-push/index.ts`**
  - Runtime: Deno `serve` + `supabaseAdmin` (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`)
  - DB: `profiles` (SELECT `onesignal_id` by `targetUserId`)
  - External API: `POST https://onesignal.com/api/v1/notifications` (env: `ONESIGNAL_APP_ID`, `ONESIGNAL_REST_KEY`)
