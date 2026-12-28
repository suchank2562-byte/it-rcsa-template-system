# คู่มือการติดตั้งและเปิดใช้งาน IT RCSA Portal (Firebase)

โปรเจกต์นี้เชื่อมต่อ **Firebase Authentication (Email/Password)** + **Cloud Firestore (Real-time Multi-User)** + **Firebase Hosting** โดยคง UI และ Template เดิมของ `it_it_rcsa_multi_select_tag_chips_ui.html` ครบ 100%

## โครงสร้างไฟล์
- `public/index.html` — หน้าเว็บหลัก (ดีไซน์ต้นฉบับ + หน้า **จัดการ Template** + เชื่อม Firebase Real-time)
- `public/firebase-config.js` — ไฟล์ตั้งค่าคีย์เชื่อม Firebase Web App
- `public/firebase-service.js` — โมดูลเชื่อม Firebase Auth และ Cloud Firestore
- `firestore.rules` — กฎความปลอดภัยของฐานข้อมูล Cloud Firestore
- `firestore.indexes.json` — index manifest สำหรับ Firestore
- `firebase.json` — ค่าคอนฟิก Firebase Hosting, Firestore และ Auth

---

## ขั้นตอนเปิดใช้งานจริง (4 ขั้นตอน)

### 1. สร้าง Firebase Project
1. เข้า [Firebase Console](https://console.firebase.google.com/) และกด **Add project**
2. เพิ่ม **Web App** (`</>`) และคัดลอกค่า `firebaseConfig`
3. เปิดใช้งาน **Authentication → Sign-in method → Email/Password**
4. เปิดใช้งาน **Firestore Database → Create database** (แนะนำเลือก region `asia-southeast1` สิงคโปร์ หรือ `asia-southeast3` กรุงเทพฯ ถ้ามี)

### 2. ใส่ค่า Config ลงใน `public/firebase-config.js`
เปิดไฟล์ [firebase-config.js](file:///D:/IT%20RCSA%20Project/public/firebase-config.js) แล้วแทนที่ค่า `REPLACE_WITH_...` ด้วยค่าจากข้อ 1

### 3. Deploy กฎความปลอดภัยและเว็บไซต์ขึ้น Firebase Hosting
ติดตั้ง Node.js (LTS) บนเครื่อง แล้วเปิด Terminal ในโฟลเดอร์ `D:\IT RCSA Project` รันคำสั่ง:

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use --add
npx -y firebase-tools@latest deploy --only firestore:rules,firestore:indexes,hosting
```

### 4. เริ่มใช้งานจริง
1. เปิด URL ของ Firebase Hosting ที่ได้จากการ Deploy
2. กด **Signup** สร้างบัญชีแรก (อีเมล + หน่วยงาน + รหัสผ่าน 6 ตัวขึ้นไป)
3. เมื่อเข้าสู่ระบบครั้งแรก ระบบจะ **สร้างข้อมูลเริ่มต้นให้อัตโนมัติ** ลง Cloud Firestore:
   - Pack `default-30` พร้อมรายการความเสี่ยงมาตรฐานครบ 30 ข้อ
   - `catalogs/master` (22 ระบบงาน, 7 หน่วยงาน, 10 ผู้รับผิดชอบแผน, 10 ด้าน Risk Universe)
   - Risk Templates มาตรฐาน 5 ชุด
   - Report Templates มาตรฐาน 3 ชุด
4. ผู้ใช้งานคนอื่นๆ ที่สมัครและเข้าสู่ระบบจะเห็นข้อมูล **อัปเดตตรงกันแบบ Real-time** ทันที

---

## หมายเหตุสำคัญด้านความปลอดภัย (Production Hardening)
- ไฟล์ `firestore.rules` อนุญาตให้ผู้ใช้ที่เข้าสู่ระบบคนแรกสร้างข้อมูลเริ่มต้น (`seed`) และทำงานร่วมกันได้ทันที
- เมื่อใช้งานจริงในองค์กร แนะนำให้ตั้งค่าผู้ใช้ที่เป็นผู้ดูแลระบบใน Firestore Console: เปลี่ยนฟิลด์ `role` ใน `users/{uid}` จาก `"risk_owner"` เป็น `"admin"` (client ไม่สามารถแก้ไข `role` ของตัวเองได้)
- หากต้องการทดสอบบนเครื่องก่อนใส่คีย์จริง สามารถเปิดไฟล์ [index.html](file:///D:/IT%20RCSA%20Project/public/index.html) ได้ทันที ระบบจะทำงานในโหมด **Local Demo** (`admin_rcsa / 123456`) ให้อัตโนมัติ
- หากต้องการรันทดสอบในโหมด Firebase จริงบนเครื่องให้ใช้:
  ```bash
  npx -y firebase-tools@latest emulators:start --only hosting,auth,firestore
  ```
  (และตั้ง `USE_FIREBASE_EMULATOR = true` ใน `public/firebase-config.js`)
