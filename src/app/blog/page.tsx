export const dynamic = 'force-dynamic'

import { prisma } from '@/lib/prisma'
import { getJournalExcerpt } from '@/lib/journal'
import Link from 'next/link'
import BlogList from '@/components/Blog/BlogList'
import '@/components/Blog/journal.css'
import {
  filterPostsByCategory,
  getBlogCategory,
  getTranslatedCategories,
} from '@/lib/blog-categories'
import { getDictionary } from '@/i18n/dictionaries'
import { localizedMetadata } from '@/i18n/metadata'
import { getRequestLanguage } from '@/i18n/server'
import type { Metadata } from 'next'

export async function generateMetadata(): Promise<Metadata> {
  return localizedMetadata(await getRequestLanguage(), 'blog', '/blog')
}

interface BlogPageProps {
  searchParams?: Promise<{ category?: string }>
}

async function getPosts() {
  try {
    const posts = await prisma.blogPost.findMany({
      where: { published: true },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        content: true,
        coverImage: true,
        tags: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })
    return posts.map(({ content, ...post }) => ({
      ...post,
      excerpt: post.excerpt?.trim() || getJournalExcerpt(content),
      coverImage: post.coverImage ?? undefined,
      createdAt: post.createdAt.toISOString(),
    }))
  } catch {
    return []
  }
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const lang = await getRequestLanguage()
  const t = getDictionary(lang)

  const params = await searchParams
  const activeCategory = getBlogCategory(params?.category)
  const posts = await getPosts()
  const filteredPosts = filterPostsByCategory(posts, activeCategory.slug)
  const categories = getTranslatedCategories(t)

  // Find the translated category that matches the active slug
  const activeTranslated =
    categories.find((c) => c.slug === activeCategory.slug) ?? categories[0]

  return (
    <div className="editorial journal journal-index">
      <div className="archive-container">
        <header className="archive-heading journal-heading">
          <div>
            <p className="archive-kicker">THE PERSONAL JOURNAL</p>
            <h1>{t.blog.pageTitle}</h1>
            <p className="journal-intro">{t.blog.pageSubtitle}</p>
          </div>
          <p className="journal-motto">Notes on living.</p>
        </header>
        <nav className="archive-nav" aria-label={t.blog.pageTitle}>
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={
                category.slug === 'all'
                  ? '/blog'
                  : `/blog?category=${category.slug}`
              }
              aria-current={
                category.slug === activeCategory.slug ? 'page' : undefined
              }
            >
              {category.label}
            </Link>
          ))}
        </nav>
        {activeCategory.slug !== 'all' && (
          <p className="journal-category-description">
            {activeTranslated.description}
          </p>
        )}
        <BlogList
          posts={filteredPosts}
          activeCategoryLabel={activeTranslated.label}
          lang={lang}
        />
        <p className="archive-colophon">Where light meets words.</p>
      </div>
    </div>
  )
}
