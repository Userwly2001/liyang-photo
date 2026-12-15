'use client'

import Link from 'next/link'
import { getTranslatedCategories } from '@/lib/blog-categories'
import { useLanguage } from '@/i18n/useLanguage'
import { longDate } from '@/i18n/formatDate'
import type { Language } from '@/i18n/settings'
import type { BlogPostType } from '@/types'

export type JournalSummary = Pick<
  BlogPostType,
  'id' | 'slug' | 'title' | 'excerpt' | 'coverImage' | 'tags' | 'createdAt'
>

interface BlogListProps {
  posts: JournalSummary[]
  activeCategoryLabel?: string
  lang?: Language
}

export default function BlogList({
  posts,
  activeCategoryLabel,
  lang: langProp,
}: BlogListProps) {
  const { t, lang: ctxLang } = useLanguage()
  const lang = langProp || ctxLang
  const categories = getTranslatedCategories(t)
  if (!posts.length)
    return (
      <div className="archive-empty">
        <p>
          {t.blog.noPosts.replace(
            '{category}',
            activeCategoryLabel || t.blog.allLabel
          )}
        </p>
        <p className="mt-3 text-xs">{t.blog.noPostsHint}</p>
      </div>
    )

  const entry = (post: JournalSummary, lead = false) => {
    const category = categories.find(
      (item) =>
        item.slug !== 'all' && item.tags.some((tag) => post.tags.includes(tag))
    )
    const label = category?.label || t.blog.pageTitle
    return (
      <Link
        href={`/blog/${post.slug}`}
        aria-label={`${lang === 'zh' ? '阅读全文' : 'Read article'}：${post.title}`}
        key={post.id}
        className={`journal-entry ${lead ? `journal-feature ${post.coverImage ? '' : 'journal-feature-text'}` : post.coverImage ? '' : 'journal-text-entry'}`}
      >
        {post.coverImage && (
          <div className="journal-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.coverImage}
              alt={post.title}
              loading={lead ? 'eager' : 'lazy'}
              fetchPriority={lead ? 'high' : 'auto'}
              decoding="async"
            />
          </div>
        )}
        <div className="journal-entry-body">
          <div className="journal-meta">
            <span>{label}</span>
            <time dateTime={post.createdAt}>
              {longDate(post.createdAt, lang)}
            </time>
          </div>
          <h3>{post.title}</h3>
          {post.excerpt && <p className="journal-excerpt">{post.excerpt}</p>}
          <span className="journal-read">
            {lang === 'zh' ? '阅读全文' : 'Read article'}
            <span aria-hidden="true">→</span>
          </span>
        </div>
      </Link>
    )
  }
  return (
    <>
      <section aria-labelledby="journal-latest">
        <div className="journal-section-heading">
          <h2 id="journal-latest">
            {lang === 'zh' ? '最新随笔' : 'Latest entry'}
          </h2>
          <p>
            {activeCategoryLabel || t.blog.allLabel} · {posts.length}{' '}
            {lang === 'zh' ? '篇文章' : 'articles'}
          </p>
        </div>
        {entry(posts[0], true)}
      </section>
      {posts.length > 1 && (
        <section aria-labelledby="journal-more">
          <div className="journal-section-heading">
            <h2 id="journal-more">
              {lang === 'zh' ? '更多随笔' : 'More entries'}
            </h2>
          </div>
          <div className="journal-grid">
            {posts.slice(1).map((post) => entry(post))}
          </div>
        </section>
      )}
    </>
  )
}
