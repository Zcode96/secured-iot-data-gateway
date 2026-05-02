"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { 
  Network, 
  RefreshCw, 
  Trash2, 
  Eye, 
  AlertTriangle,
  Shield,
  Clock,
  ArrowRight
} from "lucide-react"

interface Packet {
  id: string
  frame_number: number
  timestamp: string
  source_ip: string
  destination_ip: string
  protocol: string
  port: number
  length: number
  payload_hex: string
  payload_ascii: string
  info: string
  flags: {
    encrypted: boolean
    suspicious: boolean
    sanitized: boolean
  }
}

interface PacketCaptureProps {
  packets: Packet[]
  onRefresh: () => void
  compact?: boolean
}

export function PacketCapture({ packets, onRefresh, compact = false }: PacketCaptureProps) {
  const [selectedPacket, setSelectedPacket] = useState<Packet | null>(null)
  const [filter, setFilter] = useState("")

  const filteredPackets = packets.filter(packet => 
    packet.source_ip.includes(filter) ||
    packet.destination_ip.includes(filter) ||
    packet.protocol.toLowerCase().includes(filter.toLowerCase())
  )

  const clearCapture = async () => {
    await fetch("/api/packets/clear", { method: "DELETE" })
    onRefresh()
  }

  const getProtocolColor = (protocol: string) => {
    const colors: Record<string, string> = {
      "TCP": "text-primary",
      "UDP": "text-accent",
      "HTTP": "text-success",
      "HTTPS": "text-warning",
      "MQTT": "text-chart-5",
      "CoAP": "text-chart-4",
    }
    return colors[protocol] || "text-foreground"
  }

  return (
    <div className={cn(
      "bg-card border border-border rounded-xl overflow-hidden",
      compact ? "max-h-[400px]" : "h-[calc(100vh-180px)]"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-3">
          <Network className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Packet Capture</h2>
          <span className="text-sm text-muted-foreground">
            ({filteredPackets.length} packets)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!compact && (
            <input
              type="text"
              placeholder="Filter packets..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-1.5 bg-input border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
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
              onClick={clearCapture}
              className="p-2 hover:bg-destructive/20 rounded-md transition-colors"
              title="Clear Capture"
            >
              <Trash2 className="w-4 h-4 text-destructive" />
            </button>
          )}
        </div>
      </div>

      {/* Wireshark-style table */}
      <div className="overflow-auto flex-1" style={{ maxHeight: compact ? "300px" : "calc(100% - 60px)" }}>
        <table className="w-full text-sm font-mono">
          <thead className="bg-muted/50 sticky top-0">
            <tr className="text-left">
              <th className="px-3 py-2 text-muted-foreground font-medium">No.</th>
              <th className="px-3 py-2 text-muted-foreground font-medium">Time</th>
              <th className="px-3 py-2 text-muted-foreground font-medium">Source</th>
              <th className="px-3 py-2 text-muted-foreground font-medium">Destination</th>
              <th className="px-3 py-2 text-muted-foreground font-medium">Protocol</th>
              <th className="px-3 py-2 text-muted-foreground font-medium">Length</th>
              <th className="px-3 py-2 text-muted-foreground font-medium">Info</th>
              {!compact && <th className="px-3 py-2 text-muted-foreground font-medium">Flags</th>}
            </tr>
          </thead>
          <tbody>
            {filteredPackets.map((packet, index) => (
              <tr
                key={packet.id}
                onClick={() => setSelectedPacket(packet)}
                className={cn(
                  "border-b border-border/50 cursor-pointer transition-colors",
                  selectedPacket?.id === packet.id 
                    ? "bg-primary/10" 
                    : index % 2 === 0 
                      ? "bg-transparent" 
                      : "bg-muted/20",
                  "hover:bg-primary/5"
                )}
              >
                <td className="px-3 py-2 text-muted-foreground">{packet.frame_number}</td>
                <td className="px-3 py-2 text-muted-foreground">
                  {new Date(packet.timestamp).toLocaleTimeString()}
                </td>
                <td className="px-3 py-2 text-foreground">{packet.source_ip}</td>
                <td className="px-3 py-2 text-foreground">{packet.destination_ip}</td>
                <td className={cn("px-3 py-2 font-semibold", getProtocolColor(packet.protocol))}>
                  {packet.protocol}
                </td>
                <td className="px-3 py-2 text-muted-foreground">{packet.length}</td>
                <td className="px-3 py-2 text-muted-foreground truncate max-w-[200px]">
                  {packet.info}
                </td>
                {!compact && (
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1">
                      {packet.flags.encrypted && (
                        <Shield className="w-4 h-4 text-warning" title="Contains sensitive data" />
                      )}
                      {packet.flags.suspicious && (
                        <AlertTriangle className="w-4 h-4 text-destructive" title="Suspicious content" />
                      )}
                      {packet.flags.sanitized && (
                        <div className="w-2 h-2 rounded-full bg-success" title="Sanitized" />
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Packet Details Panel */}
      {selectedPacket && !compact && (
        <div className="border-t border-border p-4 bg-muted/30">
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-4 h-4 text-primary" />
            <h3 className="font-semibold text-foreground">Packet Details - {selectedPacket.id}</h3>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground mb-1">Hex Dump</p>
              <pre className="bg-background p-2 rounded-md text-xs text-primary font-mono overflow-x-auto">
                {selectedPacket.payload_hex || "No data"}
              </pre>
            </div>
            <div>
              <p className="text-muted-foreground mb-1">ASCII</p>
              <pre className="bg-background p-2 rounded-md text-xs text-foreground font-mono overflow-x-auto">
                {selectedPacket.payload_ascii || "No data"}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
