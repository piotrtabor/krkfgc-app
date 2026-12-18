'use server'

import { actingMember } from '@/access/session'
import { saveCustomization } from '@/rooms/commands'
import type { CustomizationDraft } from '@/rooms/customization'

// A one-line adapter over the command (0038).
export async function saveCustomizationAction(slug: string, input: CustomizationDraft) {
  return saveCustomization(await actingMember(), slug, input)
}
