#!/usr/bin/env bash
# Sao luu database MySQL cua repair-ticket-system.
#
#   scripts/backup.sh                chay tay
#   (cron)                           xem README, muc "Backup va khoi phuc"
#
# Bien moi truong tuy chon:
#   BACKUP_DIR     thu muc luu file backup (mac dinh: <du an>/backups)
#   KEEP_DAYS      so ngay giu lai file cu (mac dinh: 7)
#   BACKUP_PREFIX  tien to ten file (mac dinh: repairdesk)
set -Eeuo pipefail
umask 077   # file backup chua du lieu khach va ma bam mat khau: chi chu so huu doc duoc

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
KEEP_DAYS="${KEEP_DAYS:-7}"
PREFIX="${BACKUP_PREFIX:-repairdesk}"

log() { echo "$(date -u +'%Y-%m-%d %H:%M:%S UTC') [backup] $*"; }

# Neu mot lenh that bai, noi ro lenh nao, o dong nao, thay vi thoat im lang
on_error() { log "LOI: lenh that bai (ma thoat $1) tai dong $2: $BASH_COMMAND" >&2; }
trap 'on_error $? $LINENO' ERR

cd "$PROJECT_DIR"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

STAMP="$(date -u +%Y%m%d-%H%M%S)"
FINAL="$BACKUP_DIR/${PREFIX}-${STAMP}.sql.gz"
PARTIAL="${FINAL}.partial"

# Neu co loi giua chung, xoa file dang ghi do de khong bi nham la backup hop le
trap 'rm -f "$PARTIAL"' EXIT

log "Bat dau sao luu"

# Kiem tra truoc: lenh docker compose co chay duoc khong.
# Khong dung 'command -v docker': tren WSL, khi chua bat tich hop Docker Desktop thi van co
# mot file 'docker' gia chi de in huong dan, nen lenh do van bao la co.
if ! docker compose version >/dev/null 2>&1; then
  log "LOI: khong chay duoc 'docker compose'."
  log "Neu dang dung WSL: mo Docker Desktop, vao Settings > Resources > WSL integration, bat cho distro cua ban, bam Apply."
  log "Dam bao Docker Desktop dang chay, roi thu lai."
  exit 1
fi

# Kiem tra truoc: container db co chay va dang nhap root duoc khong
# (khong dung 'mysqladmin ping' vi lenh do van bao thanh cong khi sai mat khau)
if ! check_out="$(docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot -e "SELECT 1"' 2>&1)"; then
  log "LOI: khong ket noi duoc database trong container db."
  log "Chi tiet: $check_out"
  log "Kiem tra: 'docker compose ps' (db phai healthy). Neu bao Access denied, DB_ROOT_PASSWORD trong .env khong khop voi luc tao volume."
  exit 1
fi

# mysqldump chay trong container db. Mat khau lay tu bien moi truong cua chinh container,
# nen khong xuat hien tren dong lenh hay trong file cua may chu.
# --single-transaction: dump nhat quan ma khong khoa bang.
docker compose exec -T db sh -c \
  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump -uroot --single-transaction --hex-blob --routines --triggers --default-character-set=utf8mb4 "$MYSQL_DATABASE"' \
  | gzip > "$PARTIAL"

# Kiem tra file vua tao truoc khi coi la backup hop le
gzip -t "$PARTIAL"

last_line="$(gzip -dc "$PARTIAL" | tail -n 1)"
if [[ "$last_line" != "-- Dump completed"* ]]; then
  log "LOI: file backup khong ket thuc dung (dump bi cat giua chung)"
  exit 1
fi

tables="$(gzip -dc "$PARTIAL" | grep '^CREATE TABLE' || true)"
required=(users tickets ticket_history)
if gzip -dc "$PARTIAL" | grep -i 'mediumblob' >/dev/null; then required+=(quotes); fi
for t in "${required[@]}"; do
  if [[ "$tables" != *"\`$t\`"* ]]; then
    log "LOI: khong thay bang $t trong file backup"
    exit 1
  fi
done

mv "$PARTIAL" "$FINAL"
size="$(du -h "$FINAL" | cut -f1)"
log "Xong: $FINAL ($size)"

# Xoa backup cu hon KEEP_DAYS ngay
removed="$(find "$BACKUP_DIR" -maxdepth 1 -name "${PREFIX}-*.sql.gz" -mtime +"$KEEP_DAYS" -print -delete | wc -l)"
kept="$(find "$BACKUP_DIR" -maxdepth 1 -name "${PREFIX}-*.sql.gz" | wc -l)"
log "Da xoa $removed file cu hon $KEEP_DAYS ngay, con $kept file"