import type { ImgHTMLAttributes } from 'react'

// Keep uploads on the existing public image path: no new proxy or auth behavior.
export default function ArchiveImage({
  thumbnail,
  width,
  height,
  ...props
}: ImgHTMLAttributes<HTMLImageElement> & { thumbnail?: string }) {
  const source = typeof props.src === 'string' ? props.src : undefined
  const hasThumbnail =
    thumbnail && source && typeof width === 'number' && width > 480
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      width={width}
      height={height}
      alt={props.alt || ''}
      srcSet={
        hasThumbnail ? `${thumbnail} 480w, ${source} ${width}w` : undefined
      }
      sizes={
        hasThumbnail
          ? '(max-width: 640px) calc(100vw - 40px), (max-width: 1488px) calc((100vw - 72px) / 2), 708px'
          : undefined
      }
    />
  )
}
