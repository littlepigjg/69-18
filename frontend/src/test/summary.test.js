import { describe, it, expect } from 'vitest'
import { generateComparisonSummary } from '../components/compare/summary.js'

describe('generateComparisonSummary', () => {
  it('returns missing data message when period A has no data', () => {
    const statsA = { avgAvailability: 0, avgResponseTime: 0, totalChecks: 0, faultCount: 0, hasData: false }
    const statsB = { avgAvailability: 99.5, avgResponseTime: 120, totalChecks: 288, faultCount: 0, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('上周')
    expect(result).toContain('数据不足')
  })

  it('returns missing data message when period B has no data', () => {
    const statsA = { avgAvailability: 99.5, avgResponseTime: 120, totalChecks: 288, faultCount: 0, hasData: true }
    const statsB = { avgAvailability: 0, avgResponseTime: 0, totalChecks: 0, faultCount: 0, hasData: false }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('本周')
    expect(result).toContain('数据不足')
  })

  it('generates availability improvement summary', () => {
    const statsA = { avgAvailability: 99.0, avgResponseTime: 100, totalChecks: 288, faultCount: 1, hasData: true }
    const statsB = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 0, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('提升')
    expect(result).toContain('0.50')
    expect(result).toContain('个百分点')
  })

  it('generates availability decline summary', () => {
    const statsA = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 0, hasData: true }
    const statsB = { avgAvailability: 98.0, avgResponseTime: 100, totalChecks: 288, faultCount: 2, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('下降')
    expect(result).toContain('1.50')
  })

  it('generates flat availability summary when diff < 0.01', () => {
    const statsA = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 0, hasData: true }
    const statsB = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 0, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('持平')
  })

  it('includes response time increase', () => {
    const statsA = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 0, hasData: true }
    const statsB = { avgAvailability: 99.5, avgResponseTime: 115, totalChecks: 288, faultCount: 0, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('响应时间增加15毫秒')
  })

  it('includes response time decrease', () => {
    const statsA = { avgAvailability: 99.5, avgResponseTime: 150, totalChecks: 288, faultCount: 0, hasData: true }
    const statsB = { avgAvailability: 99.5, avgResponseTime: 130, totalChecks: 288, faultCount: 0, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('响应时间减少20毫秒')
  })

  it('omits response time when diff < 1ms', () => {
    const statsA = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 0, hasData: true }
    const statsB = { avgAvailability: 99.5, avgResponseTime: 100.4, totalChecks: 288, faultCount: 0, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).not.toContain('响应时间')
  })

  it('includes fault count increase', () => {
    const statsA = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 1, hasData: true }
    const statsB = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 3, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('故障次数增加2次')
  })

  it('includes fault count decrease', () => {
    const statsA = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 3, hasData: true }
    const statsB = { avgAvailability: 99.5, avgResponseTime: 100, totalChecks: 288, faultCount: 0, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('故障次数减少3次')
  })

  it('combines all changes into one summary', () => {
    const statsA = { avgAvailability: 98.5, avgResponseTime: 100, totalChecks: 288, faultCount: 2, hasData: true }
    const statsB = { avgAvailability: 99.5, avgResponseTime: 120, totalChecks: 288, faultCount: 0, hasData: true }
    const result = generateComparisonSummary(statsA, statsB, '上周', '本周')
    expect(result).toContain('提升')
    expect(result).toContain('响应时间增加20毫秒')
    expect(result).toContain('故障次数减少2次')
    expect(result.endsWith('。')).toBe(true)
  })
})
