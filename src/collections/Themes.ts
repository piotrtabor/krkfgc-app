import type { CollectionConfig } from 'payload'

import { coloursField } from '../themes/fields'

/**
 * A named bundle of look settings that rooms copy (0022). Slice 01 has the
 * scoreboard colours; the rest of the theme arrives in issues 07, 10 and 11.
 */
export const Themes: CollectionConfig = {
  slug: 'themes',
  admin: { useAsTitle: 'name' },
  fields: [{ name: 'name', type: 'text', required: true, unique: true }, coloursField],
}
