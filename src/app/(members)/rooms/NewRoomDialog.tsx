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

/** The "New room" button above the search, which opens the new room form. */
export function NewRoomDialog({ themes }: { themes: string[] }) {
  return (
    <Dialog>
      <DialogTrigger render={<Button className="self-start" />}>
        <Plus /> New room
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New room</DialogTitle>
        </DialogHeader>
        <CreateRoomForm themes={themes} />
      </DialogContent>
    </Dialog>
  )
}
