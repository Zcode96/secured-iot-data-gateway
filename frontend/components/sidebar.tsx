"use client"

import { cn } from "@/lib/utils"
import { 
  LayoutDashboard, 
  Network, 
  FileText, 
  Cpu, 
  Lock,
  Activity,
  Shield
} from "lucide-react"

interface SidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

const navItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "packets", label: "Packet Capture", icon: Network },
  { id: "logs", label: "Traffic Logs", icon: FileText },
  { id: "devices", label: "IoT Devices", icon: Cpu },
  { id: "encryption", label: "Encryption", icon: Lock },
]

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  return (
    <aside className="fixed left-0 top-16 bottom-0 w-64 bg-sidebar border-r border-sidebar-border">
      <nav className="p-4 space-y-2">
        <div className="px-3 py-2 mb-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Navigation
          </h2>
        </div>
        
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                isActive 
                  ? "bg-sidebar-primary text-sidebar-primary-foreground glow-primary" 
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
              {isActive && (
                <Activity className="w-3 h-3 ml-auto pulse-status" />
              )}
            </button>
          )
        })}
      </nav>

      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-secondary/50">
          <Shield className="w-5 h-5 text-primary" />
          <div>
            <p className="text-sm font-medium text-foreground">AES-256 Active</p>
            <p className="text-xs text-muted-foreground">End-to-end encryption</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
