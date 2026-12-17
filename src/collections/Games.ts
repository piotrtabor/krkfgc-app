import type { CollectionConfig } from 'payload'

import { notifyUsersOnChange, refuseDeleteInUse } from './library/hooks'

/** A fighting game (0034). */
export const Games: CollectionConfig = {
  slug: 'games',
  admin: { useAsTitle: 'name' },
  access: {
    read: () => true,
  },
  hooks: {
    beforeDelete: [refuseDeleteInUse('games')],
    afterChange: [notifyUsersOnChange('games')],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'shortCode', type: 'text', required: true, unique: true, index: true },
    {
      // The picture behind the boxes in the dashboard's preview (D2). Checked
      // on save rather than `required`, which would make the column NOT NULL:
      // games saved before issue 09 have none (issue 09, Decisions).
      name: 'screenshot',
      type: 'upload',
      relationTo: 'game-screenshots',
      validate: (value: unknown) => (value ? true : 'A game needs a screenshot.'),
    },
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
