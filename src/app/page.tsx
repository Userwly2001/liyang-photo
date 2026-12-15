export const dynamic = 'force-dynamic'

import { prisma } from '@/lib/prisma'
import { getPublishedGroups } from '@/lib/gallery-data'
import { getJournalExcerpt } from '@/lib/journal'
import HomePortal from '@/components/Home/HomePortal'

async function getHomeData() {
  try {
    const [profile, featuredPhotos, photoCount, postCount, groups, posts] =
      await Promise.all([
        prisma.profile.findUnique({ where: { id: 'default' } }),
        prisma.photo.findMany({
          where: { featured: true, published: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
          select: { imageUrl: true, title: true, width: true, height: true },
          take: 1,
        }),
        prisma.photo.count({ where: { published: true } }),
        prisma.blogPost.count({ where: { published: true } }),
        getPublishedGroups(undefined, { editorial: true }),
        prisma.blogPost.findMany({
          where: { published: true },
          orderBy: { createdAt: 'desc' },
          take: 3,
          select: {
            id: true,
            slug: true,
            title: true,
            excerpt: true,
            content: true,
            createdAt: true,
          },
        }),
      ])
    return {
      profile,
      featuredPhotos,
      photoCount,
      postCount,
      groups: groups.filter((group) => group.photoCount > 0).slice(0, 3),
      posts: posts.map(({ content, ...post }) => ({
        ...post,
        excerpt: post.excerpt?.trim() || getJournalExcerpt(content),
        createdAt: post.createdAt.toISOString(),
      })),
    }
  } catch {
    return {
      profile: null,
      featuredPhotos: [],
      photoCount: 0,
      postCount: 0,
      groups: [],
      posts: [],
    }
  }
}

export default async function HomePage() {
  const { profile, featuredPhotos, photoCount, postCount, groups, posts } =
    await getHomeData()
  const fallback =
    featuredPhotos[0] ||
    (groups[0]?.coverImage
      ? { imageUrl: groups[0].coverImage, title: groups[0].title }
      : undefined)
  const heroPhoto = profile?.heroImage
    ? { imageUrl: profile.heroImage, title: '' }
    : fallback
  const galleryPhoto = profile?.galleryImage
    ? { imageUrl: profile.galleryImage, title: '' }
    : heroPhoto
  const journalPhoto = profile?.journalImage
    ? { imageUrl: profile.journalImage, title: '' }
    : undefined

  return (
    <HomePortal
      name={profile?.name || ''}
      title={profile?.title || ''}
      bio={profile?.bio || ''}
      location={profile?.location}
      heroPhoto={heroPhoto}
      galleryPhoto={galleryPhoto}
      journalPhoto={journalPhoto}
      photoCount={photoCount}
      postCount={postCount}
      groups={groups}
      posts={posts}
    />
  )
}
