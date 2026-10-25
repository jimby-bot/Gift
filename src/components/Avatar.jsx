import { useState } from 'react'

const SIZES = {
  xs: 'h-8 w-8 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 text-2xl',
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function Avatar({ src, name = '', size = 'md', className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const box = `${SIZES[size] ?? SIZES.md} ${className}`.trim()
  const showImage = src && failedSrc !== src

  if (showImage) {
    return (
      <img
        src={src}
        alt={name ? `${name} profile photo` : 'Profile photo'}
        onError={() => setFailedSrc(src)}
        className={`shrink-0 rounded-full border border-line bg-surface-3 object-cover ${box}`}
      />
    )
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-bold text-brand-strong ring-1 ring-inset ring-brand-soft-line ${box}`}
      aria-hidden={name ? undefined : 'true'}
    >
      {getInitials(name) || '?'}
    </span>
  )
}
