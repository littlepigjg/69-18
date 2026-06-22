import React, { useEffect, useState, useRef, useCallback } from 'react'
import { QUICK_COMPARE_OPTIONS, formatDateRangeLabel } from './compare/constants.js'
import QuickCompareSelector from './compare/QuickCompareSelector.jsx'
import ViewModeToggle from './compare/ViewModeToggle.jsx'
import ComparisonMetrics from './compare/ComparisonMetrics.jsx'
import SideBySideCharts from './compare/SideBySideCharts.jsx'
import { generateComparisonSummary } from './compare/summary.js'
import { exportComparisonImage } from './compare/exportUtils.js'

const dateInputStyle = {
  padding: '5px 8px',
  borderRadius: 6,
  border: '1px solid #d1d5db',
  fontSize: 12,
  width: '100%',
  minWidth: 0
}

const EMPTY_STATS = { avgAvailability: 0, avgResponseTime: 0, totalChecks: 0, faultCount: 0, hasData: false }

export default function ComparisonChart({ serviceId }) {
  const [quickKey, setQuickKey] = useState('yesterday_vs_daybefore')
  const [viewMode, setViewMode] = useState('absolute')
  const [compareData, setCompareData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [useCustom, setUseCustom] = useState(false)
  const [pendingCustom, setPendingCustom] = useState({ fromA: '', toA: '', fromB: '', toB: '' })
  const [exporting, setExporting] = useState(false)
  const chartsRef = useRef(null)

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
    fetchComparison(
      toISO(pendingCustom.fromA), toISO(pendingCustom.toA),
      toISO(pendingCustom.fromB), toISO(pendingCustom.toB)
    )
  }

  const handleExport = useCallback(async () => {
    if (!chartsRef.current || exporting) return
    setExporting(true)
    try {
      await new Promise(r => setTimeout(r, 300))
      exportComparisonImage(chartsRef.current, serviceId)
    } catch (e) {
      console.error('Export failed:', e)
    } finally {
      setExporting(false)
    }
  }, [serviceId, exporting])

  const periodALabel = compareData
    ? formatDateRangeLabel(compareData.periodA.from, compareData.periodA.to)
    : '时段A'

  const periodBLabel = compareData
    ? formatDateRangeLabel(compareData.periodB.from, compareData.periodB.to)
    : '时段B'

  const dataA = compareData?.periodA?.data || []
  const dataB = compareData?.periodB?.data || []
  const statsA = compareData?.periodA?.stats || EMPTY_STATS
  const statsB = compareData?.periodB?.stats || EMPTY_STATS

  const summary = compareData
    ? generateComparisonSummary(statsA, statsB, periodALabel, periodBLabel)
    : ''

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
                  <input type="datetime-local" value={pendingCustom.fromA} onChange={e => handlePendingChange('fromA', e.target.value)} style={dateInputStyle} />
                  <span style={{ color: '#9ca3af' }}>至</span>
                  <input type="datetime-local" value={pendingCustom.toA} onChange={e => handlePendingChange('toA', e.target.value)} style={dateInputStyle} />
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#f59e0b' }}>时段B（对比）</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input type="datetime-local" value={pendingCustom.fromB} onChange={e => handlePendingChange('fromB', e.target.value)} style={dateInputStyle} />
                  <span style={{ color: '#9ca3af' }}>至</span>
                  <input type="datetime-local" value={pendingCustom.toB} onChange={e => handlePendingChange('toB', e.target.value)} style={dateInputStyle} />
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

          <div ref={chartsRef} style={{ background: '#fff', padding: 12, borderRadius: 8 }}>
            <SideBySideCharts
              dataA={dataA}
              dataB={dataB}
              periodALabel={periodALabel}
              periodBLabel={periodBLabel}
            />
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
