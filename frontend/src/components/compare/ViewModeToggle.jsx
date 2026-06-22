import React from 'react'

export default function ViewModeToggle({ value, onChange }) {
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
