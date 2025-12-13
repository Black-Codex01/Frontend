import { Layout } from "@/components/layout/Layout";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Play, Pause, RotateCcw, AlertTriangle, Shield, Clock, Target } from "lucide-react";
import { useSocket } from "@/lib/socket";
import { scanAPI } from "@/lib/api";
import { useDevices } from "@/lib/hooks";

interface Vulnerability {
  id: string;
  name: string;
  severity: "critical" | "high" | "medium" | "low";
  cve?: string;
  host: string;
  port?: number;
  description: string;
}

const ScanEngine = () => {
  const { fetchDevices } = useDevices();
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanPhase, setScanPhase] = useState("Idle");
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [scanStats, setScanStats] = useState({
    devicesScanned: 0,
    vulnerabilitiesFound: 0,
    portsChecked: 0,
    estimatedTimeLeft: "0:00"
  });
  const [currentScanId, setCurrentScanId] = useState<string | null>(null);

  const socket = useSocket();

  // Load initial scan status on mount - ONLY if a scan is actively running
  // Otherwise, start fresh with zeros so user sees clean state before scanning
  useEffect(() => {
    const loadScanStatus = async () => {
      try {
        const { data } = await scanAPI.getStatus();
        // Only restore state if scan is CURRENTLY running
        // For completed/failed/idle scans, show fresh zeros
        if (data.status === 'running') {
          setIsScanning(true);
          setScanProgress(data.progress || 0);
          setScanPhase(data.message || "Scanning...");
          setCurrentScanId(data.id);
          // Also restore stats if available
          if (data.devicesScanned || data.portsChecked || data.vulnsFound) {
            setScanStats({
              devicesScanned: data.devicesScanned || 0,
              vulnerabilitiesFound: data.vulnsFound || 0,
              portsChecked: data.portsChecked || 0,
              estimatedTimeLeft: data.timeLeft || "0:00"
            });
          }
        }
        // For completed/failed/idle - keep default zeros, show "Idle" or "Ready to scan"
        // User must click "Start Scan" to begin fresh
      } catch (error) {
        console.error('Failed to load scan status:', error);
        // On error, just show fresh state
      }
    };

    loadScanStatus();
  }, []);

  // WebSocket listeners for real-time updates
  useEffect(() => {
    if (!socket) return;

    const handleScanProgress = (data: {
      progress: number;
      message: string;
      devicesScanned?: number;
      portsChecked?: number;
      vulnsFound?: number;
      timeLeft?: string;
    }) => {
      console.log('[SCAN PROGRESS]', { progress: data.progress, devicesScanned: data.devicesScanned, portsChecked: data.portsChecked, vulnsFound: data.vulnsFound });
      setScanProgress(data.progress);
      setScanPhase(data.message);
      // Update stats in real-time
      setScanStats(prev => ({
        ...prev,
        devicesScanned: data.devicesScanned ?? prev.devicesScanned,
        vulnerabilitiesFound: data.vulnsFound ?? prev.vulnerabilitiesFound,
        portsChecked: data.portsChecked ?? prev.portsChecked,
        estimatedTimeLeft: data.timeLeft ?? prev.estimatedTimeLeft
      }));
    };

    const handleScanComplete = (data: {
      result: {
        total?: number;
        online?: number;
        critical?: number;
        high?: number;
        medium?: number;
        low?: number;
        safe?: number;
        vulnerabilities?: Vulnerability[];
        summary?: any;
        portsChecked?: number;
      },
      vulnerabilities?: Vulnerability[]
    }) => {
      try {
        console.log("Scan Complete Data:", data);
        setIsScanning(false);
        setScanProgress(100);

        // Extract vulnerabilities from either location
        const vulns = data.vulnerabilities || (data.result && data.result.vulnerabilities) || [];
        setScanPhase(`Scan complete (${vulns.length} vulnerabilities)`);

        // Backend sends summary as 'result' directly OR nested as 'result.summary'
        // Handle both formats
        if (data.result) {
          const summary = data.result.summary || data.result;
          const devicesCount = summary.total || summary.online || 0;
          const vulnsCount = (summary.critical || 0) + (summary.high || 0) + (summary.medium || 0) + (summary.low || 0);
          const portsCount = summary.portsChecked || (devicesCount * 10);

          console.log("Setting stats:", { devicesCount, vulnsCount, portsCount });

          setScanStats({
            devicesScanned: devicesCount,
            vulnerabilitiesFound: vulnsCount || vulns.length,
            portsChecked: portsCount,
            estimatedTimeLeft: "0:00"
          });
        }

        setVulnerabilities(vulns);
        setCurrentScanId(null);
        fetchDevices();
      } catch (err: any) {
        console.error("Scan Complete Error:", err);
        setScanPhase(`Error: ${err.message}`);
        setIsScanning(false);
      }
    };

    const handleScanFailed = (data: { error: string }) => {
      setIsScanning(false);
      setScanPhase(`Scan failed: ${data.error}`);
      setCurrentScanId(null);
    };

    const handleScanCancelled = () => {
      setIsScanning(false);
      setScanPhase("Scan cancelled");
      setCurrentScanId(null);
    };

    // REAL-TIME: Handle vulnerability found during scan
    const handleVulnerabilityFound = (data: {
      vulnerability: Vulnerability;
      totalVulns: number;
    }) => {
      console.log('[REAL-TIME] Vulnerability found:', data.vulnerability);
      setVulnerabilities(prev => {
        // Avoid duplicates
        if (prev.some(v => v.id === data.vulnerability.id)) return prev;
        return [...prev, data.vulnerability];
      });
      setScanStats(prev => ({
        ...prev,
        vulnerabilitiesFound: data.totalVulns
      }));
    };

    socket.on('scan_progress', handleScanProgress);
    socket.on('scan_complete', handleScanComplete);
    socket.on('scan_failed', handleScanFailed);
    socket.on('scan_cancelled', handleScanCancelled);
    socket.on('vulnerability_found', handleVulnerabilityFound);

    // Also listen to 'scan' channel for channel-based messages
    const handleScanChannel = (data: any) => {
      if (data.type === 'scan_progress') {
        handleScanProgress(data);
      } else if (data.type === 'scan_complete') {
        handleScanComplete(data);
      } else if (data.type === 'vulnerability_found' && data.vulnerability) {
        handleVulnerabilityFound(data);
      }
    };
    socket.on('scan', handleScanChannel);

    return () => {
      socket.off('scan_progress', handleScanProgress);
      socket.off('scan_complete', handleScanComplete);
      socket.off('scan_failed', handleScanFailed);
      socket.off('scan_cancelled', handleScanCancelled);
      socket.off('vulnerability_found', handleVulnerabilityFound);
      socket.off('scan', handleScanChannel);
    };
  }, [socket]);

  const startScan = async () => {
    try {
      setIsScanning(true);
      setScanProgress(0);
      setVulnerabilities([]);
      // Reset all stats to zero for fresh scan
      setScanStats({
        devicesScanned: 0,
        vulnerabilitiesFound: 0,
        portsChecked: 0,
        estimatedTimeLeft: "0:00"
      });
      setScanPhase("Initializing scan engine...");

      const { data } = await scanAPI.startScan({ type: 'full' });
      setCurrentScanId(data.scanId);
      setScanPhase("Scan started successfully");
    } catch (error: any) {
      console.error('Failed to start scan:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Unknown error';

      // If a scan is already in progress, load its status instead of showing error
      if (errorMessage.includes('already in progress')) {
        const scanId = error.response?.data?.scanId;
        if (scanId) {
          setCurrentScanId(scanId);
        }
        try {
          const { data: statusData } = await scanAPI.getStatus();
          if (statusData.status === 'running') {
            setScanProgress(statusData.progress || 0);
            setScanPhase(statusData.message || "Scanning...");
            // Keep isScanning true since scan is running
          } else {
            setIsScanning(false);
            setScanPhase("Previous scan completed. Click Start to begin a new scan.");
          }
        } catch {
          setIsScanning(false);
          setScanPhase(errorMessage);
        }
      } else {
        setIsScanning(false);
        setScanPhase(`Failed to start scan: ${errorMessage}`);
      }
    }
  };

  const pauseScan = () => {
    setIsScanning(false);
  };

  const resetScan = () => {
    setIsScanning(false);
    setScanProgress(0);
    setVulnerabilities([]);
    setScanPhase("Idle");
    // Reset all stats to zero
    setScanStats({
      devicesScanned: 0,
      vulnerabilitiesFound: 0,
      portsChecked: 0,
      estimatedTimeLeft: "0:00"
    });
    setCurrentScanId(null);
  };

  const getSeverityStyles = (severity: Vulnerability["severity"]) => {
    const styles = {
      critical: "bg-destructive/20 text-destructive border-destructive/50",
      high: "bg-orange-500/20 text-orange-500 border-orange-500/50",
      medium: "bg-warning/20 text-warning border-warning/50",
      low: "bg-secondary/20 text-secondary border-secondary/50",
    };
    return styles[severity];
  };

  const circumference = 2 * Math.PI * 90;
  const offset = circumference - (scanProgress / 100) * circumference;

  return (
    <Layout>
      <div className="mb-6 animate-fade-in">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">
          Vulnerability Scan Engine
        </h1>
        <p className="text-muted-foreground">
          Automated vulnerability detection with customizable scan profiles
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Scan Control */}
        <div className="glass-panel-glow p-8 animate-fade-in" style={{ animationDelay: "100ms" }}>
          <div className="flex flex-col items-center">
            {/* Circular Progress */}
            <div className="relative w-64 h-64 mb-8">
              <svg className="w-full h-full transform -rotate-90">
                {/* Background circle */}
                <circle
                  cx="128"
                  cy="128"
                  r="90"
                  strokeWidth="12"
                  fill="none"
                  className="stroke-muted"
                />
                {/* Progress circle */}
                <circle
                  cx="128"
                  cy="128"
                  r="90"
                  strokeWidth="12"
                  fill="none"
                  className={cn(
                    "transition-all duration-300",
                    scanProgress >= 100 ? "stroke-success" : "stroke-primary"
                  )}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  style={{
                    filter: `drop-shadow(0 0 10px ${scanProgress >= 100 ? "hsl(160 100% 50% / 0.5)" : "hsl(160 100% 50% / 0.5)"})`,
                  }}
                />
                {/* Glow effect */}
                <circle
                  cx="128"
                  cy="128"
                  r="90"
                  strokeWidth="16"
                  fill="none"
                  className={cn(
                    "transition-all duration-300",
                    scanProgress >= 100 ? "stroke-success" : "stroke-primary"
                  )}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  opacity={0.2}
                />
              </svg>

              {/* Center content */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {isScanning ? (
                  <Target className="w-12 h-12 text-primary animate-spin-slow mb-2" />
                ) : scanProgress >= 100 ? (
                  <Shield className="w-12 h-12 text-success mb-2" />
                ) : (
                  <Scan className="w-12 h-12 text-muted-foreground mb-2" />
                )}
                <span className="text-4xl font-display font-bold text-foreground">
                  {Math.round(scanProgress)}%
                </span>
              </div>
            </div>

            {/* Status */}
            <div className="text-center mb-8">
              <p className="text-sm text-muted-foreground uppercase tracking-wider mb-2">
                Status
              </p>
              <p className={cn(
                "font-mono text-lg",
                isScanning ? "text-primary animate-pulse" : scanProgress >= 100 ? "text-success" : "text-muted-foreground"
              )}>
                {scanPhase}
              </p>
            </div>

            {/* Controls */}
            <div className="flex gap-4">
              {!isScanning && scanProgress === 0 && (
                <button
                  onClick={startScan}
                  className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-display uppercase tracking-wider flex items-center gap-2 hover:bg-primary/90 transition-all neon-border"
                >
                  <Play className="w-5 h-5" />
                  Start Scan
                </button>
              )}
              {isScanning && (
                <button
                  onClick={pauseScan}
                  className="px-6 py-3 bg-warning text-warning-foreground rounded-lg font-display uppercase tracking-wider flex items-center gap-2 hover:bg-warning/90 transition-all"
                >
                  <Pause className="w-5 h-5" />
                  Pause
                </button>
              )}
              {!isScanning && scanProgress > 0 && scanProgress < 100 && (
                <button
                  onClick={() => setIsScanning(true)}
                  className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-display uppercase tracking-wider flex items-center gap-2 hover:bg-primary/90 transition-all"
                >
                  <Play className="w-5 h-5" />
                  Resume
                </button>
              )}
              {scanProgress > 0 && (
                <button
                  onClick={resetScan}
                  className="px-6 py-3 bg-muted text-muted-foreground rounded-lg font-display uppercase tracking-wider flex items-center gap-2 hover:bg-muted/80 transition-all"
                >
                  <RotateCcw className="w-5 h-5" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scan Stats & Results */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-panel p-4 animate-fade-in" style={{ animationDelay: "200ms" }}>
              <div className="flex items-center gap-3">
                <Target className="w-8 h-8 text-primary" />
                <div>
                  <p className="text-2xl font-display font-bold text-foreground">{scanStats.devicesScanned}</p>
                  <p className="text-xs text-muted-foreground uppercase">Hosts Scanned</p>
                </div>
              </div>
            </div>
            <div className="glass-panel p-4 animate-fade-in" style={{ animationDelay: "250ms" }}>
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-8 h-8 text-destructive" />
                <div>
                  <p className="text-2xl font-display font-bold text-foreground">{scanStats.vulnerabilitiesFound}</p>
                  <p className="text-xs text-muted-foreground uppercase">Vulnerabilities</p>
                </div>
              </div>
            </div>
            <div className="glass-panel p-4 animate-fade-in" style={{ animationDelay: "300ms" }}>
              <div className="flex items-center gap-3">
                <Clock className="w-8 h-8 text-secondary" />
                <div>
                  <p className="text-2xl font-display font-bold text-foreground">{scanStats.estimatedTimeLeft}</p>
                  <p className="text-xs text-muted-foreground uppercase">Est. Time Left</p>
                </div>
              </div>
            </div>
            <div className="glass-panel p-4 animate-fade-in" style={{ animationDelay: "350ms" }}>
              <div className="flex items-center gap-3">
                <Shield className="w-8 h-8 text-success" />
                <div>
                  <p className="text-2xl font-display font-bold text-foreground">{scanStats.portsChecked.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground uppercase">Ports Checked</p>
                </div>
              </div>
            </div>
          </div>


          {/* Vulnerabilities Found */}
          <div className="glass-panel p-6 animate-fade-in" style={{ animationDelay: "400ms" }}>
            <h3 className="text-lg font-display font-semibold text-foreground mb-4">
              Vulnerabilities Detected
            </h3>

            {vulnerabilities.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {isScanning ? (
                  "Scanning for vulnerabilities..."
                ) : scanProgress >= 100 ? (
                  <div className="flex flex-col items-center gap-2">
                    <Shield className="w-8 h-8 text-success opacity-50" />
                    <p>No vulnerabilities detected</p>
                  </div>
                ) : (
                  "Start a scan to detect vulnerabilities"
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {vulnerabilities.map((vuln, index) => (
                  <div
                    key={vuln.id}
                    className={cn(
                      "p-4 rounded-lg border animate-fade-in",
                      getSeverityStyles(vuln.severity)
                    )}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold">{vuln.name}</h4>
                      <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded-full bg-background/50">
                        {vuln.severity}
                      </span>
                    </div>
                    <p className="text-sm opacity-80 mb-2">{vuln.description}</p>
                    <div className="flex flex-wrap gap-4 text-xs opacity-70">
                      {vuln.cve && <span className="font-mono bg-background/30 px-1 rounded">{vuln.cve}</span>}
                      <span className="font-mono bg-background/30 px-1 rounded">
                        Host: {vuln.host}{vuln.port ? `:${vuln.port}` : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

// Add missing Scan icon component
const Scan = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 7V5a2 2 0 0 1 2-2h2" />
    <path d="M17 3h2a2 2 0 0 1 2 2v2" />
    <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
    <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
    <line x1="7" y1="12" x2="17" y2="12" />
  </svg>
);

export default ScanEngine;
