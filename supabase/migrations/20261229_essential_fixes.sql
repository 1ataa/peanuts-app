-- Peanuts KU KPS: Essential fixes & security migration
-- รันไฟล์นี้ใน Supabase Dashboard > SQL Editor

-- 1. ตาราง passes สำหรับจำคนที่ผู้ใช้กดข้าม (Pass)
CREATE TABLE IF NOT EXISTS public.passes (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  passed_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, passed_user_id)
);

ALTER TABLE public.passes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "passes_select_own" ON public.passes;
CREATE POLICY "passes_select_own" ON public.passes
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "passes_insert_own" ON public.passes;
CREATE POLICY "passes_insert_own" ON public.passes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "passes_delete_own" ON public.passes;
CREATE POLICY "passes_delete_own" ON public.passes
  FOR DELETE USING (auth.uid() = user_id);

-- 2. เพิ่มคอลัมน์ is_super_like บนตาราง likes
ALTER TABLE public.likes
  ADD COLUMN IF NOT EXISTS is_super_like BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. เพิ่มคอลัมน์ is_read บนตาราง messages (รองรับ unread ข้ามอุปกรณ์)
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT FALSE;

-- 4. ล็อกสิทธิ์แก้ is_verified / ku_email ฝั่ง client (ป้องกันปลอม KU Verified)
-- หมายเหตุ: หากยังใช้การ verify OTP จาก client อยู่ ให้ deploy Edge Function สำหรับ verify @ku.th เพิ่มในภายหลัง
-- ก่อนจะเปิด trigger ด้านล่างอย่างเคร่งครัด หรือปรับ trigger ให้เช็กตาม flow ของคุณ
CREATE OR REPLACE FUNCTION public.protect_profile_verification()
RETURNS TRIGGER AS $$
BEGIN
  -- อนุญาตเฉพาะ service_role หรือกรณีที่อีเมลบัญชีหลักลงท้ายด้วย @ku.th
  IF current_setting('request.jwt.claim.role', true) <> 'service_role' THEN
    IF NEW.is_verified IS DISTINCT FROM OLD.is_verified OR NEW.ku_email IS DISTINCT FROM OLD.ku_email THEN
      IF NOT (
        COALESCE(NEW.ku_email, '') ILIKE '%@ku.th'
        AND auth.jwt() ->> 'email' ILIKE '%@ku.th'
      ) THEN
        RAISE EXCEPTION 'Only verified @ku.th flow or service_role may modify verification status';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_profile_verification ON public.profiles;
CREATE TRIGGER trg_protect_profile_verification
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_verification();

-- 5. สิทธิ์ลบ likes ของตัวเอง (สำหรับปุ่ม Unmatch)
DROP POLICY IF EXISTS "likes_delete_own" ON public.likes;
CREATE POLICY "likes_delete_own" ON public.likes
  FOR DELETE USING (auth.uid() = user_id);
