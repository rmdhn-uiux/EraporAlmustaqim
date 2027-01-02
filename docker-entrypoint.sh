#!/bin/sh
set -e

mkdir -p /app/data

# Sinkronisasi skema SQLite tanpa menghapus data yang sudah ada
npx prisma db push --skip-generate

exec npx next start -p "${PORT:-3000}" -H 0.0.0.0
