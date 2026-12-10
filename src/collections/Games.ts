import type { CollectionConfig } from 'payload'

/**
 * A fighting game (0034). Slice 01 keeps only what the scoreboard overlay
 * needs; the dashboard screenshot and editing in /admin arrive in issues 06
 * and 09.
 */
export const Games: CollectionConfig = {
  slug: 'games',
  admin: { useAsTitle: 'name' },
  access: {
    read: () => true,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'shortCode', type: 'text', required: true, unique: true, index: true },
    {
      // The numbers that line the scoreboard up with the game's own HUD.
      name: 'hudLayout',
      type: 'group',
      fields: [
        { name: 'playersTop', type: 'number', required: true, defaultValue: 0 },
        { name: 'playersGap', type: 'number', required: true, defaultValue: 400 },
        { name: 'titleTop', type: 'number', required: true, defaultValue: 0 },
        { name: 'logoTop', type: 'number', required: true, defaultValue: 922 },
      ],
    },
  ],
}
