"use client"

import { Shield, RefreshCw, Wifi, Lock, Activity } from "lucide-react"

interface HeaderProps {
  onRefresh: () => void
  stats?: {
    gateway_status: string
    encryption_status: string
    total_devices: number
  }
}

export function Header({ onRefresh, stats }: HeaderProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-card/80 backdrop-blur-md border-b border-border">
      <div className="flex items-center justify-between h-full px-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Shield className="w-8 h-8 text-primary" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-success rounded-full pulse-status" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">IoT Data Gateway</h1>
            <p className="text-xs text-muted-foreground">Secured Network Monitoring</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Status Indicators */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary">
              <Activity className="w-4 h-4 text-success" />
              <span className="text-sm font-medium text-foreground">
                {stats?.gateway_status === "operational" ? "Operational" : "Loading..."}
              </span>
            </div>
            
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary">
              <Lock className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">
                {stats?.encryption_status === "active" ? "Encrypted" : "Loading..."}
              </span>
            </div>
            
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary">
              <Wifi className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-foreground">
                {stats?.total_devices ?? 0} Devices
              </span>
            </div>
          </div>

          {/* Refresh Button */}
          <button
            onClick={onRefresh}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="text-sm font-medium">Refresh</span>
          </button>
        </div>
      </div>
    </header>
  )
}
