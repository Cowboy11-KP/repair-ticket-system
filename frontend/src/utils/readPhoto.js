export async function readPhoto(file) {
  if (!file?.size) return null
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10000000)
    throw Error('Chọn ảnh JPEG, PNG hoặc WebP tối đa 10 MB')
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  try {
    for (const limit of [1440, 1024, 720]) {
      const scale = Math.min(1, limit / Math.max(image.width, image.height))
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      const url = canvas.toDataURL('image/jpeg', 0.8)
      if (url.length < 800000) return url
    }
    throw Error('Hãy chọn ảnh nhỏ hơn')
  } finally {
    image.close()
  }
}
