# Source-to-Sink: game kartu polutan laut (web, 3–5 pemain)

Game kartu edukatif **kooperatif** online tentang jalur masuk dan penyebaran polutan laut:
3–5 pemain menjadi satu tim Penjaga Laut melawan Bot Krisis yang membuka kartu pencemaran.
Kelompok 8, Oseanografi Lingkungan (T1), FITB ITB.

- **Main:** buka `index.html` (lewat GitHub Pages), isi nama, lalu **Buat Room** dan bagikan kodenya. Bisa juga **Latihan vs Bot**.
- **Aturan:** `rulebook.html` (versi PDF: `Rulebook_Source-to-Sink.pdf`), dan poster 2 halaman di `poster/` (sampul + aturan, siap cetak A4).

## Cara kerja online
Tidak perlu server sendiri. HP pembuat room menjadi *host* yang menjalankan aturan, dan semua pesan lewat broker MQTT publik
(EMQX, HiveMQ, atau Mosquitto) melalui WebSocket. Angka terakhir di kode room menandai broker yang dipakai.
Host jangan me-refresh halaman selama permainan berlangsung.

## Struktur
| File | Isi |
|---|---|
| `engine.js` | Mesin aturan murni: 47 kartu (Dek Krisis, Dek Penjaga, Dampak, Peran), fase krisis/cegat/aksi, bot. Semua angka aturan ada di `RULES`. |
| `net.js` | Host/klien lewat MQTT, Bot Krisis, timer giliran (90 dtk), cegat (15 dtk), jeda ~4 dtk antarkartu krisis. |
| `ui.js`, `style.css`, `index.html` | Tampilan untuk HP. |
| `sfx.js` | Efek suara yang disintesis WebAudio (tanpa berkas audio), bisa dibisukan. |
| `rulebook.html` | Panduan lengkap (tabel kartu dibuat otomatis dari `engine.js`). |
| `vendor/mqtt.min.js` | Pustaka MQTT.js 5.18.0. |
| `test/` | Unit test, simulasi balancing, dan server uji lokal. |

## Pengembangan
```bash
npm install
node test/engine.test.js      # unit test aturan
node test/sim.js 3000         # simulasi balancing (persentase laut kolaps, dll.)
node test/serve.js 8080       # server lokal + broker; buka http://localhost:8080/?broker=ws://localhost:8080/mqtt
```
