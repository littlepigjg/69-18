import React, { useEffect, useState, useRef, useCallback } from 'react'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, Filler, BarElement
} from 'chart.js'
import { Line, Bar } from 'react-chartjs-2'
import html2canvas from 'html2canvas'
import { getAvailabilityColor } from '../lib/constants'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler, BarElement)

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

function startOfDay(d) {
  const r = new Date(d)
  r.setHours(0, 0, 0, 0)
  return r
}

function endOfDay(d) {
  const r = new Date(d)
  r.setHours(23, 59, 59, 999)
  return r
}

function formatDateRangeLabel(from, to) {
  const fromDate = new Date(from).toLocaleDateString('zh-CN')
  const toDate = new Date(to).toLocaleDateString('zh-CN')
  return fromDate === toDate ? fromDate : `${fromDate} ~ ${toDate}`
}

function buildComparisonLineData(periodData, label, primaryColor, secondaryColor) {
  const availabilityData = periodData.map(d => (d.checks > 0 ? d.availability : null))
  const responseData = periodData.map(d => (d.checks > 0 ? d.avgResponseTime : null))
  return {
    labels: periodData.map(d => d.timestamp),
    datasets: [
      {
        label: `${label} - 可用率 (%)`,
        data: availabilityData,
        borderColor: primaryColor,
        backgroundColor: primaryColor + '22',
        yAxisID: 'y',
        fill: true,
        tension: 0.3,
        pointRadius: 0,
        spanGaps: false,
        segment: {
          borderDash: (ctx) => {
            if (ctx.p0.parsed.y === null || ctx.p1.parsed.y === null) return [4, 4]
            return undefined
          }
        }
      },
      {
        label: `${label} - 响应时间 (ms)`,
        data: responseData,
        borderColor: secondaryColor,
        backgroundColor: 'transparent',
        yAxisID: 'y1',
        borderDash: [4, 4],
        pointRadius: 0,
        spanGaps: false,
        segment: {
          borderDash: (ctx) => {
            if (ctx.p0.parsed.y === null || ctx.p1.parsed.y === null) return [6, 3]
            return [4, 4]
          }
        }
      }
    ]
  }
}

const comparisonLineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'top', labels: { font: { size: 11 } } },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          if (ctx.parsed.y === null) return `${ctx.dataset.label}: 无数据`
          return `${ctx.dataset.label}: ${typeof ctx.parsed.y === 'number' ? ctx.parsed.y.toFixed(1) : ctx.parsed.y}`
        }
      }
    }
  },
  scales: {
    y: {
      type: 'linear', position: 'left', min: 0, max: 100,
      title: { display: true, text: '可用率 %', font: { size: 11 } }
    },
    y1: {
      type: 'linear', position: 'right',
      grid: { drawOnChartArea: false },
      title: { display: true, text: '响应 ms', font: { size: 11 } }
    },
    x: {
      ticks: { maxTicksLimit: 8, font: { size: 10 } }
    }
  }
}

function MetricCard({ label, valueA, valueB, diff, pctChange, unit, viewMode, hasDataA, hasDataB, invertColor = false }) {
  const isSignificant = Math.abs(pctChange) > 10
  const positive = diff > 0

  const diffColor = (() => {
    if (!hasDataA || !hasDataB) return '#9ca3af'
    if (!isSignificant) return '#6b7280'
    if (invertColor) return positive ? '#dc2626' : '#059669'
    return positive ? '#dc2626' : '#059669'
  })()

  const diffDisplay = (() => {
    if (!hasDataA || !hasDataB) return '数据不足'
    const sign = diff > 0 ? '+' : ''
    if (viewMode === 'relative') {
      return `${sign}${pctChange.toFixed(1)}%`
    }
    return `${sign}${typeof diff === 'number' && diff % 1 !== 0 ? diff.toFixed(1) : diff}${unit}`
  })()

  const arrowSymbol = (() => {
    if (!hasDataA || !hasDataB || Math.abs(diff) < 0.01) return ''
    if (!isSignificant) return ''
    return diff > 0 ? ' ↑' : ' ↓'
  })()

  const formatValue = (v) => {
    if (typeof v !== 'number') return v
    return v % 1 !== 0 ? v.toFixed(1) : v
  }

  return (
    <div style={{
      background: '#f9fafb',
      padding: 14,
      borderRadius: 10,
      border: isSignificant ? `2px solid ${diffColor}33` : '2px solid transparent'
    }}>
      <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 8 }}>{label}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 2 }}>时段A</div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>
            {hasDataA ? `${formatValue(valueA)}${unit}` : '—'}
          </div>
        </div>
        <div style={{ textAlign: 'center', flex: 1.2 }}>
          <div style={{ fontSize: 11, color: diffColor, fontWeight: isSignificant ? 700 : 500 }}>
            {diffDisplay}{arrowSymbol}
          </div>
        </div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 2 }}>时段B</div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>
            {hasDataB ? `${formatValue(valueB)}${unit}` : '—'}
          </div>
        </div>
      </div>
    </div>
  )
}

export function ComparisonMetrics({ statsA, statsB, viewMode }) {
  const availDiff = statsB.avgAvailability - statsA.avgAvailability
  const availPctChange = statsA.avgAvailability > 0
    ? (availDiff / statsA.avgAvailability) * 100
    : 0

  const rtDiff = statsB.avgResponseTime - statsA.avgResponseTime
  const rtPctChange = statsA.avgResponseTime > 0
    ? (rtDiff / statsA.avgResponseTime) * 100
    : 0

  const faultDiff = statsB.faultCount - statsA.faultCount
  const faultPctChange = statsA.faultCount > 0
    ? (faultDiff / statsA.faultCount) * 100
    : (faultDiff > 0 ? 100 : 0)

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr 1fr 1fr',
      gap: 12,
      marginTop: 16,
      marginBottom: 12
    }}>
      <MetricCard
        label="平均可用率"
        valueA={statsA.avgAvailability}
        valueB={statsB.avgAvailability}
        diff={availDiff}
        pctChange={availPctChange}
        unit="%"
        viewMode={viewMode}
        hasDataA={statsA.hasData}
        hasDataB={statsB.hasData}
        invertColor
      />
      <MetricCard
        label="平均响应时间"
        valueA={statsA.avgResponseTime}
        valueB={statsB.avgResponseTime}
        diff={rtDiff}
        pctChange={rtPctChange}
        unit="ms"
        viewMode={viewMode}
        hasDataA={statsA.hasData}
        hasDataB={statsB.hasData}
      />
      <MetricCard
        label="故障次数"
        valueA={statsA.faultCount}
        valueB={statsB.faultCount}
        diff={faultDiff}
        pctChange={faultPctChange}
        unit="次"
        viewMode={viewMode}
        hasDataA={statsA.hasData}
        hasDataB={statsB.hasData}
        invertColor
      />
    </div>
  )
}

export function generateComparisonSummary(statsA, statsB, periodALabel, periodBLabel) {
  const parts = []

  if (!statsA.hasData || !statsB.hasData) {
    const missingPeriod = statsA.hasData ? periodBLabel : periodALabel
    return `${missingPeriod}数据不足，无法完成对比。可能原因：该时段内无监控数据。`
  }

  const availDiff = statsB.avgAvailability - statsA.avgAvailability
  if (Math.abs(availDiff) >= 0.01) {
    const direction = availDiff > 0 ? '提升' : '下降'
    parts.push(`${periodBLabel}可用率较${periodALabel}${direction}${Math.abs(availDiff).toFixed(2)}个百分点`)
  } else {
    parts.push(`${periodBLabel}可用率与${periodALabel}持平`)
  }

  const rtDiff = statsB.avgResponseTime - statsA.avgResponseTime
  if (Math.abs(rtDiff) >= 1) {
    const direction = rtDiff > 0 ? '增加' : '减少'
    parts.push(`响应时间${direction}${Math.abs(Math.round(rtDiff))}毫秒`)
  }

  const faultDiff = statsB.faultCount - statsA.faultCount
  if (faultDiff !== 0) {
    const direction = faultDiff > 0 ? '增加' : '减少'
    parts.push(`故障次数${direction}${Math.abs(faultDiff)}次`)
  }

  return parts.join('，') + '。'
}

const dateInputStyle = {
  padding: '5px 8px',
  borderRadius: 6,
  border: '1px solid #d1d5db',
  fontSize: 12,
  width: '100%',
  minWidth: 0
}

function QuickCompareSelector({ value, onChange, onCustomClick, useCustom }) {
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {QUICK_COMPARE_OPTIONS.map(opt => (
        <button
          key={opt.key}
          onClick={() => onChange(opt.key)}
          style={{
            padding: '6px 14px', borderRadius: 6, border: '1px solid',
            borderColor: !useCustom && value === opt.key ? '#6366f1' : '#e5e7eb',
            background: !useCustom && value === opt.key ? '#eef2ff' : '#fff',
            color: !useCustom && value === opt.key ? '#4f46e5' : '#374151',
            cursor: 'pointer', fontSize: 13, fontWeight: !useCustom && value === opt.key ? 600 : 400
          }}
        >
          {opt.label}
        </button>
      ))}
      <button
        onClick={onCustomClick}
        style={{
          padding: '6px 14px', borderRadius: 6, border: '1px solid',
          borderColor: useCustom ? '#6366f1' : '#e5e7eb',
          background: useCustom ? '#eef2ff' : '#fff',
          color: useCustom ? '#4f46e5' : '#374151',
          cursor: 'pointer', fontSize: 13, fontWeight: useCustom ? 600 : 400
        }}
      >
        自定义时段
      </button>
    </div>
  )
}

function ViewModeToggle({ value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <button
        onClick={() => onChange('absolute')}
        style={{
          padding: '5px 12px', borderRadius: 6, border: 'none',
          background: value === 'absolute' ? '#374151' : '#f3f4f6',
          color: value === 'absolute' ? '#fff' : '#374151',
          cursor: 'pointer', fontSize: 12
        }}
      >
        绝对值对比
      </button>
      <button
        onClick={() => onChange('relative')}
        style={{
          padding: '5px 12px', borderRadius: 6, border: 'none',
          background: value === 'relative' ? '#374151' : '#f3f4f6',
          color: value === 'relative' ? '#fff' : '#374151',
          cursor: 'pointer', fontSize: 12
        }}
      >
        相对变化率
      </button>
    </div>
  )
}

export default function ComparisonChart({ serviceId }) {
  const [quickKey, setQuickKey] = useState('yesterday_vs_daybefore')
  const [viewMode, setViewMode] = useState('absolute')
  const [compareData, setCompareData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [customRange, setCustomRange] = useState({ fromA: '', toA: '', fromB: '', toB: '' })
  const [useCustom, setUseCustom] = useState(false)
  const [pendingCustom, setPendingCustom] = useState({ fromA: '', toA: '', fromB: '', toB: '' })
  const exportRef = useRef(null)
  const [exporting, setExporting] = useState(false)

  const fetchComparison = useCallback((fromA, toA, fromB, toB) => {
    setLoading(true)
    const url = `/api/services/${serviceId}/trend-compare?fromA=${encodeURIComponent(fromA)}&toA=${encodeURIComponent(toA)}&fromB=${encodeURIComponent(fromB)}&toB=${encodeURIComponent(toB)}`
    fetch(url)
      .then(r => r.json())
      .then(d => {
        setCompareData(d)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [serviceId])

  useEffect(() => {
    if (useCustom) return
    const opt = QUICK_COMPARE_OPTIONS.find(o => o.key === quickKey)
    if (opt) {
      const range = opt.getRange()
      fetchComparison(range.fromA, range.toA, range.fromB, range.toB)
    }
  }, [serviceId, quickKey, useCustom, fetchComparison])

  const handleCustomClick = () => {
    if (!useCustom) {
      setPendingCustom({ fromA: '', toA: '', fromB: '', toB: '' })
    }
    setUseCustom(true)
  }

  const handleQuickSelect = (key) => {
    setQuickKey(key)
    setUseCustom(false)
  }

  const handlePendingChange = (field, value) => {
    setPendingCustom(prev => ({ ...prev, [field]: value }))
  }

  const canApplyCustom = pendingCustom.fromA && pendingCustom.toA && pendingCustom.fromB && pendingCustom.toB

  const handleApplyCustom = () => {
    if (!canApplyCustom) return
    const toISO = (localStr) => new Date(localStr).toISOString()
    const fromA = toISO(pendingCustom.fromA)
    const toA = toISO(pendingCustom.toA)
    const fromB = toISO(pendingCustom.fromB)
    const toB = toISO(pendingCustom.toB)
    setCustomRange({ fromA, toA, fromB, toB })
    fetchComparison(fromA, toA, fromB, toB)
  }

  const periodALabel = compareData
    ? formatDateRangeLabel(compareData.periodA.from, compareData.periodA.to)
    : '时段A'

  const periodBLabel = compareData
    ? formatDateRangeLabel(compareData.periodB.from, compareData.periodB.to)
    : '时段B'

  const handleExport = useCallback(async () => {
    if (!exportRef.current || exporting) return
    setExporting(true)
    try {
      const canvas = await html2canvas(exportRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        logging: false
      })
      const link = document.createElement('a')
      link.download = `comparison-${serviceId}-${Date.now()}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (e) {
      console.error('Export failed:', e)
    } finally {
      setExporting(false)
    }
  }, [serviceId, exporting])

  const summary = compareData
    ? generateComparisonSummary(compareData.periodA.stats, compareData.periodB.stats, periodALabel, periodBLabel)
    : ''

  const dataA = compareData?.periodA?.data || []
  const dataB = compareData?.periodB?.data || []
  const statsA = compareData?.periodA?.stats || { avgAvailability: 0, avgResponseTime: 0, totalChecks: 0, faultCount: 0, hasData: false }
  const statsB = compareData?.periodB?.stats || { avgAvailability: 0, avgResponseTime: 0, totalChecks: 0, faultCount: 0, hasData: false }

  const lineDataA = buildComparisonLineData(dataA, '时段A', '#6366f1', '#818cf8')
  const lineDataB = buildComparisonLineData(dataB, '时段B', '#f59e0b', '#fbbf24')

  const chartOptionsA = {
    ...comparisonLineOptions,
    plugins: {
      ...comparisonLineOptions.plugins,
      title: { display: true, text: `时段A: ${periodALabel}`, font: { size: 13, weight: 600 } }
    }
  }
  const chartOptionsB = {
    ...comparisonLineOptions,
    plugins: {
      ...comparisonLineOptions.plugins,
      title: { display: true, text: `时段B: ${periodBLabel}`, font: { size: 13, weight: 600 } }
    }
  }

  const barDataA = {
    labels: dataA.map(d => d.timestamp),
    datasets: [{
      data: dataA.map(d => d.checks > 0 ? 1 : 0),
      backgroundColor: dataA.map(d => d.checks > 0 ? getAvailabilityColor(d.availability, true) : '#e5e7eb'),
      barPercentage: 1,
      categoryPercentage: 1,
      borderWidth: 0
    }]
  }

  const barDataB = {
    labels: dataB.map(d => d.timestamp),
    datasets: [{
      data: dataB.map(d => d.checks > 0 ? 1 : 0),
      backgroundColor: dataB.map(d => d.checks > 0 ? getAvailabilityColor(d.availability, true) : '#e5e7eb'),
      barPercentage: 1,
      categoryPercentage: 1,
      borderWidth: 0
    }]
  }

  const miniBarOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    scales: {
      x: { display: false },
      y: { display: false, max: 1 }
    }
  }

  const hasMissingA = dataA.some(d => d.checks === 0)
  const hasMissingB = dataB.some(d => d.checks === 0)

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>快捷对比</div>
        <div style={{ marginBottom: 12 }}>
          <QuickCompareSelector
            value={quickKey}
            onChange={handleQuickSelect}
            onCustomClick={handleCustomClick}
            useCustom={useCustom}
          />
        </div>

        {useCustom && (
          <div style={{ background: '#f9fafb', padding: 14, borderRadius: 10, marginBottom: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#6366f1' }}>时段A（基准）</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="datetime-local"
                    value={pendingCustom.fromA}
                    onChange={e => handlePendingChange('fromA', e.target.value)}
                    style={dateInputStyle}
                  />
                  <span style={{ color: '#9ca3af' }}>至</span>
                  <input
                    type="datetime-local"
                    value={pendingCustom.toA}
                    onChange={e => handlePendingChange('toA', e.target.value)}
                    style={dateInputStyle}
                  />
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#f59e0b' }}>时段B（对比）</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="datetime-local"
                    value={pendingCustom.fromB}
                    onChange={e => handlePendingChange('fromB', e.target.value)}
                    style={dateInputStyle}
                  />
                  <span style={{ color: '#9ca3af' }}>至</span>
                  <input
                    type="datetime-local"
                    value={pendingCustom.toB}
                    onChange={e => handlePendingChange('toB', e.target.value)}
                    style={dateInputStyle}
                  />
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <button
                onClick={handleApplyCustom}
                disabled={!canApplyCustom}
                style={{
                  padding: '6px 18px', borderRadius: 6, border: 'none',
                  background: canApplyCustom ? '#6366f1' : '#d1d5db',
                  color: '#fff',
                  cursor: canApplyCustom ? 'pointer' : 'not-allowed',
                  fontSize: 13, fontWeight: 600
                }}
              >
                应用对比
              </button>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
          <ViewModeToggle value={viewMode} onChange={setViewMode} />
          <button
            onClick={handleExport}
            disabled={exporting || !compareData}
            style={{
              padding: '5px 12px', borderRadius: 6, border: '1px solid #e5e7eb',
              background: '#fff', color: '#374151',
              cursor: exporting || !compareData ? 'not-allowed' : 'pointer',
              fontSize: 12,
              opacity: exporting || !compareData ? 0.6 : 1
            }}
          >
            {exporting ? '导出中...' : '📷 导出图片'}
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: 40, color: '#9ca3af' }}>加载对比数据中...</div>
      )}

      {!loading && compareData && (
        <>
          <ComparisonMetrics statsA={statsA} statsB={statsB} viewMode={viewMode} />

          {summary && (
            <div style={{
              background: '#eff6ff', border: '1px solid #bfdbfe',
              borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 13, color: '#1e40af'
            }}>
              <span style={{ fontWeight: 600 }}>对比摘要：</span>{summary}
            </div>
          )}

          <div ref={exportRef} style={{ background: '#fff', padding: 12, borderRadius: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 0, minHeight: 300 }}>
              <div>
                <div style={{ height: 260 }}>
                  <Line data={lineDataA} options={chartOptionsA} />
                </div>
                <div style={{ height: 32 }}>
                  <Bar data={barDataA} options={miniBarOpts} />
                </div>
              </div>

              <div style={{
                width: 3,
                background: 'linear-gradient(to bottom, #e5e7eb, #9ca3af, #e5e7eb)',
                margin: '10px 4px',
                borderRadius: 2
              }} />

              <div>
                <div style={{ height: 260 }}>
                  <Line data={lineDataB} options={chartOptionsB} />
                </div>
                <div style={{ height: 32 }}>
                  <Bar data={barDataB} options={miniBarOpts} />
                </div>
              </div>
            </div>
          </div>

          {(hasMissingA || hasMissingB) && (
            <div style={{
              marginTop: 12, padding: 10, background: '#fefce8',
              borderRadius: 8, border: '1px solid #fef08a', fontSize: 12, color: '#854d0e'
            }}>
              <span style={{ fontWeight: 600 }}>⚠ 数据缺失：</span>
              {hasMissingA && ' 时段A存在无数据区间（图中以虚线表示），可能原因：该时段监控未运行或数据被清理。'}
              {hasMissingA && hasMissingB && ' '}
              {hasMissingB && ' 时段B存在无数据区间（图中以虚线表示），可能原因：该时段监控未运行或数据被清理。'}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 10, fontSize: 11, color: '#9ca3af' }}>
            <span><span style={{ display: 'inline-block', width: 12, height: 3, background: '#6366f1', borderRadius: 1, marginRight: 4, verticalAlign: 'middle' }} />时段A曲线</span>
            <span><span style={{ display: 'inline-block', width: 12, height: 3, background: '#f59e0b', borderRadius: 1, marginRight: 4, verticalAlign: 'middle' }} />时段B曲线</span>
            <span><span style={{ display: 'inline-block', width: 12, borderTop: '2px dashed #9ca3af', marginRight: 4, verticalAlign: 'middle' }} />虚线 = 数据缺失</span>
            <span>差异 &gt;10% 以箭头和颜色醒目标注</span>
          </div>
        </>
      )}
    </div>
  )
}
