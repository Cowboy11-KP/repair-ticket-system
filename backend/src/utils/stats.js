const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Tinh ngay bat dau (thu Hai) cua N tuan gan nhat theo gio dia phuong
// (offsetHours = 7 la gio Viet Nam), sap xep tu cu den moi, dang 'YYYY-MM-DD'.
function buildWeekStarts(nowMs, weeks, offsetHours) {
  const local = new Date(nowMs + offsetHours * HOUR_MS);
  const daysSinceMonday = (local.getUTCDay() + 6) % 7;
  const thisMonday = Date.UTC(
    local.getUTCFullYear(),
    local.getUTCMonth(),
    local.getUTCDate() - daysSinceMonday
  );
  const result = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    result.push(new Date(thisMonday - i * 7 * DAY_MS).toISOString().slice(0, 10));
  }
  return result;
}

// 00:00 gio dia phuong cua ngay weekStart, doi sang UTC dang 'YYYY-MM-DD HH:MM:SS'
// (database luu gio UTC)
function toUtcCutoff(weekStart, offsetHours) {
  const ms = Date.parse(`${weekStart}T00:00:00Z`) - offsetHours * HOUR_MS;
  return new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
}

// Dien 0 cho cac tuan khong co phieu nao
function fillWeeks(weekStarts, rows) {
  const counts = new Map(rows.map((r) => [r.week_start, Number(r.count)]));
  return weekStarts.map((ws) => ({ week_start: ws, count: counts.get(ws) || 0 }));
}

module.exports = { buildWeekStarts, toUtcCutoff, fillWeeks };