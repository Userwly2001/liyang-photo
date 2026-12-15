'use client'

import Link from 'next/link'
import { useLanguage } from '@/i18n/useLanguage'
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher'
import { longDate } from '@/i18n/formatDate'
import PublicSecurityRecord from '@/components/Layout/PublicSecurityRecord'
import ArchiveImage from '@/components/Gallery/ArchiveImage'
import type { PhotoGroupType } from '@/types'
import './home.css'

interface PortalPhoto {
  imageUrl: string
  title: string
}
interface HomePost {
  id: string
  title: string
  slug: string
  excerpt?: string
  createdAt: string
}
interface HomePortalProps {
  name: string
  title: string
  bio: string
  location?: string
  heroPhoto?: PortalPhoto
  galleryPhoto?: PortalPhoto
  journalPhoto?: PortalPhoto
  photoCount: number
  postCount: number
  groups: PhotoGroupType[]
  posts: HomePost[]
}

export default function HomePortal({
  name,
  title,
  bio,
  location,
  heroPhoto,
  galleryPhoto,
  journalPhoto,
  photoCount,
  postCount,
  groups,
  posts,
}: HomePortalProps) {
  const { t, lang } = useLanguage()
  const zh = lang === 'zh'
  const displayName = name || t.about.nameFallback
  const year = new Date().getFullYear()
  const nav = [
    { href: '/', label: t.header.home },
    { href: '/gallery', label: t.header.gallery },
    { href: '/blog', label: t.header.blog },
    { href: '/ielts-vocab/index.html', label: zh ? '雅思刷词' : 'Vocabulary' },
    {
      href: '/ielts-listening/index.html',
      label: zh ? '雅思听力' : 'Listening',
    },
    { href: '/guestbook', label: t.header.guestbook },
    { href: '/about', label: t.header.about },
  ]
  const galleryLabel = zh ? '浏览摄影作品' : 'Explore photography'
  const journalLabel = zh ? '阅读随笔' : 'Read the journal'

  return (
    <div className="editorial home-editorial">
      <div className="archive-container">
        <header className="home-masthead">
          <Link className="home-brand" href="/" aria-label={t.header.brand}>
            LEON<span>PHOTO</span>
          </Link>
          <nav
            className="home-nav"
            aria-label={zh ? '网站导航' : 'Site navigation'}
          >
            {nav.map((item) =>
              item.href.endsWith('.html') ? (
                <a href={item.href} key={item.href}>
                  {item.label}
                </a>
              ) : (
                <Link
                  href={item.href}
                  key={item.href}
                  aria-current={item.href === '/' ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>
          <div className="home-language">
            <LanguageSwitcher />
          </div>
        </header>

        <section
          className={`home-intro ${heroPhoto ? '' : 'home-intro-text'}`}
          aria-labelledby="home-title"
        >
          <div className="home-intro-copy">
            <p className="archive-kicker">
              {displayName} /{' '}
              {zh ? '影像与生活札记' : 'Photography & personal notes'}
            </p>
            <h1 id="home-title">
              Where light
              <br />
              <em>meets words.</em>
            </h1>
            <p className="home-intro-description">{t.home.hero.subtitle}</p>
            <div className="home-actions">
              <Link href="/gallery" className="home-action home-action-primary">
                {galleryLabel}
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/blog" className="home-action">
                {journalLabel}
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="home-identity">
              {[title || t.home.portal.titleFallback, location]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          {heroPhoto && (
            <figure className="home-intro-photo">
              <Link
                href="/gallery"
                className="home-image-link"
                aria-label={galleryLabel}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={heroPhoto.imageUrl}
                  alt={heroPhoto.title || t.home.portal.coverTitle}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                />
              </Link>
              <figcaption>
                <span>{zh ? '影像选页' : 'A frame from the archive'}</span>
                <Link href="/gallery">{galleryLabel} →</Link>
              </figcaption>
            </figure>
          )}
        </section>

        <section
          className="home-section"
          id="portal"
          aria-labelledby="home-gallery-title"
        >
          <div className="home-section-heading">
            <div>
              <p className="archive-kicker">01 / PHOTOGRAPHY</p>
              <h2 id="home-gallery-title">{zh ? '摄影作品' : 'Photography'}</h2>
              <p className="home-section-description">
                {photoCount}{' '}
                {zh
                  ? '张公开照片，记录光影与生活。'
                  : 'published photographs. Moments held in light.'}
              </p>
            </div>
            <Link className="home-section-link" href="/gallery">
              {zh ? '查看全部摄影作品' : 'View the archive'} →
            </Link>
          </div>
          <div
            className={`home-gallery-layout ${galleryPhoto ? '' : 'home-gallery-text'}`}
          >
            {galleryPhoto && (
              <Link
                href="/gallery"
                className="home-gallery-cover home-image-link"
                aria-label={galleryLabel}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={galleryPhoto.imageUrl}
                  alt={galleryPhoto.title || t.home.portal.galleryLabel}
                  loading="lazy"
                  decoding="async"
                />
                <span className="home-image-caption">
                  {zh ? '进入摄影档案' : 'Enter the photographic archive'}
                  <span aria-hidden="true">→</span>
                </span>
              </Link>
            )}
            <div className="home-stories">
              <p className="home-list-label">
                {zh ? '摄影专题' : 'Photo stories'}
              </p>
              {groups.length ? (
                groups.map((group) => (
                  <Link
                    key={group.id}
                    href={`/gallery/group/${group.id}`}
                    className="home-story"
                    aria-label={`${zh ? '查看专题' : 'View story'}：${group.title}`}
                  >
                    {group.coverImage && (
                      <div className="home-story-image">
                        <ArchiveImage
                          src={group.coverImage}
                          thumbnail={group.coverThumbnail}
                          width={group.coverWidth}
                          height={group.coverHeight}
                          alt={group.title}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    )}
                    <div>
                      <h3>{group.title}</h3>
                      <p>
                        {[
                          group.location,
                          `${group.photoCount} ${zh ? '张照片' : 'photographs'}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      <span className="home-text-link">
                        {zh ? '查看专题' : 'View story'} →
                      </span>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="home-empty">{t.gallery.noGroups}</p>
              )}
            </div>
          </div>
        </section>

        <section className="home-section" aria-labelledby="home-journal-title">
          <div className="home-section-heading">
            <div>
              <p className="archive-kicker">02 / JOURNAL</p>
              <h2 id="home-journal-title">
                {zh ? '最新随笔' : 'Latest journal'}
              </h2>
              <p className="home-section-description">
                {postCount}{' '}
                {zh
                  ? '篇随笔，记录影像之外的生活。'
                  : 'entries. Life beyond the frame.'}
              </p>
            </div>
            <Link className="home-section-link" href="/blog">
              {zh ? '查看全部随笔' : 'View all entries'} →
            </Link>
          </div>
          <div
            className={`home-journal-layout ${journalPhoto ? '' : 'home-journal-text'}`}
          >
            {journalPhoto && (
              <Link
                href="/blog"
                className="home-journal-cover home-image-link"
                aria-label={journalLabel}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={journalPhoto.imageUrl}
                  alt={journalPhoto.title || t.home.portal.blogLabel}
                  loading="lazy"
                  decoding="async"
                />
                <span className="home-image-caption">
                  {zh ? '生活的另一种记录' : 'Another way to remember'}
                  <span aria-hidden="true">→</span>
                </span>
              </Link>
            )}
            <div className="home-posts">
              {posts.length ? (
                posts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    className="home-post"
                    aria-label={`${zh ? '阅读全文' : 'Read article'}：${post.title}`}
                  >
                    <time dateTime={post.createdAt}>
                      {longDate(post.createdAt, lang)}
                    </time>
                    <h3>{post.title}</h3>
                    {post.excerpt && <p>{post.excerpt}</p>}
                    <span className="home-text-link">
                      {zh ? '阅读全文' : 'Read article'} →
                    </span>
                  </Link>
                ))
              ) : (
                <p className="home-empty">{t.blog.noPostsHint}</p>
              )}
            </div>
          </div>
        </section>

        <section
          className="home-about home-section"
          aria-labelledby="home-about-title"
        >
          <div>
            <p className="archive-kicker">03 / ABOUT</p>
            <h2 id="home-about-title">{displayName}</h2>
          </div>
          <div>
            <p>{bio || t.home.portal.bioFallback}</p>
            <Link className="home-section-link" href="/about">
              {zh ? '关于我' : 'About me'} →
            </Link>
          </div>
        </section>
        <footer className="home-footer">
          <div>
            <p className="home-signature">Where light meets words.</p>
            <p>{t.footer.copyright.replace('{year}', String(year))}</p>
            <PublicSecurityRecord />
          </div>
          <nav aria-label={zh ? '页脚导航' : 'Footer navigation'}>
            <Link href="/gallery">{t.header.gallery}</Link>
            <Link href="/blog">{t.header.blog}</Link>
            <Link href="/guestbook">{t.header.guestbook}</Link>
            <Link href="/about">{t.header.about}</Link>
            <Link href="/admin">{t.home.portal.adminNav}</Link>
          </nav>
        </footer>
      </div>
    </div>
  )
}
