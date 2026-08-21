# Roblox Activity Tracker

ระบบเก็บประวัติการเล่น Roblox แบบง่าย:
Roblox client -> Node.js API -> SQLite -> Dashboard

## 1. ติดตั้ง

ต้องมี Node.js ก่อน จากนั้นเปิด terminal ในโฟลเดอร์นี้:

```bash
npm install
```

## 2. ตั้ง API key

ตั้ง environment variable:

Windows PowerShell:
```powershell
$env:TRACKER_API_KEY="รหัสลับของมึง"
npm start
```

Linux/macOS:
```bash
TRACKER_API_KEY="รหัสลับของมึง" npm start
```

ถ้าไม่ตั้ง จะใช้ `change-me` ซึ่งไม่ควรใช้บนเซิร์ฟเวอร์จริง

## 3. เปิดเว็บ

เข้า:
http://localhost:3000

## 4. ตั้งค่า Roblox script

เปิด `roblox_tracker.lua`

เปลี่ยน:

```lua
local API_URL = "https://YOUR-DOMAIN.com"
local API_KEY = "CHANGE_THIS_KEY"
```

ให้ตรงกับ API ของมึง

หมายเหตุ:
สคริปต์ตัวอย่างนี้ใช้ HTTP request function ที่ environment ของผู้ใช้รองรับ เนื่องจาก LocalScript ปกติของ Roblox ไม่ได้เปิดช่องให้ส่ง HTTP ไปยัง arbitrary external server โดยตรง

## 5. Security

อย่าเอา Supabase service key หรือ database password ไปไว้ใน Roblox script

ระบบตัวอย่างใช้ API key สำหรับ MVP เท่านั้น หากเอาไปเปิดสาธารณะจริง ควรเพิ่มระบบ login / token ที่ผูกกับบัญชีของผู้ใช้ และ rate limit
