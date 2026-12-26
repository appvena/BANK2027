# Rencana Bisnis Cabang 2027

Aplikasi web statis (HTML, CSS, JavaScript) dengan login Firebase Authentication dan data di Cloud Firestore. Tidak perlu proses build.

## 1. Siapkan Firebase Console (sekali)

Buka proyek `bank2027-c3f43` di https://console.firebase.google.com

1. **Authentication > Sign-in method**: aktifkan **Email/Password**.
2. **Authentication > Users > Add user**: isi `bank2027@gmail.com` dan kata sandi sementara yang kuat.
3. **Authentication > Settings > User actions**: matikan pendaftaran akun baru (*Enable create*). Ini penting karena login tidak memakai verifikasi email.
4. **Firestore Database > Create database**: pilih *production mode*. Lokasi terdekat: `asia-southeast2` (Jakarta). Lokasi tidak bisa diubah lagi.

## 2. Deploy pertama dari komputer

Perlu Node.js. Jalankan di folder ini:

```
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules,hosting
```

Alamat aplikasi: https://bank2027-c3f43.web.app

Jangan lewati `firestore:rules`. Tanpa aturan ini data tidak bisa dibuka.

## 3. Masuk pertama kali

1. Buka alamat aplikasi, lalu masuk dengan email dan kata sandi dari langkah 1. Tidak ada verifikasi email.
2. Di tab **Data**, pilih `Data awal KC Aceh.json` pada **Pulihkan dari cadangan JSON**.
3. Di bagian **Akun** pada tab yang sama, ganti kata sandi sementara. Email juga bisa diganti di sini; Firebase mengirim tautan konfirmasi ke email baru.

Akun `bank2027@gmail.com` yang pertama masuk dicatat sebagai pemilik tetap (`sistem/pemilik`). Karena itu, buat akunnya di Console **sebelum** deploy, dan segera masuk setelah deploy.

## Memakai aplikasi

1. **Tim dan staf**: masukkan nama staf dan divisinya. Target divisi dibagi rata otomatis.
2. **Catat realisasi**: pilih staf, isi jumlah prospek, jumlah closing, dan hasil per produk dalam Rp juta, lalu simpan.
3. **Closing harian**: sore hari, cek siapa yang belum lapor, tutup hari, lalu salin laporan ke WhatsApp.
4. **Realisasi bulanan**: isi PBT, COF, NPF, dan angka resmi. Isian manual mengalahkan angka otomatis.

## 4. GitHub dan deploy otomatis

Buat repositori **private** di GitHub, lalu:

```
git init -b main
git add .
git commit -m "Rencana bisnis cabang 2027"
git remote add origin https://github.com/NAMA/REPO.git
git push -u origin main
firebase init hosting:github
```

Perintah terakhir membuat kunci deploy dan menyimpannya sebagai secret di GitHub. Jawab **No** untuk build script, dan **Yes** untuk deploy saat merge ke `main`. Berkas workflow yang ada boleh ditimpa. Deploy pertama sebelum secret ada akan gagal; itu wajar.

Setelah itu, setiap push ke `main` memperbarui aplikasi. Perubahan `firestore.rules` tetap perlu `firebase deploy --only firestore:rules`.

## Menambah pengguna

1. Authentication > Users > Add user, lalu salin **User UID**.
2. Firestore > koleksi `members` > Add document, dengan Document ID = UID tersebut dan field `email`.

Semua anggota bisa membaca dan mengubah seluruh data cabang.

## Catatan keamanan

- `apiKey` di `public/js/firebase-config.js` memang terlihat di browser. Pelindung datanya adalah login dan `firestore.rules`.
- Angka baseline dan target tidak ada di kode. Jangan commit berkas `Data awal` atau `Cadangan` (sudah masuk `.gitignore`).
- Bobot scorecard dan asumsi awal ada di `public/js/app.js`, sehingga bisa dibaca siapa pun yang membuka alamat aplikasi.
- Jangan simpan nama nasabah, NIK, atau nomor rekening di catatan.
- Pastikan kantor pusat mengizinkan data kinerja cabang disimpan di layanan cloud ini.

## Struktur

```
public/index.html            halaman dan form login
public/css/style.css         tampilan
public/js/app.js             perhitungan dan fitur
public/js/auth.js            login, akun, dan Firestore
public/js/firebase-config.js konfigurasi proyek
firestore.rules              aturan akses
firebase.json, .firebaserc   pengaturan deploy
```
