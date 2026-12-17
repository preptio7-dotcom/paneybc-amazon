import type { MetadataRoute } from 'next'
import { BlogPostStatus, BlogPostVisibility } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { resolveBlogFeatureVisibility } from '@/lib/blog-server-viewer'
import { canViewBlogFeature } from '@/lib/blog-visibility'

const BASE_URL = 'https://preptio.com'
export const revalidate = 3600
export const runtime = 'nodejs'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  let blogEnabled = false
  try {
    blogEnabled = canViewBlogFeature(await resolveBlogFeatureVisibility(), null)
  } catch {
    blogEnabled = false
  }

  // Public-facing pages only.
  const staticRoutes = [
    '/',
    '/pricing',
    '/about',
    '/community',
    '/subjects',
    '/subjects/BAEIVII',
    '/subjects/BAEIV2E',
    '/subjects/QAFB',
    '/subjects/FOA',
    '/blog',
    '/demo',
    '/contact',
  ]

  const visibleStaticRoutes = blogEnabled ? staticRoutes : staticRoutes.filter((route) => route !== '/blog')
  const staticEntries: MetadataRoute.Sitemap = visibleStaticRoutes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: now,
    changeFrequency:
      route === '/blog'
        ? 'daily'
        : route === '/'
          ? 'weekly'
          : 'monthly',
    priority:
      route === '/'
        ? 1
        : route === '/subjects' || route === '/blog' || route === '/community'
          ? 0.9
          : route === '/about'
            ? 0.8
            : route === '/ambassador'
              ? 0.7
              : route === '/contact'
                ? 0.6
                : 0.5,
  }))

  try {
    if (!blogEnabled) return staticEntries

    // Blog post URLs are added automatically when published public posts exist.
    // For now, if there are no published posts, only /blog listing remains in sitemap.
    const posts = await prisma.blogPost.findMany({
      where: {
        status: BlogPostStatus.published,
        visibility: BlogPostVisibility.public,
        publishedAt: { lte: new Date() },
      },
      select: {
        slug: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    })

    const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
      url: `${BASE_URL}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }))

    return [...staticEntries, ...postEntries]
  } catch (error) {
    console.error('Failed to build dynamic sitemap blog entries:', error)
    return staticEntries
  }
}
