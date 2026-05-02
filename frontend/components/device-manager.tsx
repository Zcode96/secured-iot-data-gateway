"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { 
  Cpu, 
  RefreshCw, 
  Plus,
  Trash2,
  Wifi,
  WifiOff,
  Activity,
  Camera,
  Thermometer,
  Radio,
  Settings
} from "lucide-react"

interface Device {
  device_id: string
  name: string
  device_type: string
  ip_address: string
  status: string
  last_seen?: string
  registered_at?: string
}

interface DeviceManagerProps {
  devices: Device[]
  onRefresh: () => void
}

const deviceIcons: Record<string, typeof Cpu> = {
  sensor: Activity,
  camera: Camera,
  thermostat: Thermometer,
  gateway: Radio,
  actuator: Settings,
}

export function DeviceManager({ devices, onRefresh }: DeviceManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [newDevice, setNewDevice] = useState({
    device_id: "",
    name: "",
    device_type: "sensor",
    ip_address: "",
  })

  const addDevice = async () => {
    if (!newDevice.device_id || !newDevice.name || !newDevice.ip_address) return
    
    await fetch("/api/devices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newDevice, status: "active" }),
    })
    
    setNewDevice({ device_id: "", name: "", device_type: "sensor", ip_address: "" })
    setShowAddForm(false)
    onRefresh()
  }

  const removeDevice = async (deviceId: string) => {
    await fetch(`/api/devices/${deviceId}`, { method: "DELETE" })
    onRefresh()
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden h-[calc(100vh-180px)]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-3">
          <Cpu className="w-5 h-5 text-success" />
          <h2 className="font-semibold text-foreground">IoT Device Manager</h2>
          <span className="text-sm text-muted-foreground">
            ({devices.length} devices)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="text-sm">Add Device</span>
          </button>
          <button
            onClick={onRefresh}
            className="p-2 hover:bg-secondary rounded-md transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Add Device Form */}
      {showAddForm && (
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              placeholder="Device ID (e.g., IOT-0006)"
              value={newDevice.device_id}
              onChange={(e) => setNewDevice({ ...newDevice, device_id: e.target.value })}
              className="px-3 py-2 bg-input border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <input
              type="text"
              placeholder="Device Name"
              value={newDevice.name}
              onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })}
              className="px-3 py-2 bg-input border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <select
              value={newDevice.device_type}
              onChange={(e) => setNewDevice({ ...newDevice, device_type: e.target.value })}
              className="px-3 py-2 bg-input border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="sensor">Sensor</option>
              <option value="camera">Camera</option>
              <option value="thermostat">Thermostat</option>
              <option value="gateway">Gateway</option>
              <option value="actuator">Actuator</option>
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="IP Address"
                value={newDevice.ip_address}
                onChange={(e) => setNewDevice({ ...newDevice, ip_address: e.target.value })}
                className="flex-1 px-3 py-2 bg-input border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                onClick={addDevice}
                className="px-4 py-2 bg-success text-success-foreground rounded-md hover:bg-success/90 transition-colors"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Devices Grid */}
      <div className="p-4 overflow-auto" style={{ maxHeight: showAddForm ? "calc(100% - 140px)" : "calc(100% - 60px)" }}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {devices.map((device) => {
            const Icon = deviceIcons[device.device_type] || Cpu
            const isActive = device.status === "active"
            
            return (
              <div
                key={device.device_id}
                className={cn(
                  "relative p-4 rounded-xl border transition-all hover:border-primary/50",
                  isActive 
                    ? "bg-secondary/50 border-border" 
                    : "bg-muted/30 border-border/50"
                )}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className={cn(
                    "p-2.5 rounded-lg",
                    isActive ? "bg-success/20" : "bg-muted"
                  )}>
                    <Icon className={cn(
                      "w-5 h-5",
                      isActive ? "text-success" : "text-muted-foreground"
                    )} />
                  </div>
                  <div className="flex items-center gap-2">
                    {isActive ? (
                      <Wifi className="w-4 h-4 text-success" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-muted-foreground" />
                    )}
                    <button
                      onClick={() => removeDevice(device.device_id)}
                      className="p-1 hover:bg-destructive/20 rounded transition-colors"
                      title="Remove Device"
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </button>
                  </div>
                </div>
                
                <h3 className="font-semibold text-foreground mb-1">{device.name}</h3>
                <p className="text-sm text-muted-foreground mb-2">{device.device_id}</p>
                
                <div className="space-y-1 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Type</span>
                    <span className="text-foreground capitalize">{device.device_type}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">IP</span>
                    <span className="font-mono text-foreground">{device.ip_address}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <span className={cn(
                      "px-2 py-0.5 rounded text-xs font-medium",
                      isActive 
                        ? "bg-success/20 text-success" 
                        : "bg-muted text-muted-foreground"
                    )}>
                      {device.status}
                    </span>
                  </div>
                </div>

                {device.last_seen && (
                  <p className="text-xs text-muted-foreground mt-3">
                    Last seen: {new Date(device.last_seen).toLocaleString()}
                  </p>
                )}

                {isActive && (
                  <div className="absolute top-4 right-16 w-2 h-2 rounded-full bg-success pulse-status" />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
