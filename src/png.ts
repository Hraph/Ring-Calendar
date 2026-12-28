import type { Shape } from './geometry'
import { renderSvg } from './svg'

/** Some browsers (iOS Safari) refuse very large canvases: retry smaller. */
const SIZES = [8000, 4096]

export async function renderPng(shapes: Shape[]): Promise<{ blob: Blob; size: number }> {
  for (const size of SIZES) {
    const url = URL.createObjectURL(new Blob([renderSvg(shapes, size)], { type: 'image/svg+xml' }))
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const context = canvas.getContext('2d')
      if (!context) continue
      context.drawImage(image, 0, 0, size, size)
      // An oversized canvas silently stays transparent; the drawing is opaque.
      if (context.getImageData(0, 0, 1, 1).data[3] !== 255) continue
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      canvas.width = canvas.height = 0
      if (blob) return { blob, size }
    } catch (error) {
      if (size === SIZES[SIZES.length - 1]) throw error
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  throw new Error('PNG export is not supported by this browser')
}
