export const dynamic = 'force-dynamic'

import EditorialGallery from '@/components/Gallery/EditorialGallery'
import { prisma } from '@/lib/prisma'
import { getPublishedGroups, getPublishedPhotos } from '@/lib/gallery-data'
import type { Metadata } from 'next'
import { localizedMetadata } from '@/i18n/metadata'
import { getRequestLanguage } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  return localizedMetadata(await getRequestLanguage(), 'gallery', '/gallery')
}

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; photo?: string }>
}) {
  const query = await searchParams
  const [groups, categories] = await Promise.all([
    getPublishedGroups(undefined, { editorial: true }),
    prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      select: { slug: true, label: true },
    }),
  ])
  const photos =
    query.view === 'photos' || query.photo || groups.length === 0
      ? await getPublishedPhotos()
      : []
  return (
    <EditorialGallery photos={photos} groups={groups} categories={categories} />
  )
}
