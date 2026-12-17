export function quotePayload({ items, discount }) {
  return {
    items: items.map(({ label, qty, price }) => ({ label, qty: Number(qty), price: Number(price) })),
    discount: Number(discount),
  }
}
