// =========================================================
// FIREBASE AUTH & CLOUD FIRESTORE SERVICE (ES MODULE)
// =========================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail,
    updateProfile
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    writeBatch
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

let app = null;
let auth = null;
let db = null;
let configured = false;
let currentUser = null;
let currentProfile = null;
let unsubs = [];
let risksUnsub = null;

function clearAllListeners() {
    unsubs.forEach(fn => { try { fn(); } catch (e) {} });
    unsubs = [];
    if (risksUnsub) {
        try { risksUnsub(); } catch (e) {}
        risksUnsub = null;
    }
}

function nowIso() {
    return new Date().toISOString();
}

function sanitizeRiskPayload(r, uid) {
    const allowedEff = ['Yes', 'Partial', 'No', 'N/A'];
    const eff = allowedEff.includes(r.controlEffective) ? r.controlEffective : 'Yes';
    return {
        id: Number(r.id) || 1,
        owner: String(r.owner || '').slice(0, 1000),
        category: String(r.category || '(1) ข้อมูลสารสนเทศ').slice(0, 120),
        name: String(r.name || 'ไม่ระบุชื่อความเสี่ยง').slice(0, 400),
        threat: String(r.threat || '').slice(0, 250),
        scenario: String(r.scenario || '').slice(0, 4000),
        rootCause: Array.isArray(r.rootCause) ? r.rootCause.slice(0, 10) : [],
        systems: Array.isArray(r.systems) ? r.systems.slice(0, 100) : [],
        riskUniverse: Array.isArray(r.riskUniverse) ? r.riskUniverse.slice(0, 50) : [],
        cia: Array.isArray(r.cia) ? r.cia.slice(0, 5) : ['C'],
        inherent: r.inherent || { impact: null, likelihood: null, level: '' },
        existingControls: String(r.existingControls || '').slice(0, 8000),
        controlEffective: eff,
        current: r.current || { impact: null, likelihood: null, level: '' },
        mitigationPlan: String(r.mitigationPlan || '').slice(0, 4000),
        mitigationOwner: String(r.mitigationOwner || '').slice(0, 1000),
        mitigationTimeline: String(r.mitigationTimeline || '').slice(0, 200),
        residual: r.residual || { impact: null, likelihood: null, level: '' },
        updatedAt: nowIso(),
        updatedBy: uid
    };
}

function sanitizeRiskTemplatePayload(tpl, uid, isCreate = false) {
    const allowedEff = ['Yes', 'Partial', 'No', 'N/A'];
    const base = {
        id: String(tpl.id),
        title: String(tpl.title || 'Untitled Template').slice(0, 200),
        desc: String(tpl.desc || '').slice(0, 400),
        name: String(tpl.name || tpl.title || 'ไม่ระบุชื่อความเสี่ยง').slice(0, 400),
        category: String(tpl.category || '(1) ข้อมูลสารสนเทศ').slice(0, 120),
        threat: String(tpl.threat || '').slice(0, 250),
        scenario: String(tpl.scenario || '').slice(0, 4000),
        owner: String(tpl.owner || '').slice(0, 1000),
        rootCause: Array.isArray(tpl.rootCause) ? tpl.rootCause.slice(0, 10) : [],
        cia: Array.isArray(tpl.cia) ? tpl.cia.slice(0, 5) : ['C'],
        systems: Array.isArray(tpl.systems) ? tpl.systems.slice(0, 100) : [],
        riskUniverse: Array.isArray(tpl.riskUniverse) ? tpl.riskUniverse.slice(0, 50) : [],
        existingControls: String(tpl.existingControls || '').slice(0, 8000),
        controlEffective: allowedEff.includes(tpl.controlEffective) ? tpl.controlEffective : 'Yes',
        inherent: tpl.inherent || { impact: 4, likelihood: 4 },
        current: tpl.current || { impact: 3, likelihood: 2 },
        residual: tpl.residual || { impact: null, likelihood: null },
        mitigationPlan: String(tpl.mitigationPlan || '').slice(0, 4000),
        mitigationOwner: String(tpl.mitigationOwner || '').slice(0, 1000),
        mitigationTimeline: String(tpl.mitigationTimeline || '').slice(0, 200),
        updatedAt: nowIso(),
        updatedBy: uid
    };
    if (isCreate) base.createdBy = uid;
    return base;
}

function sanitizeReportTemplatePayload(rpt, uid, isCreate = false) {
    const allowedFilters = ['ALL', 'HIGH_PLUS', 'VERY_HIGH', 'WITH_MITIGATION'];
    const allowedOrient = ['landscape', 'portrait'];
    const cols = Array.isArray(rpt.columns) && rpt.columns.length > 0 ? rpt.columns.slice(0, 30) : ['id', 'name'];
    const base = {
        id: String(rpt.id),
        name: String(rpt.name || 'Report Template').slice(0, 200),
        title: String(rpt.title || 'รายงานผลการประเมินความเสี่ยงด้าน IT').slice(0, 300),
        subtitle: String(rpt.subtitle || '').slice(0, 400),
        footer: String(rpt.footer || '').slice(0, 300),
        filter: allowedFilters.includes(rpt.filter) ? rpt.filter : 'ALL',
        orientation: allowedOrient.includes(rpt.orientation) ? rpt.orientation : 'landscape',
        columns: cols,
        updatedAt: nowIso(),
        updatedBy: uid
    };
    if (isCreate) base.createdBy = uid;
    return base;
}

function initFirebase() {
    configured = isFirebaseConfigured();
    if (!configured) {
        return { configured: false };
    }
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    return { configured: true };
}

async function ensureUserProfile(user, extra = {}) {
    const ref = doc(db, "users", user.uid);
    const snap = await getDoc(ref);
    const ts = nowIso();
    if (!snap.exists()) {
        const profile = {
            uid: user.uid,
            email: user.email || "",
            displayName: (extra.displayName || user.displayName || (user.email ? user.email.split("@")[0] : "user")).slice(0, 120),
            dept: (extra.dept || "ฝ่ายรักษาความมั่นคงปลอดภัยเทคโนโลยีสารสนเทศ").slice(0, 160),
            role: "risk_owner",
            createdAt: ts,
            updatedAt: ts
        };
        await setDoc(ref, profile);
        currentProfile = profile;
        return profile;
    }
    currentProfile = snap.data();
    return currentProfile;
}

async function seedInitialDataIfEmpty(uid, defaults) {
    // 1. Seed Master Catalogs if missing
    const catRef = doc(db, "catalogs", "master");
    const catSnap = await getDoc(catRef);
    if (!catSnap.exists()) {
        await setDoc(catRef, {
            systems: defaults.catalogs.systems.slice(0, 200),
            owners: defaults.catalogs.owners.slice(0, 100),
            mitOwners: defaults.catalogs.mitOwners.slice(0, 150),
            universe: defaults.catalogs.universe.slice(0, 100),
            updatedAt: nowIso(),
            updatedBy: uid
        });
    }

    // 2. Seed default pack & 30 risks if no packs exist
    const packsSnap = await getDocs(collection(db, "packs"));
    if (packsSnap.empty) {
        const packId = "default-30";
        const defaultRisks = defaults.risks || [];
        await setDoc(doc(db, "packs", packId), {
            id: packId,
            name: "IT_RCSA_30_ความเสี่ยงแรก",
            subtitle: "ชีต: 2. การประเมินความเสี่ยง (No. 1–30)",
            riskCount: defaultRisks.length,
            isDefault: true,
            createdBy: uid,
            updatedBy: uid,
            updatedAt: nowIso()
        });
        const batch = writeBatch(db);
        defaultRisks.forEach(r => {
            const ref = doc(db, "packs", packId, "risks", String(r.id));
            batch.set(ref, sanitizeRiskPayload(r, uid));
        });
        await batch.commit();
    }

    // 3. Seed Risk Templates if empty
    const rtSnap = await getDocs(collection(db, "riskTemplates"));
    if (rtSnap.empty) {
        const batch = writeBatch(db);
        (defaults.riskTemplates || []).forEach(tpl => {
            const ref = doc(db, "riskTemplates", String(tpl.id));
            batch.set(ref, sanitizeRiskTemplatePayload(tpl, uid, true));
        });
        await batch.commit();
    }

    // 4. Seed Report Templates if empty
    const rpSnap = await getDocs(collection(db, "reportTemplates"));
    if (rpSnap.empty) {
        const batch = writeBatch(db);
        (defaults.reportTemplates || []).forEach(rpt => {
            const ref = doc(db, "reportTemplates", String(rpt.id));
            batch.set(ref, sanitizeReportTemplatePayload(rpt, uid, true));
        });
        await batch.commit();
    }
}

function subscribePackRisks(packId, onUpdate, onErr) {
    if (risksUnsub) {
        try { risksUnsub(); } catch (e) {}
        risksUnsub = null;
    }
    if (!packId || !db) return;
    risksUnsub = onSnapshot(
        collection(db, "packs", packId, "risks"),
        (snap) => {
            const items = [];
            snap.forEach(d => items.push(d.data()));
            items.sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));
            onUpdate(items);
        },
        (err) => {
            console.error("Firestore risks listener error:", err);
            if (onErr) onErr(err);
        }
    );
}

function subscribeSharedData(handlers) {
    clearAllListeners();
    if (!db) return;

    unsubs.push(onSnapshot(
        doc(db, "catalogs", "master"),
        (snap) => { if (snap.exists() && handlers.onCatalogs) handlers.onCatalogs(snap.data()); },
        (err) => console.error("Catalog listener error:", err)
    ));

    unsubs.push(onSnapshot(
        collection(db, "packs"),
        (snap) => {
            const list = [];
            snap.forEach(d => list.push(d.data()));
            list.sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
            if (handlers.onPacks) handlers.onPacks(list);
        },
        (err) => console.error("Packs listener error:", err)
    ));

    unsubs.push(onSnapshot(
        collection(db, "riskTemplates"),
        (snap) => {
            const list = [];
            snap.forEach(d => list.push(d.data()));
            list.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
            if (handlers.onRiskTemplates) handlers.onRiskTemplates(list);
        },
        (err) => console.error("RiskTemplates listener error:", err)
    ));

    unsubs.push(onSnapshot(
        collection(db, "reportTemplates"),
        (snap) => {
            const list = [];
            snap.forEach(d => list.push(d.data()));
            list.sort((a, b) => String(a.id || '').localeCompare(String(b.id || '')));
            if (handlers.onReportTemplates) handlers.onReportTemplates(list);
        },
        (err) => console.error("ReportTemplates listener error:", err)
    ));
}

async function saveRisk(packId, riskObj) {
    if (!db || !currentUser) return;
    const uid = currentUser.uid;
    await setDoc(doc(db, "packs", packId, "risks", String(riskObj.id)), sanitizeRiskPayload(riskObj, uid));
}

async function updatePackMeta(packId, patch) {
    if (!db || !currentUser) return;
    const uid = currentUser.uid;
    const payload = {
        updatedBy: uid,
        updatedAt: nowIso()
    };
    if (patch.name !== undefined) payload.name = String(patch.name).slice(0, 160);
    if (patch.subtitle !== undefined) payload.subtitle = String(patch.subtitle).slice(0, 300);
    if (patch.riskCount !== undefined) payload.riskCount = Math.max(0, Math.floor(Number(patch.riskCount) || 0));
    await updateDoc(doc(db, "packs", packId), payload);
}

async function createPackWithRisks(packMeta, riskList) {
    if (!db || !currentUser) return;
    const uid = currentUser.uid;
    const packId = String(packMeta.id);
    const packRef = doc(db, "packs", packId);
    const existing = await getDoc(packRef);
    const basePack = {
        id: packId,
        name: String(packMeta.name).slice(0, 160),
        subtitle: String(packMeta.subtitle || '').slice(0, 300),
        riskCount: Array.isArray(riskList) ? riskList.length : 0,
        isDefault: existing.exists() ? Boolean(existing.data().isDefault) : Boolean(packMeta.isDefault),
        createdBy: existing.exists() && existing.data().createdBy ? String(existing.data().createdBy) : uid,
        updatedBy: uid,
        updatedAt: nowIso()
    };
    await setDoc(packRef, basePack);
    if (Array.isArray(riskList) && riskList.length > 0) {
        const chunkSize = 400;
        for (let i = 0; i < riskList.length; i += chunkSize) {
            const batch = writeBatch(db);
            riskList.slice(i, i + chunkSize).forEach(r => {
                batch.set(doc(db, "packs", packId, "risks", String(r.id)), sanitizeRiskPayload(r, uid));
            });
            await batch.commit();
        }
    }
}

async function deletePackDoc(packId) {
    if (!db || !currentUser) return;
    await deleteDoc(doc(db, "packs", packId));
}

async function saveCatalogs(catalogsObj) {
    if (!db || !currentUser) return;
    await setDoc(doc(db, "catalogs", "master"), {
        systems: (catalogsObj.systems || []).slice(0, 200),
        owners: (catalogsObj.owners || []).slice(0, 100),
        mitOwners: (catalogsObj.mitOwners || []).slice(0, 150),
        universe: (catalogsObj.universe || []).slice(0, 100),
        updatedAt: nowIso(),
        updatedBy: currentUser.uid
    });
}

async function saveRiskTemplateDoc(tpl, isCreate = false) {
    if (!db || !currentUser) return;
    const ref = doc(db, "riskTemplates", String(tpl.id));
    if (isCreate) {
        await setDoc(ref, sanitizeRiskTemplatePayload(tpl, currentUser.uid, true));
    } else {
        const existing = await getDoc(ref);
        const payload = sanitizeRiskTemplatePayload(tpl, currentUser.uid, !existing.exists());
        if (existing.exists() && existing.data().createdBy) {
            payload.createdBy = existing.data().createdBy;
        }
        await setDoc(ref, payload);
    }
}

async function deleteRiskTemplateDoc(id) {
    if (!db || !currentUser) return;
    await deleteDoc(doc(db, "riskTemplates", String(id)));
}

async function saveReportTemplateDoc(rpt, isCreate = false) {
    if (!db || !currentUser) return;
    const ref = doc(db, "reportTemplates", String(rpt.id));
    if (isCreate) {
        await setDoc(ref, sanitizeReportTemplatePayload(rpt, currentUser.uid, true));
    } else {
        const existing = await getDoc(ref);
        const payload = sanitizeReportTemplatePayload(rpt, currentUser.uid, !existing.exists());
        if (existing.exists() && existing.data().createdBy) {
            payload.createdBy = existing.data().createdBy;
        }
        await setDoc(ref, payload);
    }
}

async function deleteReportTemplateDoc(id) {
    if (!db || !currentUser) return;
    await deleteDoc(doc(db, "reportTemplates", String(id)));
}

async function replacePackRisks(packId, riskList) {
    if (!db || !currentUser) return;
    const uid = currentUser.uid;
    const chunkSize = 400;
    for (let i = 0; i < riskList.length; i += chunkSize) {
        const batch = writeBatch(db);
        riskList.slice(i, i + chunkSize).forEach(r => {
            batch.set(doc(db, "packs", packId, "risks", String(r.id)), sanitizeRiskPayload(r, uid));
        });
        await batch.commit();
    }
    await updatePackMeta(packId, { riskCount: riskList.length });
}

window.RCSA_CLOUD = {
    initFirebase,
    isConfigured: () => configured,
    getUser: () => currentUser,
    getProfile: () => currentProfile,
    onAuthChange: (cb) => onAuthStateChanged(auth, async (user) => {
        currentUser = user;
        if (user) {
            try {
                const profile = await ensureUserProfile(user);
                cb(user, profile);
            } catch (err) {
                console.error("ensureUserProfile failed:", err);
                cb(user, null, err);
            }
        } else {
            currentProfile = null;
            clearAllListeners();
            cb(null, null);
        }
    }),
    loginWithEmail: async (email, password) => {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const profile = await ensureUserProfile(cred.user);
        return { user: cred.user, profile };
    },
    signupWithEmail: async (email, password, dept) => {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const displayName = email.split("@")[0];
        try { await updateProfile(cred.user, { displayName }); } catch (e) {}
        const profile = await ensureUserProfile(cred.user, { displayName, dept });
        return { user: cred.user, profile };
    },
    resetPassword: async (email) => {
        await sendPasswordResetEmail(auth, email);
    },
    logout: async () => {
        clearAllListeners();
        await signOut(auth);
    },
    seedInitialDataIfEmpty,
    subscribeSharedData,
    subscribePackRisks,
    saveRisk,
    updatePackMeta,
    createPackWithRisks,
    deletePackDoc,
    replacePackRisks,
    saveCatalogs,
    saveRiskTemplateDoc,
    deleteRiskTemplateDoc,
    saveReportTemplateDoc,
    deleteReportTemplateDoc
};

window.dispatchEvent(new CustomEvent('rcsa-cloud-ready', { detail: { configured: initFirebase().configured } }));
