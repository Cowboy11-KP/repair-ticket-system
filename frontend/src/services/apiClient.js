// Ham goi API dung chung. Cookie dang nhap duoc trinh duyet tu gui kem.
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  })

  let data = null
  try {
    data = await res.json()
  } catch {
    // Phan hoi khong co noi dung JSON
  }

  if (!res.ok) {
    const err = new Error((data && data.error) || 'Có lỗi xảy ra')
    err.status = res.status
    if (res.status === 409) err.duplicate = data?.duplicate
    throw err
  }
  return data
}
