
**App: https://awanswangd.github.io/LARP-Land-A-Rocket-Professionally/**

# LARP: Land A Rocket "Professionally" (Planet Head: Rocket Landing)

Tugas Besar **STM IF25-40305**: Aplikasi Filter Interaktif.

Wajahmu berubah menjadi planet berbentuk Bulan (atau Mars) yang ikut bergerak dan miring mengikuti kepala.
Di puncak planet ada *landing pad*. Sebuah roket jatuh dari atas layar, dan kamu mengendalikannya
dengan **suara** (dorongan ke atas) dan **telapak tangan** (kiri/kanan) untuk mendarat dengan mulus di atas kepalamu.
Hasilnya bisa direkam sebagai video bersuara langsung dari browser.

> Semua pemrosesan berjalan di browser (client-side). Tidak ada video, foto, atau suara yang dikirim ke server.

---

## Anggota & pembagian tugas

| Nama | NIM | GitHub | Bagian yang dikerjakan |
| --- | --- | --- | --- |
| M. Hafizurrahman Akbar | 123140123 | [@awanswangd](https://github.com/awanswangd) | **Planet maker**: setup proyek (Vite) & deploy, deteksi wajah (FaceLandmarker), planet low-poly di kepala + landing pad (`headPlanet.js`), scene Three.js, perekam video (`recorder.js`), pengukuran FPS & latensi (`metrics.js`) |
| Jordy Anugrah Akbar | 123140141 | [@jordyakbar1](https://github.com/jordyakbar1) | **Roket**: model roket low-poly (`rocket.js`), fisika roket (`rocketPhysics.js`), kontrol keyboard cadangan (`debugControls.js`), efek suara booster |
| M. Gymnastiar Syahputra | 123140135 | [@Evooolvee](https://github.com/Evooolvee) | **Kontrol**: kontrol dorongan dari volume mikrofon (`voiceControl.js`), kontrol kiri-kanan dari telapak tangan (`handTracker.js`, `handControl.js`) |

---

## Cara pakai

1. Buka URL aplikasi di **Google Chrome / Edge** (disarankan), lalu klik **Start camera**.
2. Izinkan akses **kamera** dan **mikrofon**. Tunggu beberapa detik sampai model wajah dan tangan selesai dimuat.
3. Hadapkan wajah ke kamera. Wajahmu menjadi planet, lalu roket muncul dari atas.
4. Kendalikan roket, lalu mendaratlah dengan pelan di atas landing pad oranye dan pertahankan **3 detik** sampai lingkaran hijau penuh (jaga kepala tetap tegak, miring kurang dari 20°).

| Kontrol | Fungsi |
| --- | --- |
| Bersuara / meniup ke mikrofon | Dorongan roket ke atas (makin keras, makin kuat) |
| Geser telapak tangan ke kiri / kanan | Roket bergerak ke kiri / kanan (tangan di tengah = roket diam) |
| `R` atau tombol **Coba lagi / Main lagi** | Luncurkan roket lagi (posisi awal acak), juga dari layar "Misi gagal" dan "Pendaratan sukses" |
| `M` | Ganti planet Bulan / Mars |
| `Q` atau tombol **Record** | Mulai / berhenti merekam (file video terunduh otomatis) |
| `L` | Cetak statistik FPS & latensi ke console |
| `Space`, `←`, `→` | Kontrol keyboard cadangan untuk uji coba |

Tips: pakai **headphone** (suara booster dari speaker bisa terdengar mikrofon dan ikut mendorong roket),
ruangan cukup terang, dan jarak ±50-100 cm dari kamera.

## Cara menjalankan lokal

Butuh **Node.js 20.19+ atau 22.12+** dan **Git**.

```bash
git clone https://github.com/awanswangd/LARP-Land-A-Rocket-Professionally.git
cd LARP-Land-A-Rocket-Professionally
npm install
npm run dev
```

Buka alamat yang tampil di terminal (biasanya `http://localhost:5173`). Kamera & mikrofon hanya bisa dipakai di
`localhost` atau HTTPS. Build produksi: `npm run build` (hasil di folder `dist/`).

<!-- TODO: instruksi ini wajib sudah dicoba di laptop anggota lain. Centang di sini kalau sudah: [ ] dicoba di laptop anggota lain -->

---

## Tabel efek dan pemicu

| Efek | Jenis | Pemicu | Modul |
| --- | --- | --- | --- |
| Wajah menjadi planet Bulan/Mars (ikut posisi, ukuran, kemiringan kepala) | Visual berbasis **landmark wajah** | Wajah terdeteksi, lalu posisi dan pose kepala | `headPlanet.js`, `tracker.js` |
| Landing pad di puncak planet, ikut miring bersama kepala | Visual berbasis **landmark wajah** | Kemiringan kepala (roll) | `headPlanet.js` |
| Roket naik melawan gravitasi + api roket yang membesar | Berbasis **audio** (volume suara) | Volume mikrofon di atas ambang noise | `voiceControl.js`, `rocketPhysics.js`, `rocket.js` |
| Suara booster yang makin keras dan tinggi mengikuti suara | Efek **audio** | Level suara pemain | `thrusterSound.js` |
| Roket bergeser kiri/kanan | Berbasis **landmark tangan** (gestur) | Posisi telapak tangan terhadap tengah layar | `handTracker.js`, `handControl.js` |
| Roket mendarat di pad, atau meledak | Gameplay | Kecepatan sentuh vs batas aman, posisi terhadap pad/planet | `rocketPhysics.js` |
| Ledakan low-poly (bola api, serpihan, asap), getar layar, dan suara ledakan | Visual + **audio** | Roket jatuh terlalu keras, menabrak planet, atau jatuh keluar layar | `explosion.js`, `explosionSound.js` |
| Panah penunjuk posisi roket saat roket di luar layar | Visual | Roket berada di atas atau di samping layar (mis. saat peluncuran) | `offscreenIndicator.js` |
| Layar "Misi gagal" dengan tombol coba lagi | Antarmuka | Roket meledak (muncul setelah ±1 detik) | `retryScreen.js` |
| Lingkaran progres hijau + bunyi bip tiap detik | Visual + **audio** | Roket berada di zona pendaratan aman (di atas pad, pelan, kepala miring < 20°) | `landingTimer.js`, `landingRing.js`, `landingSounds.js` |
| Hujan konfeti, fanfare, dan layar "Pendaratan sukses" | Visual + **audio** + antarmuka | Bertahan 3 detik berturut-turut di zona aman | `confetti.js`, `landingSounds.js`, `victoryScreen.js` |
| Rekam video bersuara | Fitur rekam | Tombol Record / tombol `Q` | `recorder.js` |

Efek yang dipicu gestur / suara (bukan tombol): dorongan roket (suara), gerak kiri-kanan (tangan), dan planet (wajah).

---

## Rancangan Pipeline

```mermaid
flowchart TD
  CAM["Webcam"] --> FACE["FaceLandmarker: 478 titik + pose kepala"]
  CAM --> HAND["HandLandmarker: titik telapak"]
  MIC["Mikrofon"] --> VOICE["voiceControl: RMS, noise floor, smoothing"]

  FACE --> PLANET["headPlanet: posisi, ukuran, kemiringan, landing pad"]
  HAND --> HC["handControl: deadzone, geser target X"]
  HC -->|setTargetX| PHYS["rocketPhysics: gravitasi, thrust, tabrakan"]
  VOICE -->|setThrust| PHYS
  VOICE --> SND["thrusterSound: volume dan pitch ikut suara"]
  PLANET -->|pad + planet| PHYS

  PHYS --> ROCKET["rocket: model low-poly + api"]
  PLANET --> SCENE["Scene Three.js"]
  ROCKET --> SCENE
  SCENE --> SCREEN["Layar (dicerminkan)"]
  SCENE --> REC["recorder: canvas gabungan + suara mic menjadi video"]
  MIC --> REC
```

**Alasan rancangan** <!-- TODO: tiap anggota baca dan sesuaikan dengan kata-kata sendiri; saat showcase setiap anggota ditanya soal pipeline -->

- **Semua di browser (MediaPipe Tasks Vision + Three.js + Web Audio).** Tidak perlu server, bisa dibuka siapa saja lewat URL HTTPS, dan data kamera/mikrofon tidak keluar dari perangkat.
- **Deteksi dan render dipisah.** Kamera hanya ±15-30 FPS, sedangkan layar bisa 60+ FPS. Deteksi hanya jalan saat ada frame kamera baru, sedangkan roket dan animasi tetap digambar tiap refresh layar supaya gerakannya mulus.
- **Frame rate render dibatasi 60 FPS** (`MAX_RENDER_FPS` di `main.js`). Layar 120 Hz tidak perlu menggambar ulang 120 kali per detik; GPU yang sama dipakai model wajah dan tangan MediaPipe, jadi menghemat render memberi ruang bagi deteksi.
- **Scene memakai koordinat video (kamera ortografik).** Titik landmark bisa dipakai langsung tanpa konversi, sehingga planet pas menutupi kepala. Tampilan di-mirror lewat CSS, jadi tangan di kiri layar menggerakkan roket ke kiri layar.
- **Pose kepala dari matriks transformasi MediaPipe.** Planet dan landing pad ikut miring; sudut roll dipakai sebagai syarat pendaratan.
- **Smoothing di semua input.** Landmark wajah, posisi tangan, dan level suara dihaluskan (lerp / attack-release) agar tidak bergetar. Deteksi tangan dijalankan tiap ±70 ms saja supaya FPS tidak turun.
- **Suara dipakai sebagai level, bukan sebagai kata.** Volume (RMS) dikurangi *noise floor*, lalu dinormalkan 0-1 menjadi dorongan. Auto-gain dan noise suppression dimatikan agar tiupan tetap terbaca.
- **Perekaman lewat canvas gabungan.** `MediaRecorder` hanya bisa merekam satu canvas, jadi video kamera dan lapisan 3D digabung ke satu canvas lalu direkam bersama audio mikrofon.
- **Gaya low-poly (planet 320 segitiga, roket 3D dari bentuk dasar ±240 segitiga dengan flat shading).** Ringan untuk GPU laptop biasa sehingga FPS terjaga.

---

## Struktur proyek

```text
index.html                    Layout, tombol Start/Record, overlay
src/
  main.js                     Titik masuk: kamera/mic, loop utama, HUD
  metrics.js                  Hitung FPS, waktu inferensi, latensi
  recorder.js                 Rekam canvas gabungan + mic
  vision/
    tracker.js                FaceLandmarker (wajah + pose kepala)
    handTracker.js            HandLandmarker (posisi telapak)
  graphics/
    scene3D.js                Scene, kamera ortografik, lampu
    headPlanet.js             Planet low-poly + landing pad
    rocket.js                 Roket 3D low-poly + api
    explosion.js              Ledakan low-poly (bola api, serpihan, asap)
    offscreenIndicator.js     Panah penunjuk roket di luar layar
    landingRing.js            Lingkaran progres timer pendaratan
    confetti.js               Hujan konfeti saat menang
  game/
    rocketPhysics.js          Gravitasi, thrust, gerak X, pendaratan/tabrakan
    spawn.js                  Posisi awal roket acak
    landingTimer.js           Timer 3 detik di zona aman (aturan menang)
    voiceControl.js           Volume mic menjadi level dorongan
    handControl.js            Posisi tangan menjadi gerak kiri-kanan
    debugControls.js          Kontrol keyboard cadangan
  audio/
    thrusterSound.js          Suara booster mengikuti level suara
    explosionSound.js         Suara ledakan (Web Audio, tanpa file)
    landingSounds.js          Bip hitung mundur + fanfare kemenangan (Web Audio)
  ui/
    retryScreen.js            Layar "Misi gagal" + tombol coba lagi
    victoryScreen.js          Layar "Pendaratan sukses" + tombol main lagi
  assets/rocket-booster.mp3   Efek suara booster
.github/workflows/deploy.yml  Build + deploy ke GitHub Pages
```

---

## FPS dan latensi

Definisi (diukur otomatis oleh `metrics.js`, tekan `L` untuk mencetak ringkasan):

- **Render FPS**: seberapa sering layar digambar ulang.
- **Detect FPS**: seberapa sering model wajah berjalan (dibatasi FPS kamera).
- **Inferensi**: waktu yang dipakai model wajah per frame.
- **Latensi**: dari frame ditangkap kamera sampai frame itu selesai digambar (belum termasuk jeda layar). 30 sampel pertama diabaikan (pemanasan model).

<!-- TODO: ukur ulang dengan versi final (tekan L setelah ±30 detik pemakaian normal), isi dua baris tebal. Target tugas: >= 15 FPS. -->

<!-- TODO: isi hasil uji: cahaya redup, jarak dekat/jauh, lebih dari satu orang, tangan keluar frame -->

---

## Status fitur

- [x] Planet low-poly mengikuti wajah, dengan landing pad yang ikut miring
- [x] Roket low-poly dengan api, fisika gravitasi dan dorongan, posisi awal acak
- [x] Kontrol dorongan dengan suara dan kiri-kanan dengan telapak tangan
- [x] Suara booster yang mengikuti level suara
- [x] Pendaratan mulus / tabrakan (roket mendarat dan ikut kepala, atau hilang saat jatuh terlalu keras)
- [x] Rekam video bersuara, FPS & latensi di layar
- [x] Deploy HTTPS lewat GitHub Pages
- [x] Efek ledakan saat roket jatuh terlalu keras, menabrak planet, atau keluar layar
- [x] Panah penunjuk roket saat berada di luar layar
- [x] Layar "Misi gagal" dengan tombol coba lagi
- [x] Timer pendaratan 3 detik dengan lingkaran progres, layar menang, konfeti, dan suara kemenangan


## Keterbatasan

- FPS deteksi dibatasi webcam (±15 FPS pada perangkat uji); kamera dengan 30 FPS akan terasa lebih responsif.
- Hanya satu wajah dan satu tangan yang dilacak.
- Suara booster dari speaker dapat tertangkap mikrofon dan ikut menaikkan dorongan; gunakan headphone.
- Level suara dipengaruhi mikrofon dan kebisingan ruangan; ambang *noise floor* ada di `voiceControl.js`.
- Chrome / Edge disarankan. Perekaman menghasilkan `.webm` (Safari menghasilkan `.mp4`); file `.webm` kadang tidak punya bilah geser di beberapa pemutar.
- Efek suara booster belum ikut masuk ke rekaman kecuali terdengar oleh mikrofon.

---

## Logbook mingguan

Disusun dari riwayat commit di repo (`git log`). Satu baris = satu sesi kerja anggota.

| Minggu | Tanggal | Anggota | Kegiatan | Commit |
| --- | --- | --- | --- | --- |
| P13 | 25 Nov | Hafiz Akbar | Setup proyek Vite + workflow deploy GitHub Pages, deteksi wajah (FaceLandmarker), planet 3D di kepala, scene Three.js, perekam video, pengukur FPS/latensi | `dd7b055` |
| P14 | 2 Des | Jordy Anugrah Akbar | Model roket, fisika roket (gravitasi, thrust, pendaratan/tabrakan), kontrol keyboard sederhana | `ff3ce7e` |
| P14 | 2 Des | M. Gymnastiar Syahputra | Kontrol dorongan roket dari volume mikrofon (`voiceControl.js`) | `4da77ab` |
| P15 | 9 Des | M. Gymnastiar Syahputra | Kontrol gerak kiri-kanan roket dari posisi telapak tangan (`handTracker.js`, `handControl.js`) | `864d1e6` |
| P15 | 10 Des | Jordy Anugrah Akbar | Efek suara booster roket, penyesuaian kontrol suara, perbarui deskripsi kontrol | `2117e56` |
| P15 | 10 Des | Hafiz Akbar | Posisi awal roket acak (`spawn.js`), suara booster mengikuti level suara (`thrusterSound.js`), README awal | `cbbdcd6`, `e5b835e` |
| P15 | 10 Des | M. Gymnastiar Syahputra | Perbaikan username GitHub di README | `06bf626`, `ced6c3e` |
| P16 | 17 Des | M. Gymnastiar Syahputra | Panah penunjuk posisi roket saat di luar layar (`offscreenIndicator.js`) | `57a32f7` |
| P16 | 17 Des | Jordy Anugrah Akbar | Animasi ledakan low-poly dan suara ledakan (`explosion.js`, `explosionSound.js`) | `d9563e4` |
| P16 | 17 Des | Hafiz Akbar | Layar "Misi gagal" + tombol coba lagi, roket 3D low-poly, kontrol luncur ulang (R) dan rekam (Q), update README | `c3c3000`, `6fdeb91`, `4ac722d` |
| P16 | 17 Des | Hafiz Akbar | Timer pendaratan 3 detik, lingkaran progres, konfeti, suara kemenangan, layar "Pendaratan sukses", batas render 60 FPS + waktu per tahap di HUD | `ca33fae` |
| P16 | 17 Des | Hafiz Akbar | Pengukuran FPS kamera di HUD, permintaan kamera 30 FPS, batas render dilepas | `eadeb08`, `4756953` |


## Bagian yang dibantu AI

Pemakaian AI diperbolehkan untuk menulis kode; ide dan rancangan pipeline berasal dari kelompok.
Kami memakai **Claude (Anthropic)** sebagai asisten untuk bagian berikut, dan setiap anggota paham dan dapat menjelaskan bagiannya:

| Bagian | Bantuan AI |
| --- | --- |
| `headPlanet.js`, `scene3D.js`, `tracker.js` (planet low-poly, pose kepala, landing pad) | Draf kode dan penjelasan; parameter disetel sendiri |
| `recorder.js`, `metrics.js` (rekam canvas + mic, FPS/latensi) | Draf kode dan penjelasan |
| `rocket.js`, `rocketPhysics.js`, `debugControls.js` | Draf kode awal dibuat dengan bantuan AI, lalu dipakai dan disetel kelompok |
| `spawn.js`, `thrusterSound.js` | Draf kode dengan bantuan AI |
| `explosion.js`, `explosionSound.js`, `offscreenIndicator.js`, `retryScreen.js` | Draf kode dengan bantuan AI |
| `landingTimer.js`, `landingRing.js`, `confetti.js`, `landingSounds.js`, `victoryScreen.js` | Draf kode dengan bantuan AI |
| `.github/workflows/deploy.yml`, panduan deploy | Dibuat dengan bantuan AI |
| `voiceControl.js`, `handTracker.js`, `handControl.js` | Draf kode dengan bantuan AI |
| README ini | Draf awal dengan bantuan AI, lalu diperiksa dan diedit kelompok |

## Sumber aset dan lisensi

| Aset | Sumber |
| --- | --- |
| `src/assets/rocket-booster.mp3` |  |
| Model MediaPipe (face_landmarker, hand_landmarker) | Google MediaPipe, Apache-2.0 |
| MediaPipe Tasks Vision `1.2.3` | Google, Apache-2.0 |
| Three.js `0.187.0` | MIT |
| Vite `8.3.8` | MIT |

Planet dan roket dibuat prosedural (tanpa tekstur atau model eksternal).

## Privasi

Video kamera dan audio mikrofon diproses sepenuhnya di browser pengguna dan tidak diunggah atau disimpan di server.
Rekaman hanya dibuat saat pengguna menekan Record dan langsung diunduh ke perangkat sendiri.
Aplikasi hanya memuat pustaka dan model MediaPipe dari CDN (jsDelivr dan Google Storage).