# IT RCSA Template System

ระบบบริหารจัดการและประเมินความเสี่ยงด้านเทคโนโลยีสารสนเทศ (IT Risk & Control Self-Assessment)

## โครงสร้างหลัก
- `public/index.html` — หน้าเว็บหลักสำหรับ Deploy (ดีไซน์ต้นฉบับ + หน้าจัดการ Template + เชื่อม Firebase Auth/Firestore)
- `it_rcsa_template_system.html` — ไฟล์ต้นฉบับแบบ Standalone (ซิงก์ตรงกับ `public/index.html`)
- `public/firebase-config.js` / `public/firebase-service.js` — โมดูลเชื่อม Firebase Auth & Cloud Firestore
- `firestore.rules` / `firestore.indexes.json` / `firebase.json` — คอนฟิก Firebase
- `.github/workflows/deploy-pages.yml` — Auto-Deploy ขึ้น GitHub Pages เมื่อ push เข้า `main`
- `vercel.json` / `netlify.toml` — รองรับการเชื่อมต่อ Auto-Deploy บน Vercel หรือ Netlify

## IT Risk Owner Catalog (ครบ 10 หน่วยงาน)
1. ฝ่ายรักษาความมั่นคงปลอดภัยเทคโนโลยีสารสนเทศ
2. ฝ่ายวิศวกรรมระบบสารสนเทศ
3. ฝ่ายพัฒนาระบบสนับสนุนสารสนเทศ
4. ฝ่ายพัฒนาธุรกิจดิจิทัล
5. ฝ่ายพัฒนาระบบธนาคาร
6. ฝ่ายกำกับการปฏิบัติงาน
7. ฝ่ายพิธีการสินเชื่อ
8. ฝ่ายบริหารระบบธนาคาร (SIBS)
9. ฝ่ายพัฒนาระบบสารสนเทศ (None-SIBS)
10. ฝ่ายพัฒนาธุรกิจดิจิทัล (Mobile)

## Auto-Deploy Workflow
- ทุกครั้งที่มีการอัปเดตโค้ดเข้าสู่ branch `main` ระบบ GitHub Actions จะ Build และ Deploy โฟลเดอร์ `public/` ขึ้น GitHub Pages โดยอัตโนมัติ
