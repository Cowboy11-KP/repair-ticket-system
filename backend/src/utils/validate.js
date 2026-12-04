// Cac ham kiem tra du lieu dung chung cho cac route

// Chuoi bat buoc, cat khoang trang hai dau, dai 1..maxLen. Khong hop le tra ve null.
function cleanString(value, maxLen) {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  return v.length >= 1 && v.length <= maxLen ? v : null;
}

// Id so nguyen duong. Khong hop le tra ve null.
function parseId(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,50}$/;

function isValidUsername(value) {
  return typeof value === 'string' && USERNAME_PATTERN.test(value);
}

// bcrypt chi dung 72 byte dau cua mat khau, nen gioi han toi da 72 byte
function isValidPassword(value) {
  return (
    typeof value === 'string' &&
    value.length >= 10 &&
    Buffer.byteLength(value, 'utf8') <= 72
  );
}

module.exports = { cleanString, parseId, isValidUsername, isValidPassword };