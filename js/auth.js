// Login, akses, dan penyimpanan Firestore.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
  sendEmailVerification, verifyBeforeUpdateEmail, updatePassword, reauthenticateWithCredential, EmailAuthProvider,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  getFirestore, doc, collection, getDoc, setDoc, onSnapshot, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const $ = (id) => document.getElementById(id);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
if (location.hostname === 'localhost' && new URLSearchParams(location.search).has('emulator')) {
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
}
auth.languageCode = 'id';
const fs = getFirestore(app);
const ROOT = 'cabang/utama/';

const ERR = {
  'auth/invalid-credential': 'Email atau kata sandi salah.',
  'auth/wrong-password': 'Kata sandi salah.',
  'auth/user-not-found': 'Email atau kata sandi salah.',
  'auth/invalid-email': 'Format email tidak valid.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',
  'auth/weak-password': 'Kata sandi baru terlalu lemah.',
  'auth/email-already-in-use': 'Email itu sudah dipakai akun lain.',
  'auth/network-request-failed': 'Tidak ada koneksi internet.',
  'auth/operation-not-allowed': 'Login email belum diaktifkan di Firebase Console.',
  'auth/unauthorized-domain': 'Domain ini belum diizinkan di Firebase Authentication.',
};
const text = (e) => ERR[e?.code] || `Gagal: ${e?.code || e?.message || 'tidak diketahui'}`;
const say = (t) => { $('lg-msg').textContent = t; };
const info = (t) => { $('lg-info').textContent = t; };

function showLogin() {
  $('lg-form').hidden = false; $('lg-verify').hidden = true;
  info('Masuk untuk membuka data cabang.');
}
function showVerify(user) {
  $('lg-form').hidden = true; $('lg-verify').hidden = false; $('lg-uid').textContent = user.uid;
  $('lg-send').hidden = user.emailVerified; $('lg-check').textContent = user.emailVerified ? 'Coba lagi' : 'Saya sudah verifikasi';
  info(user.emailVerified ? `${user.email} belum diberi akses. Minta admin menambahkan UID di bawah ke koleksi members.`
    : `Verifikasi ${user.email} dulu untuk membuka data.`);
}

// Pemilik (email di firestore.rules, sudah terverifikasi) otomatis didaftarkan sebagai anggota.
async function hasAccess(user) {
  const ref = doc(fs, 'members', user.uid);
  if ((await getDoc(ref)).exists()) return true;
  if (!user.emailVerified) return false;
  try { await setDoc(ref, { email: user.email, dibuat: serverTimestamp() }); return true; } catch (e) {
    if (e.code === 'permission-denied') return false;
    throw e;
  }
}

let opened = false;
async function enter(user) {
  if (opened) return;
  try {
    if (!(await hasAccess(user))) { showVerify(user); return; }
  } catch (e) {
    showVerify(user);
    say(e.code === 'permission-denied' ? 'Aturan Firestore belum dipasang. Jalankan deploy firestore:rules.' : text(e));
    return;
  }
  opened = true;
  $('login').hidden = true; $('app').hidden = false;
  account(user);
  window.KC_OPEN({
    doc: (p) => ({ set: (d) => setDoc(doc(fs, ROOT + p), d) }),
    collection: (c) => ({ onSnapshot: (next, err) => onSnapshot(collection(fs, ROOT + c), { includeMetadataChanges: true }, next, err) }),
  });
}

onAuthStateChanged(auth, (user) => {
  if (user) { info('Membuka data…'); $('lg-form').hidden = true; enter(user); } else if (opened) location.reload(); else showLogin();
});

$('lg-form').addEventListener('submit', async (ev) => {
  ev.preventDefault(); say(''); $('lg-go').disabled = true;
  try { await signInWithEmailAndPassword(auth, $('lg-email').value.trim(), $('lg-pass').value); } catch (e) { say(text(e)); }
  $('lg-pass').value = ''; $('lg-go').disabled = false;
});
$('lg-reset').addEventListener('click', async () => {
  const email = $('lg-email').value.trim();
  if (!email) { say('Isi email dulu, lalu tekan lagi.'); return; }
  try { await sendPasswordResetEmail(auth, email); say('Jika email terdaftar, tautan ganti kata sandi sudah dikirim.'); } catch (e) { say(text(e)); }
});
$('lg-send').addEventListener('click', async () => {
  try { await sendEmailVerification(auth.currentUser); say('Email verifikasi terkirim. Buka tautannya, lalu tekan “Saya sudah verifikasi”.'); } catch (e) { say(text(e)); }
});
$('lg-check').addEventListener('click', async () => {
  say('');
  try {
    await auth.currentUser.reload(); await auth.currentUser.getIdToken(true);
    if (!auth.currentUser.emailVerified) say('Email belum terverifikasi.');
    await enter(auth.currentUser);
  } catch (e) { say(text(e)); }
});
$('lg-out').addEventListener('click', async () => { await signOut(auth); say(''); });

// Panel akun di tab Data
function account(user) {
  $('acct').innerHTML = `<div class="stackv" style="gap:24px;margin-top:20px"><div class="row sp"><h2>Akun</h2><button class="btn" id="ac-out">Keluar</button></div>
  <p>Masuk sebagai <b id="ac-now"></b></p><div class="two">
  <form id="ac-mail"><h3>Ganti email</h3><label class="fl" for="ac-new">Email baru<input type="email" id="ac-new" autocomplete="email" required></label><label class="fl" for="ac-p1">Kata sandi sekarang<input type="password" id="ac-p1" autocomplete="current-password" required></label><button class="btn main">Kirim tautan konfirmasi</button></form>
  <form id="ac-pass"><h3>Ganti kata sandi</h3><label class="fl" for="ac-p2">Kata sandi sekarang<input type="password" id="ac-p2" autocomplete="current-password" required></label><label class="fl" for="ac-p3">Kata sandi baru, minimal 10 karakter<input type="password" id="ac-p3" autocomplete="new-password" minlength="10" required></label><label class="fl" for="ac-p4">Ulangi kata sandi baru<input type="password" id="ac-p4" autocomplete="new-password" minlength="10" required></label><button class="btn main">Simpan kata sandi</button></form></div><p id="ac-msg" role="status"></p></div>`;
  $('ac-now').textContent = user.email;
  const tell = (t) => { $('ac-msg').textContent = t; };
  const again = (pass) => reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, pass));
  $('ac-out').addEventListener('click', () => signOut(auth));
  $('ac-mail').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const baru = $('ac-new').value.trim();
    try {
      await again($('ac-p1').value); await verifyBeforeUpdateEmail(user, baru);
      ev.target.reset(); tell(`Tautan konfirmasi dikirim ke ${baru}. Email berubah setelah tautan dibuka, lalu masuk lagi dengan email baru.`);
    } catch (e) { tell(text(e)); }
  });
  $('ac-pass').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if ($('ac-p3').value !== $('ac-p4').value) { tell('Kata sandi baru tidak sama.'); return; }
    try { await again($('ac-p2').value); await updatePassword(user, $('ac-p3').value); ev.target.reset(); tell('Kata sandi sudah diganti.'); } catch (e) { tell(text(e)); }
  });
}
