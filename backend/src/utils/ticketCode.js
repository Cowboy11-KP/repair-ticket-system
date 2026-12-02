const { randomInt } = require('crypto');

// Bo cac ky tu de nham: I, O, 0, 1
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 8;

// Ma phieu dung bo sinh so ngau nhien an toan cua Node (crypto),
// khong dung so tang dan, de khach khong doan duoc ma cua nguoi khac.
function generateTicketCode() {
  let suffix = '';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    suffix += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `RT-${suffix}`;
}

module.exports = { generateTicketCode };