'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'
import { useState } from 'react'
import { getPostCategory } from '@/lib/blog-categories'
import { useLanguage } from '@/i18n/useLanguage'
import { longDate } from '@/i18n/formatDate'
import type { Language } from '@/i18n/settings'

interface BlogPostContentProps {
  title: string
  content: string
  createdAt: string
  tags: string[]
  lang?: Language
}

export default function BlogPostContent({
  title,
  content,
  createdAt,
  tags,
  lang: langProp,
}: BlogPostContentProps) {
  const { t, lang: ctxLang } = useLanguage()
  const lang = langProp || ctxLang
  const category = getPostCategory({ tags })
  const [activeImage, setActiveImage] = useState<{ src: string; alt: string; photoId?: string } | null>(null)

  return (
    <article className="min-h-screen px-5 pb-24 pt-28 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/30 hover:text-white/60 transition-colors mb-12"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M8 2L4 6L8 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t.blog.backToBlog}
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex flex-wrap items-center gap-3 text-xs text-white/20 mb-4">
            <span className="text-white/45">{category.label}</span>
            <span>·</span>
            <time dateTime={createdAt}>
              {longDate(createdAt, lang)}
            </time>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-8 leading-tight">
            {title}
          </h1>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-12">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 text-xs bg-white/5 rounded-full text-white/30"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="article-prose prose prose-invert max-w-none"
        >
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkBreaks]}
            components={{
              img: ({ src, alt, title }) => {
                const photoId = title?.startsWith('photo:') ? title.slice(6) : undefined
                const imageSrc = typeof src === 'string' ? src : ''
                if (!imageSrc) return null
                return (
                  <span className={`article-image ${photoId ? 'article-photo-card' : ''}`} role="button" tabIndex={0} onClick={() => setActiveImage({ src: imageSrc, alt: alt || '文章图片', photoId })} onKeyDown={(event) => { if (event.key === 'Enter') setActiveImage({ src: imageSrc, alt: alt || '文章图片', photoId }) }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageSrc} alt={alt || '文章图片'} loading="lazy" />
                    {alt && <span className="article-image-caption">{alt}</span>}
                  </span>
                )
              },
            }}
          >{content}</ReactMarkdown>
        </motion.div>
      </div>
      {activeImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm" onClick={() => setActiveImage(null)}>
          <button type="button" onClick={() => setActiveImage(null)} className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xl text-white/70" aria-label="关闭图片">×</button>
          <div className="flex max-h-full max-w-6xl flex-col items-center gap-4" onClick={(event) => event.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={activeImage.src} alt={activeImage.alt} className="max-h-[82vh] max-w-full object-contain" />
            <div className="flex items-center gap-4 text-sm text-white/55">
              <span>{activeImage.alt}</span>
              {activeImage.photoId && <Link href={`/gallery/photo/${activeImage.photoId}`} className="text-accent hover:text-white">查看相册作品 →</Link>}
            </div>
          </div>
        </div>
      )}
    </article>
  )
}
