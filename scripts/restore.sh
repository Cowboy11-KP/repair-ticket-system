#!/usr/bin/env bash
# Khoi phuc database tu file backup.
#
#   scripts/restore.sh <file.sql.gz>          THU khoi phuc vao database tam "restore_test",
#                                             khong dong vao du lieu that, roi so sanh so dong
#   scripts/restore.sh <file.sql.gz> --live   Khoi phuc DE LEN database that (can go YES de xac nhan).
#                                             Tu dong sao luu hien trang truoc khi de.
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FILE="${1:-}"
MODE="${2:-test}"
TEST_DB="restore_test"

log() { echo "$(date -u +'%Y-%m-%d %H:%M:%S UTC') [restore] $*"; }
die() { log "LOI: $*"; exit 1; }

# Neu mot lenh that bai, noi ro lenh nao, o dong nao, thay vi thoat im lang
on_error() { log "LOI: lenh that bai (ma thoat $1) tai dong $2: $BASH_COMMAND" >&2; }
trap 'on_error $? $LINENO' ERR

if [[ -z "$FILE" || ( "$MODE" != "test" && "$MODE" != "--live" ) ]]; then
  echo "Cach dung: scripts/restore.sh <file.sql.gz> [--live]" >&2
  exit 2
fi
[[ -f "$FILE" ]] || die "Khong thay file: $FILE"
gzip -t "$FILE" 2>/dev/null || die "File khong phai gzip hop le hoac bi hong: $FILE"

cd "$PROJECT_DIR"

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

# Chay mysql trong container db. Tham so dau: ten database (de trong neu khong chon database).
# SQL hoac noi dung dump doc tu stdin.
run_sql() {
  local db="$1"; shift
  docker compose exec -T -e TARGET_DB="$db" db sh -c \
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot --default-character-set=utf8mb4 "$@" ${TARGET_DB:+"$TARGET_DB"}' sh "$@"
}

count_rows() {
  run_sql "$1" -N <<'SQL'
SELECT 'users', COUNT(*) FROM users
UNION ALL SELECT 'tickets', COUNT(*) FROM tickets
UNION ALL SELECT 'ticket_history', COUNT(*) FROM ticket_history;
SQL
  if [[ -n "$(run_sql "$1" -N <<< "SHOW TABLES LIKE 'quotes';")" ]]; then
    run_sql "$1" -N <<< "SELECT 'quotes', COUNT(*) FROM quotes;"
  fi
}

LIVE_DB="$(docker compose exec -T db sh -c 'printf %s "$MYSQL_DATABASE"')"
[[ -n "$LIVE_DB" ]] || die "Khong doc duoc ten database tu container db"

if [[ "$MODE" == "test" ]]; then
  log "Che do THU: khoi phuc $FILE vao database tam '$TEST_DB'"
  run_sql "" <<SQL
DROP DATABASE IF EXISTS $TEST_DB;
CREATE DATABASE $TEST_DB CHARACTER SET utf8mb4;
SQL
  gzip -dc "$FILE" | run_sql "$TEST_DB"

  restored="$(count_rows "$TEST_DB")"
  live="$(count_rows "$LIVE_DB")"
  run_sql "" <<< "DROP DATABASE $TEST_DB;"

  echo "--- So dong trong ban khoi phuc (bang, so dong) ---"
  echo "$restored"
  echo "--- So dong trong database dang chay ---"
  echo "$live"
  if [[ "$restored" == "$live" ]]; then
    log "KHOP: so dong cua cac bang trung khop. Chua so sanh noi dung tung dong."
  else
    log "KHAC: so dong khac du lieu hien tai (binh thuong neu du lieu da thay doi sau khi backup). Khoi phuc thu van chay duoc."
  fi
  exit 0
fi

# ---- Che do --live ----
echo "CANH BAO: se GHI DE database '$LIVE_DB' dang chay bang noi dung cua:"
echo "  $FILE"
read -r -p "Go YES de tiep tuc: " answer
[[ "$answer" == "YES" ]] || die "Da huy, khong thay doi gi."

log "Sao luu hien trang truoc khi de (tien to pre-restore)"
BACKUP_PREFIX=pre-restore "$PROJECT_DIR/scripts/backup.sh"

log "Dung backend trong luc khoi phuc"
docker compose stop backend

log "Khoi phuc vao '$LIVE_DB'"
gzip -dc "$FILE" | run_sql "$LIVE_DB" || die "Khoi phuc that bai. Backend dang dung. Ban sao hien trang truoc do nam trong thu muc backups (pre-restore-*)."

log "Bat lai backend"
docker compose start backend

echo "--- So dong sau khi khoi phuc ---"
count_rows "$LIVE_DB"
log "Xong."
