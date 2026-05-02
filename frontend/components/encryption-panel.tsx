"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { 
  Lock, 
  Unlock, 
  Shield, 
  Key,
  CheckCircle,
  XCircle,
  Copy,
  RotateCcw,
  Hash
} from "lucide-react"

export function EncryptionPanel() {
  const [inputData, setInputData] = useState("")
  const [encryptedData, setEncryptedData] = useState("")
  const [decryptedData, setDecryptedData] = useState("")
  const [checksum, setChecksum] = useState("")
  const [verifyData, setVerifyData] = useState("")
  const [verifyChecksum, setVerifyChecksum] = useState("")
  const [verifyResult, setVerifyResult] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<"encrypt" | "decrypt" | "verify">("encrypt")

  const encryptData = async () => {
    if (!inputData) return
    setIsLoading(true)
    
    try {
      const res = await fetch("/api/encrypt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: inputData }),
      })
      const result = await res.json()
      setEncryptedData(result.encrypted_data)
      setChecksum(result.original_checksum)
    } catch (error) {
      console.error("Encryption failed:", error)
    }
    
    setIsLoading(false)
  }

  const decryptData = async () => {
    if (!encryptedData) return
    setIsLoading(true)
    
    try {
      const res = await fetch("/api/decrypt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ encrypted_data: encryptedData }),
      })
      const result = await res.json()
      if (result.success) {
        setDecryptedData(result.decrypted_data)
      } else {
        setDecryptedData("Decryption failed")
      }
    } catch (error) {
      setDecryptedData("Decryption failed")
    }
    
    setIsLoading(false)
  }

  const verifyIntegrity = async () => {
    if (!verifyData || !verifyChecksum) return
    setIsLoading(true)
    
    try {
      const res = await fetch(`/api/verify-integrity?data=${encodeURIComponent(verifyData)}&checksum=${encodeURIComponent(verifyChecksum)}`, {
        method: "POST",
      })
      const result = await res.json()
      setVerifyResult(result.valid)
    } catch (error) {
      setVerifyResult(false)
    }
    
    setIsLoading(false)
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const reset = () => {
    setInputData("")
    setEncryptedData("")
    setDecryptedData("")
    setChecksum("")
    setVerifyData("")
    setVerifyChecksum("")
    setVerifyResult(null)
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden h-[calc(100vh-180px)]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-warning" />
          <h2 className="font-semibold text-foreground">Encryption & Data Integrity</h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-3 py-1.5 bg-success/20 rounded-md">
            <Key className="w-4 h-4 text-success" />
            <span className="text-sm font-medium text-success">AES-256-CBC Active</span>
          </div>
          <button
            onClick={reset}
            className="p-2 hover:bg-secondary rounded-md transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        {[
          { id: "encrypt", label: "Encrypt", icon: Lock },
          { id: "decrypt", label: "Decrypt", icon: Unlock },
          { id: "verify", label: "Verify Integrity", icon: Hash },
        ].map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={cn(
                "flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors border-b-2",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Content */}
      <div className="p-6 overflow-auto" style={{ maxHeight: "calc(100% - 120px)" }}>
        {activeTab === "encrypt" && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Data to Encrypt
              </label>
              <textarea
                value={inputData}
                onChange={(e) => setInputData(e.target.value)}
                placeholder="Enter data to encrypt..."
                rows={4}
                className="w-full px-4 py-3 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono text-sm"
              />
            </div>

            <button
              onClick={encryptData}
              disabled={!inputData || isLoading}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors",
                inputData && !isLoading
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
            >
              <Lock className="w-4 h-4" />
              {isLoading ? "Encrypting..." : "Encrypt Data"}
            </button>

            {encryptedData && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-foreground">Encrypted Output</label>
                    <button
                      onClick={() => copyToClipboard(encryptedData)}
                      className="flex items-center gap-1 text-xs text-primary hover:text-primary/80"
                    >
                      <Copy className="w-3 h-3" />
                      Copy
                    </button>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <pre className="text-sm font-mono text-primary break-all whitespace-pre-wrap">
                      {encryptedData}
                    </pre>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-foreground">SHA-256 Checksum</label>
                    <button
                      onClick={() => copyToClipboard(checksum)}
                      className="flex items-center gap-1 text-xs text-primary hover:text-primary/80"
                    >
                      <Copy className="w-3 h-3" />
                      Copy
                    </button>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <pre className="text-sm font-mono text-warning break-all">
                      {checksum}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "decrypt" && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Encrypted Data
              </label>
              <textarea
                value={encryptedData}
                onChange={(e) => setEncryptedData(e.target.value)}
                placeholder="Paste encrypted data here..."
                rows={4}
                className="w-full px-4 py-3 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono text-sm"
              />
            </div>

            <button
              onClick={decryptData}
              disabled={!encryptedData || isLoading}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors",
                encryptedData && !isLoading
                  ? "bg-accent text-accent-foreground hover:bg-accent/90"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
            >
              <Unlock className="w-4 h-4" />
              {isLoading ? "Decrypting..." : "Decrypt Data"}
            </button>

            {decryptedData && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-foreground">Decrypted Output</label>
                  <button
                    onClick={() => copyToClipboard(decryptedData)}
                    className="flex items-center gap-1 text-xs text-primary hover:text-primary/80"
                  >
                    <Copy className="w-3 h-3" />
                    Copy
                  </button>
                </div>
                <div className="p-4 bg-muted rounded-lg">
                  <pre className="text-sm font-mono text-success break-all whitespace-pre-wrap">
                    {decryptedData}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "verify" && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Original Data
              </label>
              <textarea
                value={verifyData}
                onChange={(e) => setVerifyData(e.target.value)}
                placeholder="Enter original data..."
                rows={3}
                className="w-full px-4 py-3 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Expected Checksum (SHA-256)
              </label>
              <input
                type="text"
                value={verifyChecksum}
                onChange={(e) => setVerifyChecksum(e.target.value)}
                placeholder="Enter SHA-256 checksum..."
                className="w-full px-4 py-3 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono text-sm"
              />
            </div>

            <button
              onClick={verifyIntegrity}
              disabled={!verifyData || !verifyChecksum || isLoading}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors",
                verifyData && verifyChecksum && !isLoading
                  ? "bg-warning text-warning-foreground hover:bg-warning/90"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
            >
              <Hash className="w-4 h-4" />
              {isLoading ? "Verifying..." : "Verify Integrity"}
            </button>

            {verifyResult !== null && (
              <div className={cn(
                "flex items-center gap-3 p-4 rounded-lg",
                verifyResult ? "bg-success/20" : "bg-destructive/20"
              )}>
                {verifyResult ? (
                  <>
                    <CheckCircle className="w-6 h-6 text-success" />
                    <div>
                      <p className="font-semibold text-success">Integrity Verified</p>
                      <p className="text-sm text-success/80">Data matches the provided checksum</p>
                    </div>
                  </>
                ) : (
                  <>
                    <XCircle className="w-6 h-6 text-destructive" />
                    <div>
                      <p className="font-semibold text-destructive">Integrity Check Failed</p>
                      <p className="text-sm text-destructive/80">Data does not match the provided checksum</p>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
