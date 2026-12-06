/** Load any image blob into something drawable; createImageBitmap applies EXIF rotation from phone photos. */
async function decode(blob: Blob): Promise<{ source: CanvasImageSource; width: number; height: number }> {
  try {
    const bitmap = await createImageBitmap(blob)
    return { source: bitmap, width: bitmap.width, height: bitmap.height }
  } catch {
    const url = URL.createObjectURL(blob)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      return { source: img, width: img.naturalWidth, height: img.naturalHeight }
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

/**
 * Resize to at most `maxHeight` px tall and encode as JPEG (~50–100 KB for a cover).
 * `minHeight` rejects tiny placeholder images some cover services return.
 */
export async function resizeToJpeg(
  blob: Blob,
  { maxHeight = 600, quality = 0.8, minHeight = 0 } = {},
): Promise<Blob> {
  const { source, width, height } = await decode(blob)
  if (height < minHeight) throw new Error('Image too small')
  const scale = Math.min(1, maxHeight / height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not available')
  ctx.fillStyle = '#fff' // transparent PNGs would otherwise turn black in JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((out) => (out ? resolve(out) : reject(new Error('Could not encode image'))), 'image/jpeg', quality),
  )
}
