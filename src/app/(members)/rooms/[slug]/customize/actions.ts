'use server'

import { actingMember } from '@/access/session'
import { loadTheme, saveAsTheme, type SaveAsThemeInput, saveCustomization } from '@/rooms/commands'
import type { CustomizationDraft } from '@/rooms/customization'

// One-line adapters over the commands (0038).
export async function saveCustomizationAction(slug: string, input: CustomizationDraft) {
  return saveCustomization(await actingMember(), slug, input)
}

export async function loadThemeAction(name: string) {
  return loadTheme(await actingMember(), { name })
}

export async function saveAsThemeAction(slug: string, input: SaveAsThemeInput) {
  return saveAsTheme(await actingMember(), slug, input)
}
