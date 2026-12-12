'use client'

import { Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

import { CreateRoomForm } from './CreateRoomForm'

/** The header's "+" button, which opens the new room form. */
export function NewRoomDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="icon" aria-label="New room" title="New room" />}>
        <Plus />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New room</DialogTitle>
        </DialogHeader>
        <CreateRoomForm />
      </DialogContent>
    </Dialog>
  )
}
