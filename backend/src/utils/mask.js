// Che ten khach khi hien thi cong khai: giu chu cai dau cua tung tu.
// Vi du: "Nguyen Van A" -> "N*** V*** A***"
function maskName(name) {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => `${Array.from(word)[0]}***`)
    .join(' ');
}

module.exports = { maskName };