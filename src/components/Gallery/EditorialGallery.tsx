'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useLanguage } from '@/i18n/useLanguage'
import PhotoGrid from './PhotoGrid'
import ArchiveImage from './ArchiveImage'
import type { PhotoGroupType, PhotoType } from '@/types'
import './editorial.css'

export type GalleryCategory = { slug: string; label: string }

export default function EditorialGallery({
  groups,
  photos,
  categories,
}: {
  groups: PhotoGroupType[]
  photos: PhotoType[]
  categories: GalleryCategory[]
}) {
  const { lang } = useLanguage()
  const params = useSearchParams()
  const category = params.get('category') || ''
  const photoView =
    params.get('view') === 'photos' ||
    Boolean(params.get('photo')) ||
    groups.length === 0
  const selected = groups.filter(
    (group) => !category || group.category === category
  )
  const featured = selected.find((group) => group.coverImage)
  const rest = selected.filter((group) => group.id !== featured?.id)
  const label = (slug: string) =>
    categories.find((item) => item.slug === slug)?.label || slug
  const number = (id: string) =>
    String(groups.findIndex((group) => group.id === id) + 1).padStart(3, '0')
  const href = (slug: string, view = photoView) =>
    `/gallery?${new URLSearchParams({ ...(slug ? { category: slug } : {}), ...(view ? { view: 'photos' } : {}) })}`
  const story = (group: PhotoGroupType, lead = false) => (
    <Link
      href={`/gallery/group/${group.id}`}
      className={`archive-story ${lead ? 'archive-featured' : ''}`}
      key={group.id}
    >
      <div className="archive-cover">
        {group.coverImage ? (
          <ArchiveImage
            width={group.coverWidth}
            height={group.coverHeight}
            thumbnail={lead ? undefined : group.coverThumbnail}
            src={group.coverImage}
            alt={group.title}
            loading={lead ? 'eager' : 'lazy'}
            fetchPriority={lead ? 'high' : 'auto'}
            decoding="async"
          />
        ) : (
          <span>{lang === 'zh' ? '静候影像' : 'Awaiting photographs'}</span>
        )}
      </div>
      <div className="archive-caption">
        <div>
          <p className="archive-kicker">
            {number(group.id)} / {label(group.category)}
          </p>
          <h2>{group.title}</h2>
          {lead && (
            <p className="archive-meta">
              {[
                group.location,
                group.shotAt?.slice(0, 10),
                `${group.photoCount} ${lang === 'zh' ? '张照片' : 'photographs'}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>
        <span className="archive-arrow" aria-hidden="true">
          ↗
        </span>
      </div>
    </Link>
  )
  return (
    <div className="editorial">
      <div className="archive-container">
        <header className="archive-heading">
          <p className="archive-kicker">THE PHOTOGRAPHIC ARCHIVE</p>
          <h1>Fragments of life.</h1>
          <p>
            {lang === 'zh'
              ? '生活的碎片，时间的痕迹。'
              : 'Fragments of life. Traces of time.'}
          </p>
        </header>
        <nav
          className="archive-nav"
          aria-label={lang === 'zh' ? '摄影分类' : 'Photography categories'}
        >
          {[
            { slug: '', label: lang === 'zh' ? '全部' : 'All' },
            ...categories,
          ].map((item) => (
            <Link
              key={item.slug}
              href={href(item.slug)}
              aria-current={category === item.slug ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
          <Link className="archive-view" href={href(category, !photoView)}>
            {photoView
              ? lang === 'zh'
                ? '摄影专题'
                : 'Stories'
              : lang === 'zh'
                ? '全部照片'
                : 'All photographs'}
          </Link>
        </nav>
        {photoView ? (
          <PhotoGrid
            photos={photos.filter(
              (photo) => !category || photo.category === category
            )}
            editorial
          />
        ) : (
          <>
            {featured && story(featured, true)}
            <div className="archive-stories">
              {rest.map((group) => story(group))}
            </div>
            {!selected.length && (
              <p className="archive-empty">
                {lang === 'zh'
                  ? '这个分类的故事，尚待展开。'
                  : 'Stories in this category are yet to unfold.'}
              </p>
            )}
          </>
        )}
        <p className="archive-colophon">Where light meets words.</p>
      </div>
    </div>
  )
}
