"use client"

import { useMemo } from "react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts"
import { Activity, PieChart as PieIcon, BarChart3 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState } from "react"

interface Packet {
  id: string
  timestamp: string
  protocol: string
  length: number
}

interface TrafficChartProps {
  packets: Packet[]
}

const COLORS = [
  "oklch(0.65 0.20 160)",
  "oklch(0.55 0.18 200)",
  "oklch(0.75 0.18 85)",
  "oklch(0.55 0.22 25)",
  "oklch(0.60 0.15 280)",
]

export function TrafficChart({ packets }: TrafficChartProps) {
  const [chartType, setChartType] = useState<"area" | "pie" | "bar">("area")

  const timeSeriesData = useMemo(() => {
    const grouped: Record<string, number> = {}
    
    packets.forEach((packet) => {
      const time = new Date(packet.timestamp)
      const key = time.toLocaleTimeString("en-US", { 
        hour: "2-digit", 
        minute: "2-digit" 
      })
      grouped[key] = (grouped[key] || 0) + 1
    })

    return Object.entries(grouped)
      .map(([time, count]) => ({ time, packets: count }))
      .slice(-12)
  }, [packets])

  const protocolData = useMemo(() => {
    const grouped: Record<string, number> = {}
    
    packets.forEach((packet) => {
      grouped[packet.protocol] = (grouped[packet.protocol] || 0) + 1
    })

    return Object.entries(grouped).map(([name, value]) => ({ name, value }))
  }, [packets])

  const bandwidthData = useMemo(() => {
    const grouped: Record<string, number> = {}
    
    packets.forEach((packet) => {
      grouped[packet.protocol] = (grouped[packet.protocol] || 0) + packet.length
    })

    return Object.entries(grouped).map(([protocol, bytes]) => ({ 
      protocol, 
      bytes: Math.round(bytes / 1024 * 100) / 100 
    }))
  }, [packets])

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm text-primary">
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-3">
          <Activity className="w-5 h-5 text-chart-1" />
          <h2 className="font-semibold text-foreground">Traffic Analysis</h2>
        </div>
        <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
          {[
            { id: "area", icon: Activity },
            { id: "pie", icon: PieIcon },
            { id: "bar", icon: BarChart3 },
          ].map((type) => {
            const Icon = type.icon
            return (
              <button
                key={type.id}
                onClick={() => setChartType(type.id as typeof chartType)}
                className={cn(
                  "p-2 rounded-md transition-colors",
                  chartType === type.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="w-4 h-4" />
              </button>
            )
          })}
        </div>
      </div>

      {/* Chart */}
      <div className="p-4 h-[300px]">
        {chartType === "area" && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeSeriesData}>
              <defs>
                <linearGradient id="colorPackets" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.65 0.20 160)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="oklch(0.65 0.20 160)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.02 260)" />
              <XAxis 
                dataKey="time" 
                stroke="oklch(0.60 0.01 260)"
                tick={{ fill: "oklch(0.60 0.01 260)", fontSize: 12 }}
              />
              <YAxis 
                stroke="oklch(0.60 0.01 260)"
                tick={{ fill: "oklch(0.60 0.01 260)", fontSize: 12 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="packets"
                stroke="oklch(0.65 0.20 160)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorPackets)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}

        {chartType === "pie" && (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={protocolData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {protocolData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        )}

        {chartType === "bar" && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bandwidthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.02 260)" />
              <XAxis 
                dataKey="protocol" 
                stroke="oklch(0.60 0.01 260)"
                tick={{ fill: "oklch(0.60 0.01 260)", fontSize: 12 }}
              />
              <YAxis 
                stroke="oklch(0.60 0.01 260)"
                tick={{ fill: "oklch(0.60 0.01 260)", fontSize: 12 }}
                label={{ 
                  value: 'KB', 
                  angle: -90, 
                  position: 'insideLeft',
                  fill: "oklch(0.60 0.01 260)"
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="bytes" fill="oklch(0.55 0.18 200)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 p-3 border-t border-border bg-muted/30">
        {protocolData.slice(0, 5).map((entry, index) => (
          <div key={entry.name} className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
            />
            <span className="text-xs text-muted-foreground">{entry.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
