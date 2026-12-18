import { Mail } from 'lucide-react'
import Image from 'next/image'
import type { ReactNode } from 'react'

import type { Actor } from '@/access/actor'
import bijatykiLogo from '@/assets/bijatyki.png'
import discordLogo from '@/assets/discord.svg'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

import { SignOutButton } from './login/SignOutButton'

/**
 * The frame of every members' page: the logo and title, the page in one
 * card (edge to edge on a phone), and the KRK FGC links (U2). The header's
 * right side is the member's own area; page actions go in the page.
 */
export function MembersShell({
  title,
  member,
  className,
  children,
}: {
  title: string
  member?: Actor
  /** For a page that needs a wider card, such as the dashboard's preview. */
  className?: string
  children: ReactNode
}) {
  return (
    <div className="min-h-svh xl:p-10">
      <Card
        className={cn(
          'mx-auto max-w-3xl gap-0 rounded-none py-0 ring-0 xl:rounded-xl xl:ring-1',
          className,
        )}
      >
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-secondary p-4">
          <Image src={bijatykiLogo} alt="Bijatyki w Krakowie" className="h-auto w-16" priority />
          <h1 className="text-2xl font-semibold">{title}</h1>
          {member && (
            <div className="ml-auto flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Signed in as {member.displayName}
              </span>
              <SignOutButton />
            </div>
          )}
        </header>
        <main className="flex flex-col gap-6 p-4">{children}</main>
        <footer className="flex flex-wrap gap-2 bg-secondary p-2">
          <a href="https://krkfgc.pl" className={buttonVariants({ variant: 'link' })}>
            krkfgc.pl
            <Image src={discordLogo} alt="" className="size-5" />
          </a>
          <a href="mailto:lll@krkfgc.pl" className={buttonVariants({ variant: 'link' })}>
            lll@krkfgc.pl
            <Mail />
          </a>
        </footer>
      </Card>
    </div>
  )
}
