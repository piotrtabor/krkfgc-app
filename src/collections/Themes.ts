import {
  APIError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
  ValidationError,
} from 'payload'

import type { Theme } from '@/payload-types'

import { colorsField, imageFields, overlayTextsField, tipsField } from '../themes/fields'
import { isSeededTheme } from '../themes/seeded'
import { ThemeName, themeValuesFromDoc, ThemeValues } from '../themes/values'

/**
 * Checks the whole theme with the customize page's schema (T3), which adds
 * what the shared fields can't check: at least one marquee image, and all
 * three box images for "Box images". Here and not on the fields, which Rooms
 * share with a looser rule (issue 11, Decisions).
 */
const validateThemeValues: CollectionBeforeChangeHook<Theme> = ({ data, originalDoc, req }) => {
  const theme = { ...originalDoc, ...data } as Theme
  const result = ThemeValues.safeParse(themeValuesFromDoc(theme))
  if (!result.success) {
    throw new ValidationError(
      {
        collection: 'themes',
        errors: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      req.t,
    )
  }
  return data
}

/**
 * A seeded theme can't be deleted (T2). A 409: the request is fine, the
 * theme is what stops it, as for a library item in use.
 */
const refuseDeleteSeeded: CollectionBeforeDeleteHook = async ({ req, id }) => {
  const theme = await req.payload.findByID({ collection: 'themes', id, depth: 0, req })
  if (isSeededTheme(theme.name)) {
    throw new APIError(`${theme.name} is a seeded theme, so it can't be deleted.`, 409, null, true)
  }
}

/** A named bundle of look settings that rooms copy (0022). */
export const Themes: CollectionConfig = {
  slug: 'themes',
  admin: { useAsTitle: 'name' },
  hooks: { beforeChange: [validateThemeValues], beforeDelete: [refuseDeleteSeeded] },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      // Save as theme's rule, so a theme made here loads and saves on the
      // customize page.
      hooks: {
        beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)],
      },
      validate: (
        value: string | null | undefined,
        { previousValue }: { previousValue?: string },
      ) => {
        const name = ThemeName.safeParse(value)
        if (!name.success) return name.error.issues[0].message
        // A seeded theme is recognized by its name (issue 11, Decisions).
        return !previousValue || value === previousValue || !isSeededTheme(previousValue)
          ? true
          : `${previousValue} is a seeded theme, so its name can't change.`
      },
    },
    colorsField,
    overlayTextsField,
    tipsField,
    ...imageFields,
  ],
}
