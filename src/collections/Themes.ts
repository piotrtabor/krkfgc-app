import type { CollectionConfig } from 'payload'

import { colorsField, imageFields, overlayTextsField, tipsField } from '../themes/fields'

/** A named bundle of look settings that rooms copy (0022). */
export const Themes: CollectionConfig = {
  slug: 'themes',
  admin: { useAsTitle: 'name' },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    colorsField,
    overlayTextsField,
    tipsField,
    ...imageFields,
  ],
}
