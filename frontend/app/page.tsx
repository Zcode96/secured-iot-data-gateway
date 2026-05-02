"use client"

import { useState, useEffect } from "react"
import useSWR from "swr"
import { Header } from "@/components/header"
import { Sidebar } from "@/components/sidebar"
import { StatsOverview } from "@/components/stats-overview"
import { PacketCapture } from "@/components/packet-capture"
import { TrafficLogs } from "@/components/traffic-logs"
import { DeviceManager } from "@/components/device-manager"
import { EncryptionPanel } from "@/components/encryption-panel"
import { TrafficChart } from "@/components/traffic-chart"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("overview")
  const [isInitialized, setIsInitialized] = useState(false)

  const { data: stats, mutate: mutateStats } = useSWR("/api/stats", fetcher, {
    refreshInterval: 5000,
  })

  const { data: packets, mutate: mutatePackets } = useSWR("/api/packets?limit=50", fetcher, {
    refreshInterval: 3000,
  })

  const { data: logs, mutate: mutateLogs } = useSWR("/api/logs?limit=100", fetcher, {
    refreshInterval: 3000,
  })

  const { data: devices, mutate: mutateDevices } = useSWR("/api/devices", fetcher, {
    refreshInterval: 10000,
  })

  // Initialize demo data on first load
  useEffect(() => {
    if (!isInitialized && stats?.total_logs === 0) {
      fetch("/api/demo/generate", { method: "POST" })
        .then(() => {
          mutateStats()
          mutatePackets()
          mutateLogs()
          mutateDevices()
          setIsInitialized(true)
        })
        .catch(console.error)
    } else if (stats?.total_logs > 0) {
      setIsInitialized(true)
    }
  }, [stats, isInitialized, mutateStats, mutatePackets, mutateLogs, mutateDevices])

  const refreshAll = () => {
    mutateStats()
    mutatePackets()
    mutateLogs()
    mutateDevices()
  }

  return (
    <div className="min-h-screen bg-background grid-overlay">
      <Header onRefresh={refreshAll} stats={stats} />
      
      <div className="flex">
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
        
        <main className="flex-1 p-6 ml-64">
          {activeTab === "overview" && (
            <div className="space-y-6">
              <StatsOverview stats={stats} />
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <TrafficChart packets={packets?.packets || []} />
                <PacketCapture 
                  packets={packets?.packets?.slice(0, 10) || []} 
                  onRefresh={mutatePackets}
                  compact
                />
              </div>
              <TrafficLogs 
                logs={logs?.logs?.slice(0, 10) || []} 
                onRefresh={mutateLogs}
                compact
              />
            </div>
          )}

          {activeTab === "packets" && (
            <PacketCapture 
              packets={packets?.packets || []} 
              onRefresh={mutatePackets}
            />
          )}

          {activeTab === "logs" && (
            <TrafficLogs 
              logs={logs?.logs || []} 
              onRefresh={mutateLogs}
            />
          )}

          {activeTab === "devices" && (
            <DeviceManager 
              devices={devices?.devices || []} 
              onRefresh={mutateDevices}
            />
          )}

          {activeTab === "encryption" && (
            <EncryptionPanel />
          )}
        </main>
      </div>
    </div>
  )
}
