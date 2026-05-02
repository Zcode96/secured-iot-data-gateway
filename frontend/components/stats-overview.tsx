"use client"

import { Network, FileText, Cpu, Shield, TrendingUp, Activity } from "lucide-react"

interface StatsOverviewProps {
  stats?: {
    total_logs: number
    total_packets: number
    total_devices: number
    device_status: {
      active: number
      inactive: number
      total: number
    }
    protocol_distribution: Record<string, number>
    gateway_status: string
    encryption_status: string
    uptime: string
  }
}

export function StatsOverview({ stats }: StatsOverviewProps) {
  const statCards = [
    {
      label: "Total Packets",
      value: stats?.total_packets ?? 0,
      icon: Network,
      color: "text-primary",
      bgColor: "bg-primary/10",
      trend: "+12%",
      trendUp: true,
    },
    {
      label: "Traffic Logs",
      value: stats?.total_logs ?? 0,
      icon: FileText,
      color: "text-accent",
      bgColor: "bg-accent/10",
      trend: "+8%",
      trendUp: true,
    },
    {
      label: "Active Devices",
      value: stats?.device_status?.active ?? 0,
      icon: Cpu,
      color: "text-success",
      bgColor: "bg-success/10",
      trend: `${stats?.device_status?.total ?? 0} total`,
      trendUp: null,
    },
    {
      label: "Encryption Status",
      value: stats?.encryption_status === "active" ? "Active" : "Inactive",
      icon: Shield,
      color: "text-warning",
      bgColor: "bg-warning/10",
      trend: "AES-256",
      trendUp: null,
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((card, index) => {
        const Icon = card.icon
        return (
          <div
            key={index}
            className="relative overflow-hidden bg-card border border-border rounded-xl p-5 hover:border-primary/50 transition-colors"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">{card.label}</p>
                <p className="text-2xl font-bold text-foreground">{card.value}</p>
              </div>
              <div className={`p-2.5 rounded-lg ${card.bgColor}`}>
                <Icon className={`w-5 h-5 ${card.color}`} />
              </div>
            </div>
            
            <div className="flex items-center gap-1 mt-3">
              {card.trendUp !== null ? (
                <>
                  <TrendingUp className={`w-4 h-4 ${card.trendUp ? 'text-success' : 'text-destructive'}`} />
                  <span className={`text-sm ${card.trendUp ? 'text-success' : 'text-destructive'}`}>
                    {card.trend}
                  </span>
                  <span className="text-sm text-muted-foreground ml-1">vs last hour</span>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">{card.trend}</span>
              )}
            </div>

            {/* Decorative element */}
            <div className={`absolute -right-4 -bottom-4 w-24 h-24 rounded-full ${card.bgColor} opacity-20 blur-xl`} />
          </div>
        )
      })}
    </div>
  )
}
