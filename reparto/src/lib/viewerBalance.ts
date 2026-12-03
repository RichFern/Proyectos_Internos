import type { Member, Space } from '../types'
import { computeBalances } from './balances'
import { currentMonth } from './format'
import { expenseSpaces } from './householdHub'
import { spaceForMonth } from './months'
import {
  applySettlementRecords,
  filterSettlementRecords,
} from './settlements'
export function findViewerMember(
  space: Space,
  myUid: string | null,
  viewerName: string | null,
): Member | null {
  if (myUid) {
    const byUid = space.members.find((member) => member.userUid === myUid)
    if (byUid) return byUid
  }
  const normalized = viewerName?.trim().toLowerCase()
  if (normalized) {
    const byName = space.members.find(
      (member) => member.name.trim().toLowerCase() === normalized,
    )
    if (byName) return byName
  }
  if (space.members.length === 1) return space.members[0]
  return null
}

export interface ViewerMonthTotals {
  youOwe: number
  owedToYou: number
  month: string
  spacesWithBalance: number
}

export function aggregateViewerMonthTotals(
  allSpaces: Space[],
  myUid: string | null,
  viewerName: string | null,
  month: string = currentMonth(),
): ViewerMonthTotals {
  let youOwe = 0
  let owedToYou = 0
  let spacesWithBalance = 0

  for (const space of expenseSpaces(allSpaces)) {
    const member = findViewerMember(space, myUid, viewerName)
    if (!member) continue

    const scoped = spaceForMonth(space, month)
    const records = filterSettlementRecords(space.settlementRecords ?? [], month)
    const balances = applySettlementRecords(
      computeBalances(scoped, month),
      records,
    )
    const mine = balances.find((row) => row.memberId === member.id)
    if (!mine || Math.abs(mine.net) < 0.005) continue

    spacesWithBalance += 1
    if (mine.net < 0) youOwe += -mine.net
    else owedToYou += mine.net
  }

  return { youOwe, owedToYou, month, spacesWithBalance }
}