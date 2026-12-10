import type { CollectionConfig } from 'payload'

import { coloursField } from '../themes/fields'

/**
 * A room: one station's overlays. Rooms are changed only through Room
 * commands (`src/rooms/commands.ts`), which write with `overrideAccess`
 * after their own checks (0038). Nobody writes them through /admin or the
 * REST and GraphQL APIs.
 */
export const Rooms: CollectionConfig = {
  slug: 'rooms',
  admin: { useAsTitle: 'name' },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'name', type: 'text', required: true },
    { name: 'createdBy', type: 'relationship', relationTo: 'users' },
    // The name of the theme the room's look was copied from (R1).
    { name: 'themeName', type: 'text', required: true },
    // The room's own copy of the theme (0022).
    coloursField,
    {
      name: 'liveScoreboard',
      type: 'group',
      fields: [
        { name: 'game', type: 'relationship', relationTo: 'games', required: true },
        { name: 'p1Name', type: 'text', defaultValue: '' },
        { name: 'p2Name', type: 'text', defaultValue: '' },
        { name: 'p1Score', type: 'number', required: true, defaultValue: 0 },
        { name: 'p2Score', type: 'number', required: true, defaultValue: 0 },
      ],
    },
  ],
}
