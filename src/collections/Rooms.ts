import type { CollectionConfig } from 'payload'

import { adminsOnly } from '../access/roles'
import { DEFAULT_BREAK, MessageType } from '../live-state/break'
import { DEFAULT_RESOLUTION, RESOLUTION_OPTIONS } from '../rooms/resolution'
import { colorsField, imageFields, overlayTextsField, tipsField } from '../themes/fields'

/**
 * A room: one station's overlays. Rooms are changed only through Room
 * commands (`src/rooms/commands.ts`), which write with `overrideAccess`
 * after their own checks (0038). Nobody writes them through /admin or the
 * REST API.
 */
export const Rooms: CollectionConfig = {
  slug: 'rooms',
  admin: { useAsTitle: 'name' },
  access: {
    // Admins inspect raw rooms in /admin; members see them only through our
    // pages, which read with the Local API (0038).
    read: adminsOnly,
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
    colorsField,
    overlayTextsField,
    tipsField,
    ...imageFields,
    {
      // Room-only settings: what the dashboard offers this station (0008).
      // `createRoom` fills them with defaults.
      name: 'roomSettings',
      type: 'group',
      fields: [
        {
          // The OBS browser source size, as its 16:9 height (0018; issue 10,
          // Decisions). Overlays scale to their window; this feeds the OBS
          // hint and the too-short marquee warning.
          name: 'resolution',
          type: 'select',
          required: true,
          defaultValue: DEFAULT_RESOLUTION,
          options: RESOLUTION_OPTIONS,
        },
        { name: 'games', type: 'relationship', relationTo: 'games', hasMany: true },
        // The logos the scoreboard tab offers (issue 09, Decisions).
        { name: 'logos', type: 'upload', relationTo: 'logos', hasMany: true },
        {
          name: 'titlePresets',
          type: 'array',
          fields: [{ name: 'text', type: 'text', required: true }],
        },
      ],
    },
    // Who saved the customize page last, and when (issue 10, Decisions).
    { name: 'customizationSavedBy', type: 'relationship', relationTo: 'users' },
    { name: 'customizationSavedAt', type: 'date' },
    {
      name: 'liveScoreboard',
      type: 'group',
      fields: [
        { name: 'game', type: 'relationship', relationTo: 'games', required: true },
        // Empty: "No logo", and the overlay draws none (issue 09, Decisions).
        { name: 'logo', type: 'upload', relationTo: 'logos' },
        { name: 'p1Name', type: 'text', defaultValue: '' },
        { name: 'p2Name', type: 'text', defaultValue: '' },
        { name: 'p1Score', type: 'number', required: true, defaultValue: 0 },
        { name: 'p2Score', type: 'number', required: true, defaultValue: 0 },
        { name: 'title', type: 'text', defaultValue: '' },
        // Who saved last and when, for the dashboard only (0009, 0031).
        { name: 'savedBy', type: 'relationship', relationTo: 'users' },
        { name: 'savedAt', type: 'date' },
      ],
    },
    {
      name: 'liveBreak',
      type: 'group',
      fields: [
        {
          name: 'showMessage',
          type: 'checkbox',
          required: true,
          defaultValue: DEFAULT_BREAK.showMessage,
        },
        {
          name: 'messageType',
          type: 'select',
          required: true,
          defaultValue: DEFAULT_BREAK.messageType,
          options: MessageType.options,
        },
        { name: 'customAbove', type: 'text', defaultValue: DEFAULT_BREAK.customAbove },
        { name: 'customText', type: 'text', defaultValue: DEFAULT_BREAK.customText },
        // An absolute instant, never HH:MM (0010).
        { name: 'timerTarget', type: 'date' },
        {
          name: 'showTips',
          type: 'checkbox',
          required: true,
          defaultValue: DEFAULT_BREAK.showTips,
        },
        { name: 'savedBy', type: 'relationship', relationTo: 'users' },
        { name: 'savedAt', type: 'date' },
      ],
    },
  ],
}
