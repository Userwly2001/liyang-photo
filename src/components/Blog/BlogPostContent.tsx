'use client'

import Link from 'next/link'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'
import { useCallback, useMemo, useRef, useState } from 'react'
import { getTranslatedCategories } from '@/lib/blog-categories'
import { useLanguage } from '@/i18n/useLanguage'
import { longDate } from '@/i18n/formatDate'
import type { Language } from '@/i18n/settings'
import JournalImageViewer, { type JournalImage } from './JournalImageViewer'
import './journal.css'

interface BlogPostContentProps {
  title: string
  content: string
  createdAt: string
  tags: string[]
  coverImage?: string
  excerpt?: string
  lang?: Language
}

export default function BlogPostContent({
  title,
  content,
  createdAt,
  tags,
  coverImage,
  excerpt,
  lang: langProp,
}: BlogPostContentProps) {
  const { t, lang: ctxLang } = useLanguage()
  const lang = langProp || ctxLang
  const category = getTranslatedCategories(t).find(
    (item) => item.slug !== 'all' && item.tags.some((tag) => tags.includes(tag))
  )
  const categoryLabel = category?.label || t.blog.pageTitle
  const imageOpener = useRef<HTMLElement | null>(null)
  const [activeImage, setActiveImage] = useState<JournalImage | null>(null)
  const closeImage = useCallback(() => setActiveImage(null), [])
  const imageAlt = lang === 'zh' ? '文章图片' : 'Journal photograph'
  const showCover = coverImage && !content.includes(`](${coverImage}`)

  const markdownComponents = useMemo<Components>(
    () => ({
      table: ({ children }) => (
        <div className="journal-table">
          <table>{children}</table>
        </div>
      ),
      img: ({ src, alt, title: imageTitle }) => {
        const photoId = imageTitle?.startsWith('photo:')
          ? imageTitle.slice(6)
          : undefined
        const imageSrc = typeof src === 'string' ? src : ''
        if (!imageSrc) return null
        const open = () =>
          setActiveImage({
            src: imageSrc,
            alt: alt || imageAlt,
            photoId,
          })
        return (
          <span
            className={`article-image ${photoId ? 'article-photo-card' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={`${t.common.view}: ${alt || imageAlt}`}
            onClick={(event) => {
              imageOpener.current = event.currentTarget
              event.currentTarget.focus()
              open()
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                imageOpener.current = event.currentTarget
                open()
              }
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt={alt || imageAlt}
              loading="lazy"
              decoding="async"
            />
            {alt && <span className="article-image-caption">{alt}</span>}
          </span>
        )
      },
    }),
    [imageAlt, t.common.view]
  )

  return (
    <article className="editorial journal">
      <div className="archive-container">
        <div className="story-top">
          <Link href="/blog">← {t.blog.backToBlog}</Link>
          <span className="archive-kicker">THE PERSONAL JOURNAL</span>
        </div>
        <header className="journal-article-head">
          <div className="journal-meta">
            <Link href={category ? `/blog?category=${category.slug}` : '/blog'}>
              {categoryLabel}
            </Link>
            <time dateTime={createdAt}>{longDate(createdAt, lang)}</time>
          </div>
          <h1>{title}</h1>
          {excerpt && <p className="journal-deck">{excerpt}</p>}
          {tags.length > 0 && (
            <p className="journal-tags">
              {tags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </p>
          )}
        </header>
        {showCover && (
          <figure className="journal-hero">
            <button
              type="button"
              onClick={(event) => {
                imageOpener.current = event.currentTarget
                event.currentTarget.focus()
                setActiveImage({ src: coverImage, alt: title })
              }}
              aria-label={`${t.common.view}: ${title}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverImage}
                alt={title}
                loading="eager"
                fetchPriority="high"
              />
            </button>
          </figure>
        )}
        <div className="article-prose journal-prose">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkBreaks]}
            components={markdownComponents}
          >
            {content}
          </ReactMarkdown>
        </div>
        <nav
          className="journal-end"
          aria-label={lang === 'zh' ? '继续阅读' : 'Keep exploring'}
        >
          <Link href="/blog">← {t.blog.backToBlog}</Link>
          <Link href="/gallery">{t.header.gallery} ↗</Link>
        </nav>
        <p className="archive-colophon">Where light meets words.</p>
      </div>
      {activeImage && (
        <JournalImageViewer
          image={activeImage}
          returnFocus={imageOpener}
          onClose={closeImage}
          closeLabel={t.lightbox.close}
          photoLabel={lang === 'zh' ? '查看摄影作品' : 'View photograph'}
        />
      )}
    </article>
  )
}
