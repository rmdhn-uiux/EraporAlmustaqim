# Panduan Deploy E-Rapor Al Mustaqim ke VPS Linux (Jalur 2B — Docker)

Panduan ini menyiapkan E-Rapor agar aktif **24 jam online** lengkap dengan fitur **Download PDF F4** (via Chromium + font Carlito/Calibri & Arab), **Word (.docx)**, **Excel**, dan **database SQLite persisten** beserta data 143 santri Anda.

## 1. Spesifikasi VPS Minimal
- OS: **Ubuntu 22.04 / 24.04** atau **Debian 12**
- RAM: **Minimal 1 GB** (disarankan **2 GB** agar cetak PDF massal 1 kelas lancar)
- Storage: **20 GB SSD**

## 2. Instal Docker di VPS
Masuk ke VPS lewat SSH, lalu jalankan:
```bash
sudo apt update && sudo apt install -y git curl
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker
```

## 3. Clone Proyek & Siapkan `.env`
```bash
git clone https://github.com/rmdhn-uiux/EraporAlmustaqim.git
cd EraporAlmustaqim
cp .env.example .env
```
Buat `JWT_SECRET` acak dan simpan di `.env`:
```bash
openssl rand -hex 32
nano .env
```
Pastikan `JWT_SECRET` diisi hasil acak di atas. Jika belum pakai domain HTTPS, biarkan `COOKIE_SECURE="false"`.
> **Penting:** Biarkan `PASSWORD_ENC_KEY` sesuai kunci PC lokal (default `al-mustaqim-erapor-secret-key-2026` jika `.env` lokal belum pernah diganti) agar password 6 Wali Kelas dari `dev.db` tetap bisa dibaca Admin TU di menu `/users`.

## 4. Salin Database Data Santri dari PC Lokal ke VPS
Dari **PowerShell di PC Windows ini**, unggah file `prisma/dev.db` (berisi 143 santri, 6 wali kelas, dan seluruh nilai) ke folder `data/` di VPS:
```powershell
ssh user@IP_VPS "mkdir -p ~/EraporAlmustaqim/data"
scp "C:\Users\Anton\.gemini\antigravity\scratch\e-rapor-pesantren\prisma\dev.db" user@IP_VPS:~/EraporAlmustaqim/data/dev.db
```

## 5. Jalankan Aplikasi
Di VPS:
```bash
cd ~/EraporAlmustaqim
docker compose up -d --build
docker compose logs -f erapor
```
Aplikasi kini bisa diakses di `http://IP_VPS:3000`.

## 6. Pasang Domain & HTTPS Gratis (Caddy)
Jika sudah punya domain (misal `rapor.almustaqim.sch.id`) yang diarahkan (A record) ke `IP_VPS`:
```bash
sudo apt install -y caddy
sudo tee /etc/caddy/Caddyfile << 'EOF'
rapor.almustaqim.sch.id {
    reverse_proxy localhost:3000
}
EOF
sudo systemctl reload caddy
```
Setelah HTTPS aktif, ubah `COOKIE_SECURE="true"` di `.env`, lalu opsional ubah port di `docker-compose.yml` menjadi `"127.0.0.1:3000:3000"` agar trafik wajib lewat HTTPS Caddy, lalu restart container:
```bash
docker compose up -d
```

## 7. Backup Harian Database Otomatis
Instal `sqlite3` di VPS (`sudo apt install -y sqlite3`), lalu tambahkan cron job (`crontab -e`) menggunakan perintah `.backup` agar aman dari korup saat database sedang dipakai:
```cron
0 2 * * * mkdir -p $HOME/backups && sqlite3 $HOME/EraporAlmustaqim/data/dev.db ".backup '$HOME/backups/dev-$(date +\%F).db'"
```

## 8. Cara Update Aplikasi di Masa Depan
```bash
cd ~/EraporAlmustaqim
git pull origin main
docker compose up -d --build
```
Data di folder `./data/dev.db` **tetap aman** karena berada di volume terpisah.
