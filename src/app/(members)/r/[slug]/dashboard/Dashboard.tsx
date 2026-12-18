'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toBreakInput } from '@/dashboard/draft'
import { useDashboard } from '@/dashboard/useDashboard'
import type { DashboardSnapshot } from '@/rooms/snapshot'

import { saveBreakAction, saveScoreboardAction } from './actions'
import { BreakForm } from './BreakForm'
import { ScoreboardForm } from './ScoreboardForm'
import { SignInDialog } from '../../../_components/SignInDialog'

export function Dashboard({ slug, initial }: { slug: string; initial: DashboardSnapshot }) {
  const dashboard = useDashboard(slug, initial, {
    saveScoreboard: (values) => saveScoreboardAction(slug, values),
    // HH:MM as the member sees it, on this device's clock; the server turns
    // it into the stored instant (D7).
    saveBreak: (values) => saveBreakAction(slug, toBreakInput(values, Date.now())),
  })
  return (
    <>
      <Tabs defaultValue="scoreboard">
        <TabsList>
          <TabsTrigger value="scoreboard">Scoreboard</TabsTrigger>
          <TabsTrigger value="break">Break</TabsTrigger>
        </TabsList>
        <TabsContent value="scoreboard" className="pt-4">
          <ScoreboardForm tab={dashboard.scoreboard} status={dashboard.status} />
        </TabsContent>
        <TabsContent value="break" className="pt-4">
          <BreakForm tab={dashboard.break} status={dashboard.status} />
        </TabsContent>
      </Tabs>
      <SignInDialog
        open={dashboard.signIn.open}
        onOpenChange={dashboard.signIn.setOpen}
        onSignedIn={dashboard.signIn.onSignedIn}
      />
    </>
  )
}
