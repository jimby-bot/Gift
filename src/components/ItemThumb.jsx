import { useState } from 'react'
import { Box } from './icons'

const SIZES = {
  xs: 'h-9 w-9 rounded-lg',
  sm: 'h-12 w-12 rounded-lg',
  md: 'h-16 w-16 rounded-xl',
  lg: 'h-24 w-24 rounded-xl',
  xl: 'h-32 w-32 rounded-2xl',
}

const ICON_SIZES = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
  xl: 'h-12 w-12',
}

// Item picture with a graceful fallback: items without an image (or with a
// broken path/URL) show a neutral placeholder tile instead of a broken icon.
export default function ItemThumb({ image, name = '', size = 'md', className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const box = `${SIZES[size] ?? SIZES.md} ${className}`.trim()
  const showFallback = !image || failedSrc === image

  if (showFallback) {
    return (
      <div
        title={name || 'No image'}
        className={`flex shrink-0 items-center justify-center border border-line bg-surface-3 text-ink-4 ${box}`}
      >
        <Box className={ICON_SIZES[size] ?? ICON_SIZES.md} />
      </div>
    )
  }

  return (
    <img
      src={image}
      alt={name ? `${name} item image` : 'Item image'}
      onError={() => setFailedSrc(image)}
      className={`shrink-0 border border-line bg-surface-2 object-contain p-1 ${box}`}
    />
  )
}
