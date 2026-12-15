'use client'

import Link from 'next/link'
import { useEffect, useRef, type RefObject } from 'react'

export interface JournalImage {
  src: string
  alt: string
  photoId?: string
}

export default function JournalImageViewer({
  image,
  onClose,
  closeLabel,
  returnFocus,
  photoLabel,
}: {
  returnFocus: RefObject<HTMLElement | null>
  image: JournalImage
  onClose: () => void
  closeLabel: string
  photoLabel: string
}) {
  const dialog = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const focus =
      returnFocus.current ||
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null)
    const scrollY = window.scrollY
    const body = document.body
    const saved = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
    }
    Object.assign(body.style, {
      overflow: 'hidden',
      position: 'fixed',
      top: `-${scrollY}px`,
      width: '100%',
    })
    dialog.current?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
      if (event.key !== 'Tab') return
      const controls = Array.from(
        dialog.current?.querySelectorAll<HTMLElement>('button, a[href]') || []
      )
      const first = controls[0],
        last = controls[controls.length - 1]
      if (!first) {
        event.preventDefault()
        return
      }
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === dialog.current)
      ) {
        event.preventDefault()
        last.focus()
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          document.activeElement === dialog.current)
      ) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      Object.assign(body.style, saved)
      const behavior = document.documentElement.style.scrollBehavior
      document.documentElement.style.scrollBehavior = 'auto'
      window.scrollTo(0, scrollY)
      document.documentElement.style.scrollBehavior = behavior
      // Restore after React has removed the dialog and the browser has settled focus.
      requestAnimationFrame(() => {
        if (focus?.isConnected) focus.focus({ preventScroll: true })
      })
    }
  }, [onClose, returnFocus])

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={image.alt}
      tabIndex={-1}
      className="journal-image-dialog"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="journal-image-close"
        aria-label={closeLabel}
      >
        ×
      </button>
      <div
        className="journal-image-view"
        onClick={(event) => event.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.src} alt={image.alt} />
        <div className="journal-image-info">
          <span>{image.alt}</span>
          {image.photoId && (
            <Link href={`/gallery/photo/${image.photoId}`}>{photoLabel} ↗</Link>
          )}
        </div>
      </div>
    </div>
  )
}
