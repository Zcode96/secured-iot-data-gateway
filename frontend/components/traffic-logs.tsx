"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { 
  FileText, 
  RefreshCw, 
  Trash2, 
  CheckCircle,
  Shield,
  Clock,
  Hash
} from "lucide-react"

interface Log {
  id: string
  timestamp: string
  source_ip: string
  destination_ip: string
  protocol: string
  port: number
  payload: string
  checksum: string
  sanitized: boolean
  device_id?: string
}

interface TrafficLogsProps {
  logs: Log[]
  onRefresh: () => void
  compact?: boolean
}

export function TrafficLogs({ logs, onRefresh, compact = false }: TrafficLogsProps) {
  const [filter, setFilter] = useState("")
  const [protocolFilter, setProtocolFilter] = useState("all")

  const protocols = ["all", ...new Set(logs.map(log => log.protocol))]

  const filteredLogs = logs.filter(log => {
    const matchesText = log.source_ip.includes(filter) ||
      log.destination_ip.includes(filter) ||
      log.payload.toLowerCase().includes(filter.toLowerCase())
    const matchesProtocol = protocolFilter === "all" || log.protocol === protocolFilter
    return matchesText && matchesProtocol
  })

  const clearLogs = async () => {
    await fetch("/api/logs/clear", { method: "DELETE" })
    onRefresh()
  }

  return (
    <div className={cn(
      "bg-card border border-border rounded-xl overflow-hidden",
      compact ? "" : "h-[calc(100vh-180px)]"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-accent" />
          <h2 className="font-semibold text-foreground">Traffic Logs</h2>
          <span className="text-sm text-muted-foreground">
            ({filteredLogs.length} entries)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!compact && (
            <>
              <select
                value={protocolFilter}
                onChange={(e) => setProtocolFilter(e.target.value)}
                className="px-3 py-1.5 bg-input border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {protocols.map(p => (
                  <option key={p} value={p}>{p === "all" ? "All Protocols" : p}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Search logs..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="px-3 py-1.5 bg-input border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </>
          )}
          <button
            onClick={onRefresh}
            className="p-2 hover:bg-secondary rounded-md transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </button>
          {!compact && (
            <button
              onClick={clearLogs}
              className="p-2 hover:bg-destructive/20 rounded-md transition-colors"
              title="Clear Logs"
            >
              <Trash2 className="w-4 h-4 text-destructive" />
            </button>
          )}
        </div>
      </div>

      {/* Logs List */}
      <div className="overflow-auto" style={{ maxHeight: compact ? "300px" : "calc(100% - 60px)" }}>
        <div className="divide-y divide-border/50">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-4 hover:bg-muted/20 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={cn(
                      "px-2 py-0.5 rounded text-xs font-semibold",
                      log.protocol === "HTTPS" ? "bg-success/20 text-success" :
                      log.protocol === "HTTP" ? "bg-warning/20 text-warning" :
                      log.protocol === "TCP" ? "bg-primary/20 text-primary" :
                      "bg-accent/20 text-accent"
                    )}>
                      {log.protocol}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      Port {log.port}
                    </span>
                    {log.device_id && (
                      <span className="text-sm text-muted-foreground">
                        • {log.device_id}
                      </span>
                    )}
                    {log.sanitized && (
                      <div className="flex items-center gap-1 text-success">
                        <CheckCircle className="w-3 h-3" />
                        <span className="text-xs">Sanitized</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm mb-2">
                    <span className="font-mono text-foreground">{log.source_ip}</span>
                    <span className="text-muted-foreground">→</span>
                    <span className="font-mono text-foreground">{log.destination_ip}</span>
                  </div>
                  
                  <p className="text-sm text-muted-foreground truncate font-mono">
                    {log.payload}
                  </p>
                </div>
                
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                    <Clock className="w-3 h-3" />
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </div>
                  {!compact && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Hash className="w-3 h-3" />
                      <span className="font-mono truncate max-w-[100px]" title={log.checksum}>
                        {log.checksum.slice(0, 12)}...
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
