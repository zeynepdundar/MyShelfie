-- Kullanıcının hangi istemciden kaydolduğu, nereden geldiği ve platform bazında son aktiflik.
-- Yalnızca boş (nullable) sütun ekler; mevcut satırlara dokunmaz.
ALTER TABLE "users" ADD COLUMN "signupPlatform" TEXT,
ADD COLUMN "signupSource" TEXT,
ADD COLUMN "lastWebAt" TIMESTAMP(3),
ADD COLUMN "lastIosAt" TIMESTAMP(3),
ADD COLUMN "lastAndroidAt" TIMESTAMP(3);
