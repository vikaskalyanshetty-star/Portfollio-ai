'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

const SECTOR_COLORS = ['#6366f1', '#22d3ee', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']
const ASSET_COLORS = { STOCK: '#6366f1', MUTUAL_FUND: '#22d3ee', ETF: '#10b981', INDEX_FUND: '#f59e0b' }

interface AllocationChartsProps {
  summary?: {
    sectorAllocation: Array<{ sector: string; value: number; percent: number; color: string }>
    assetAllocation: Array<{ type: string; value: number; percent: number; color: string }>
  }
}

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number; payload: { percent: number } }> }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs shadow-xl">
      <p className="font-medium text-slate-100">{payload[0].name}</p>
      <p className="text-slate-400">{payload[0].payload.percent.toFixed(1)}%</p>
    </div>
  )
}

export function AllocationCharts({ summary }: AllocationChartsProps) {
  if (!summary) return null
  const { sectorAllocation, assetAllocation } = summary

  const sectorData = sectorAllocation.map((s, i) => ({
    ...s,
    color: SECTOR_COLORS[i % SECTOR_COLORS.length],
    name: s.sector || 'Unknown',
  }))

  const assetData = assetAllocation.map((a) => ({
    ...a,
    color: ASSET_COLORS[a.type as keyof typeof ASSET_COLORS] || '#6366f1',
    name: a.type.replace('_', ' '),
  }))

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Sector Allocation</CardTitle>
        </CardHeader>
        <CardContent>
          {sectorData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={sectorData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                  {sectorData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend formatter={(value) => <span className="text-xs text-slate-400">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-500 text-center py-10">No sector data available</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Asset Allocation</CardTitle>
        </CardHeader>
        <CardContent>
          {assetData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={assetData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                  {assetData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend formatter={(value) => <span className="text-xs text-slate-400">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-500 text-center py-10">Add holdings to see allocation</p>
          )}
        </CardContent>
      </Card>
    </>
  )
}
