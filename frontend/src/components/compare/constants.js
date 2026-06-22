export function startOfDay(d) {
  const r = new Date(d)
  r.setHours(0, 0, 0, 0)
  return r
}

export function endOfDay(d) {
  const r = new Date(d)
  r.setHours(23, 59, 59, 999)
  return r
}

export function formatDateRangeLabel(from, to) {
  const fromDate = new Date(from).toLocaleDateString('zh-CN')
  const toDate = new Date(to).toLocaleDateString('zh-CN')
  return fromDate === toDate ? fromDate : `${fromDate} ~ ${toDate}`
}

export const QUICK_COMPARE_OPTIONS = [
  {
    key: 'yesterday_vs_daybefore',
    label: '昨天 vs 前天',
    getRange: () => {
      const now = new Date()
      const yesterday = new Date(now)
      yesterday.setDate(yesterday.getDate() - 1)
      const dayBefore = new Date(now)
      dayBefore.setDate(dayBefore.getDate() - 2)
      return {
        fromA: startOfDay(dayBefore).toISOString(),
        toA: endOfDay(dayBefore).toISOString(),
        fromB: startOfDay(yesterday).toISOString(),
        toB: endOfDay(yesterday).toISOString()
      }
    }
  },
  {
    key: 'thisweek_vs_lastweek',
    label: '本周 vs 上周',
    getRange: () => {
      const now = new Date()
      const dayOfWeek = now.getDay() || 7
      const thisMonday = new Date(now)
      thisMonday.setDate(now.getDate() - dayOfWeek + 1)
      const lastMonday = new Date(thisMonday)
      lastMonday.setDate(lastMonday.getDate() - 7)
      const lastSunday = new Date(thisMonday)
      lastSunday.setDate(lastSunday.getDate() - 1)
      const thisSunday = new Date(thisMonday)
      thisSunday.setDate(thisSunday.getDate() + 6)
      return {
        fromA: startOfDay(lastMonday).toISOString(),
        toA: endOfDay(lastSunday).toISOString(),
        fromB: startOfDay(thisMonday).toISOString(),
        toB: endOfDay(thisSunday > now ? now : thisSunday).toISOString()
      }
    }
  },
  {
    key: 'thismonth_vs_lastmonth',
    label: '本月 vs 上月',
    getRange: () => {
      const now = new Date()
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
      return {
        fromA: startOfDay(lastMonthStart).toISOString(),
        toA: endOfDay(lastMonthEnd).toISOString(),
        fromB: startOfDay(thisMonthStart).toISOString(),
        toB: endOfDay(now).toISOString()
      }
    }
  },
  {
    key: 'last24h_vs_prev24h',
    label: '近24h vs 前24h',
    getRange: () => {
      const now = new Date()
      const mid = new Date(now)
      mid.setDate(mid.getDate() - 1)
      const start = new Date(mid)
      start.setDate(start.getDate() - 1)
      return {
        fromA: start.toISOString(),
        toA: mid.toISOString(),
        fromB: mid.toISOString(),
        toB: now.toISOString()
      }
    }
  }
]

export const COMPARISON_COLORS = {
  periodA: { primary: '#6366f1', secondary: '#818cf8' },
  periodB: { primary: '#f59e0b', secondary: '#fbbf24' },
  divider: '#9ca3af',
  significantUp: '#dc2626',
  significantDown: '#059669'
}
