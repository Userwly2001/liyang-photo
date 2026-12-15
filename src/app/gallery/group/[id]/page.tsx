export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { getPublishedGroups, mapPhoto } from '@/lib/gallery-data'
import PhotoGrid from '@/components/Gallery/PhotoGrid'
import GroupShareButton from '@/components/Gallery/GroupShareButton'
import { getDictionary } from '@/i18n/dictionaries'
import { getRequestLanguage } from '@/i18n/server'
import { absoluteUrl } from '@/lib/site'
import '@/components/Gallery/editorial.css'

async function getGroup(id: string) {
  try {
    return await prisma.photoGroup.findFirst({
      where: { id, published: true },
      include: {
        photos: {
          where: { published: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    })
  } catch {
    return null
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const group = await getGroup(id)
  if (!group) return { title: '作品组未找到 | LEONPHOTO' }
  const cover =
    group.photos.find((photo) => photo.id === group.coverPhotoId) ||
    group.photos[0]
  return {
    title: `${group.title} | LEONPHOTO`,
    description: group.description || `${group.title} 摄影作品组`,
    alternates: { canonical: `/gallery/group/${group.id}` },
    openGraph: {
      title: group.title,
      description: group.description || `${group.title} 摄影作品组`,
      url: `/gallery/group/${group.id}`,
      images: cover ? [absoluteUrl(cover.imageUrl)] : undefined,
    },
    twitter: cover
      ? { card: 'summary_large_image', images: [absoluteUrl(cover.imageUrl)] }
      : undefined,
  }
}

export default async function GroupPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const group = await getGroup(id)
  if (!group) notFound()

  const lang = await getRequestLanguage()
  const t = getDictionary(lang)
  const cover =
    group.photos.find((photo) => photo.id === group.coverPhotoId) ||
    group.photos[0]
  const photos = group.photos.map(mapPhoto)

  const [stories, categories, journals] = await Promise.all([
    getPublishedGroups(),
    prisma.category.findMany({ select: { slug: true, label: true } }),
    photos.length
      ? prisma.blogPost.findMany({
          where: {
            published: true,
            OR: photos.map((photo) => ({
              content: { contains: `"photo:${photo.id}"` },
            })),
          },
          select: { id: true, title: true, slug: true, excerpt: true },
          orderBy: { createdAt: 'desc' },
          take: 3,
        })
      : Promise.resolve([]),
  ])
  const position = stories.findIndex((story) => story.id === group.id)
  const previous = position > 0 ? stories[position - 1] : undefined
  const next = position >= 0 ? stories[position + 1] : undefined
  const category =
    categories.find((item) => item.slug === group.category)?.label ||
    group.category

  return (
    <div className="editorial">
      <article className="archive-container">
        <div className="story-top">
          <Link href="/gallery">← {t.gallery.backToGallery}</Link>
          <div className="flex items-center gap-5">
            <GroupShareButton title={group.title} />
            <span className="archive-kicker">
              PHOTO STORY /{' '}
              {position >= 0 ? String(position + 1).padStart(3, '0') : '—'}
            </span>
          </div>
        </div>
        <header className="story-intro">
          <p className="archive-kicker">
            {[group.location, category].filter(Boolean).join(' — ')}
          </p>
          <h1>{group.title}</h1>
          <p className="archive-meta">
            {[
              group.shotAt?.toLocaleDateString(
                lang === 'zh' ? 'zh-CN' : 'en-US'
              ),
              `${photos.length} ${t.gallery.frames}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {group.description && (
            <p className="story-description">{group.description}</p>
          )}
          {(cover?.camera || cover?.lens) && (
            <p className="story-equipment">
              {lang === 'zh' ? '封面器材' : 'Cover photograph'} /{' '}
              {[cover.camera, cover.lens].filter(Boolean).join(' · ')}
            </p>
          )}
        </header>
        <PhotoGrid photos={photos} editorial heroId={cover?.id} />
        {journals.length > 0 && (
          <section className="related-journal" aria-label="Related Journal">
            <p className="archive-kicker">RELATED JOURNAL</p>
            {journals.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`}>
                <h2>{post.title}</h2>
                {post.excerpt && <p>{post.excerpt}</p>}
                <span className="inline-block mt-4 text-sm">
                  {lang === 'zh' ? '阅读随笔' : 'Read the story'} ↗
                </span>
              </Link>
            ))}
          </section>
        )}
        <nav
          className="story-navigation"
          aria-label={lang === 'zh' ? '专题切换' : 'Story navigation'}
        >
          {previous && (
            <Link href={`/gallery/group/${previous.id}`}>
              <span>← PREVIOUS STORY</span>
              {previous.title}
            </Link>
          )}
          {next && (
            <Link className="story-next" href={`/gallery/group/${next.id}`}>
              <span>NEXT STORY →</span>
              {next.title}
            </Link>
          )}
        </nav>
      </article>
    </div>
  )
}
