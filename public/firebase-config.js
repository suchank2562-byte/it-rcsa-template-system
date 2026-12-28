// =========================================================
// FIREBASE CONFIGURATION (IT RCSA PORTAL)
// =========================================================
// นำค่าจาก Firebase Console > Project Settings > Your apps (Web App)
// มาแทนที่ค่า REPLACE_WITH_... ด้านล่างเพื่อเปิดใช้งาน
// Firebase Auth + Cloud Firestore แบบ Real-time
//
// หากยังไม่กรอกค่า ระบบจะทำงานในโหมด Local Demo ชั่วคราวโดยอัตโนมัติ
// (ข้อมูลเก็บใน localStorage และล็อกอินด้วย admin_rcsa / 123456 ได้)
export const firebaseConfig = {
    apiKey: "REPLACE_WITH_API_KEY",
    authDomain: "REPLACE_WITH_PROJECT_ID.firebaseapp.com",
    projectId: "REPLACE_WITH_PROJECT_ID",
    storageBucket: "REPLACE_WITH_PROJECT_ID.firebasestorage.app",
    messagingSenderId: "REPLACE_WITH_MESSAGING_SENDER_ID",
    appId: "REPLACE_WITH_APP_ID"
};

export function isFirebaseConfigured() {
    return Boolean(
        firebaseConfig &&
        firebaseConfig.apiKey &&
        firebaseConfig.projectId &&
        !String(firebaseConfig.apiKey).startsWith("REPLACE_WITH_") &&
        !String(firebaseConfig.projectId).startsWith("REPLACE_WITH_")
    );
}
