export async function readQrImage(file: File): Promise<string> {
  if (file.size > 3 * 1024 * 1024) throw new Error('Use a PNG, JPG or WebP no larger than 3 MB.')
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const match = (offset: number, values: number[]) => values.every((value, index) => header[offset + index] === value)
  const png = match(0, [137,80,78,71,13,10,26,10])
  const jpg = match(0, [255,216,255])
  const webp = match(0, [82,73,70,70]) && match(8, [87,69,66,80])
  if (!png && !jpg && !webp) throw new Error('Use a valid PNG, JPG or WebP image.')
  const image = await createImageBitmap(file)
  try {
    const longest = Math.max(image.width, image.height)
    const scale = Math.min(1, 768 / longest)
    const width = Math.round(image.width * scale), height = Math.round(image.height * scale)
    if (width < 64 || height < 64) throw new Error('Use an image at least 64 × 64 pixels with the full QR visible.')
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser could not read the image.')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(image, 0, 0, width, height)
    const data = canvas.toDataURL('image/png').split(',')[1] ?? ''
    if (!data || data.length > 350000) throw new Error('Crop the image to the QR code and its white border, then try again.')
    return data
  } finally { image.close() }
}
