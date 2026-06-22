import React from 'react'
import { QUICK_COMPARE_OPTIONS } from './constants.js'

export default function QuickCompareSelector({ value, onChange, onCustomClick, useCustom }) {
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
