import path from 'node:path'
import { APIError, type CollectionBeforeOperationHook, type CollectionConfig } from 'payload'

import { notifyUsersOnChange, refuseDeleteInUse } from './hooks'
import type { LibraryCollection } from './usages'

/** Uploads are at most 10 MB (L5, 0016). Payload refuses a larger one with a 413. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

/**
 * Where uploaded files live: `media/` in the working folder, which is a
 * Docker volume in production (issue 09, Decisions). Tests point
 * `MEDIA_DIR` elsewhere, so they never mix with development uploads.
 */
const mediaDir = () => process.env.MEDIA_DIR ?? path.resolve(process.cwd(), 'media')

/**
 * Every uploaded file is served sandboxed, so a script hidden in an SVG
 * can't run on our domain, where member sessions live (L6, 0021). It
 * replaces the narrower policy Payload sends for SVGs only. Images in `<img>`
 * or a CSS background, as the overlays use them, are unaffected.
 */
function sandboxed(headers: Headers) {
  headers.set('Content-Security-Policy', 'sandbox')
  headers.set('X-Content-Type-Options', 'nosniff')
  return headers
}

/**
 * Refuses an SVG with no size before Payload's own probe does, which would
 * only say "There was a problem while uploading the file" (issue 09,
 * Decisions). Without a size the overlays can't lay the image out. A width
 * or height in percent is no size, as in Payload's own probe.
 */
const refuseUnsizedSvg: CollectionBeforeOperationHook = ({ req }) => {
  const file = req.file
  if (!file || file.mimetype !== 'image/svg+xml') return
  const root = /<svg\b[^>]*>/i.exec(file.data.toString('utf8'))?.[0] ?? ''
  const hasLength = (name: string) => {
    const value = new RegExp(`\\s${name}\\s*=\\s*["']\\s*([^"']*)`, 'i').exec(root)?.[1] ?? ''
    return /^[\d.]/.test(value) && !value.trim().endsWith('%')
  }
  const sized = hasLength('width') && hasLength('height')
  if (!sized && !/\sviewBox=/i.test(root)) {
    throw new APIError(
      'This SVG has no size. Give its <svg> element a width and height, or a viewBox.',
      400,
      null,
      true,
    )
  }
}

/**
 * A library collection of images (0007). Any member manages them in /admin
 * (0024); anyone can read them, because the public overlays show them.
 * Payload reads each image's size from its header bytes, without sharp
 * (0052), and SVG is allowed (0021).
 */
export function libraryUpload(
  slug: Exclude<LibraryCollection, 'games'>,
  label: string,
): CollectionConfig {
  return {
    slug,
    labels: { singular: label, plural: `${label}s` },
    admin: { useAsTitle: 'name' },
    access: {
      read: () => true,
      create: ({ req }) => Boolean(req.user),
      update: ({ req }) => Boolean(req.user),
      delete: ({ req }) => Boolean(req.user),
    },
    hooks: {
      beforeOperation: [refuseUnsizedSvg],
      beforeDelete: [refuseDeleteInUse(slug)],
      afterChange: [notifyUsersOnChange(slug)],
    },
    upload: {
      staticDir: path.join(mediaDir(), slug),
      mimeTypes: ['image/*'],
      modifyResponseHeaders: ({ headers }) => sandboxed(headers),
    },
    fields: [{ name: 'name', type: 'text', required: true }],
  }
}
