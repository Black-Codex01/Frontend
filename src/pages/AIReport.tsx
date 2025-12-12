import { Layout } from "@/components/layout/Layout";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Brain, ChevronDown, Sparkles, AlertTriangle, Shield, TrendingUp, Loader2 } from "lucide-react";
import { useDevices } from "@/lib/hooks";
import { aiAPI } from "@/lib/api";

interface Device {
  id: string;
  name: string;
  type: string;
  ip: string;
  riskScore: number;
}

interface AIAnalysis {
  summary: string;
  riskAssessment: string;
  threats: string[];
  recommendations: string[];
  prediction: string;
}

const AIReport = () => {
  const { devices: storeDevices, fetchDevices } = useDevices();
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  // Map store devices to local interface
  const devices: Device[] = storeDevices.map((d: any) => ({
    id: d.id,
    name: d.name,
    type: d.device_type || d.type || 'Unknown',
    ip: d.ip,
    riskScore: d.risk_score || 0
  }));

  const handleDeviceSelect = async (device: Device) => {
    setSelectedDevice(device);
    setDropdownOpen(false);
    setIsAnalyzing(true);
    setAnalysis(null);

    try {
      const { data } = await aiAPI.analyze(device.id);

      // Transform API response to AIAnalysis interface
      // Backend returns: { analysis: { summary, riskAssessment: { factors... }, recommendations: [], ... } }
      const apiAnalysis = data.analysis;

      setAnalysis({
        summary: apiAnalysis.summary,
        riskAssessment: apiAnalysis.riskAssessment.factors ? apiAnalysis.riskAssessment.factors.join('. ') : "Risk assessment completed.",
        threats: apiAnalysis.vulnerabilities?.details?.map((v: any) => `${v.severity.toUpperCase()}: ${v.title}`) || [],
        recommendations: apiAnalysis.recommendations?.map((r: any) => r.action) || [],
        prediction: "AI prediction based on current threat vectors." // Backend doesn't seem to return prediction yet
      });
    } catch (error) {
      console.error("Analysis failed:", error);
      setAnalysis({
        summary: "Failed to generate analysis.",
        riskAssessment: "Error connecting to AI service.",
        threats: [],
        recommendations: ["Retry analysis"],
        prediction: "N/A"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <Layout>
      <div className="mb-6 animate-fade-in">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-display font-bold text-foreground">
            AI Security Analyst
          </h1>
          <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider bg-accent/20 text-accent rounded-full border border-accent/30">
            Beta
          </span>
        </div>
        <p className="text-muted-foreground">
          Machine learning powered threat analysis and security recommendations
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Device Selector */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-panel p-6 animate-fade-in" style={{ animationDelay: "100ms" }}>
            <div className="flex items-center gap-3 mb-4">
              <Brain className="w-6 h-6 text-accent" />
              <h2 className="text-lg font-display font-semibold text-foreground">
                Select Device
              </h2>
            </div>

            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="w-full px-4 py-3 bg-input border border-border rounded-lg text-left flex items-center justify-between hover:border-primary/50 transition-colors"
              >
                <span className={cn(
                  selectedDevice ? "text-foreground" : "text-muted-foreground"
                )}>
                  {selectedDevice ? selectedDevice.name : "Choose a device..."}
                </span>
                <ChevronDown className={cn(
                  "w-5 h-5 text-muted-foreground transition-transform",
                  dropdownOpen && "rotate-180"
                )} />
              </button>

              {dropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 glass-panel border border-border rounded-lg overflow-hidden z-10 animate-fade-in">
                  {devices.map((device) => (
                    <button
                      key={device.id}
                      onClick={() => handleDeviceSelect(device)}
                      className="w-full px-4 py-3 text-left hover:bg-muted/50 transition-colors border-b border-border/30 last:border-0"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-foreground font-medium">{device.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{device.ip}</p>
                        </div>
                        <span className={cn(
                          "text-xs font-mono px-2 py-0.5 rounded-full",
                          device.riskScore >= 80 && "bg-destructive/20 text-destructive",
                          device.riskScore >= 50 && device.riskScore < 80 && "bg-warning/20 text-warning",
                          device.riskScore < 50 && "bg-success/20 text-success"
                        )}>
                          {device.riskScore}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats */}
          {selectedDevice && (
            <div className="glass-panel p-6 animate-fade-in" style={{ animationDelay: "200ms" }}>
              <h3 className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-4">
                Device Overview
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="text-foreground">{selectedDevice.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">IP Address</span>
                  <span className="text-foreground font-mono">{selectedDevice.ip}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Risk Score</span>
                  <span className={cn(
                    "font-bold",
                    selectedDevice.riskScore >= 80 && "text-destructive",
                    selectedDevice.riskScore >= 50 && selectedDevice.riskScore < 80 && "text-warning",
                    selectedDevice.riskScore < 50 && "text-success"
                  )}>
                    {selectedDevice.riskScore}/100
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Analysis Results */}
        <div className="lg:col-span-2">
          {!selectedDevice && (
            <div className="glass-panel p-12 text-center animate-fade-in" style={{ animationDelay: "100ms" }}>
              <Brain className="w-16 h-16 text-accent/50 mx-auto mb-4" />
              <h3 className="text-xl font-display font-semibold text-foreground mb-2">
                AI Analysis Ready
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Select a device from the list to generate an AI-powered security analysis with threat predictions and recommendations.
              </p>
            </div>
          )}

          {isAnalyzing && (
            <div className="glass-panel-glow p-12 text-center animate-fade-in">
              <div className="relative w-20 h-20 mx-auto mb-6">
                <Loader2 className="w-20 h-20 text-accent animate-spin" />
                <Sparkles className="w-8 h-8 text-accent absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
              <h3 className="text-xl font-display font-semibold text-foreground mb-2">
                Analyzing Device
              </h3>
              <p className="text-muted-foreground">
                Running neural network analysis on {selectedDevice?.name}...
              </p>
            </div>
          )}

          {analysis && !isAnalyzing && (
            <div className="space-y-6 animate-fade-in">
              {/* Summary */}
              <div className="glass-panel-glow p-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-lg bg-accent/20 text-accent">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-display font-semibold text-foreground mb-2">
                      AI Summary
                    </h3>
                    <p className="text-foreground leading-relaxed">
                      {analysis.summary}
                    </p>
                  </div>
                </div>
              </div>

              {/* Risk Assessment */}
              <div className="glass-panel p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Shield className="w-5 h-5 text-secondary" />
                  <h3 className="text-lg font-display font-semibold text-foreground">
                    Risk Assessment
                  </h3>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  {analysis.riskAssessment}
                </p>
              </div>

              {/* Threats */}
              <div className="glass-panel p-6">
                <div className="flex items-center gap-3 mb-4">
                  <AlertTriangle className="w-5 h-5 text-destructive" />
                  <h3 className="text-lg font-display font-semibold text-foreground">
                    Identified Threats
                  </h3>
                </div>
                <ul className="space-y-2">
                  {analysis.threats.map((threat, index) => (
                    <li key={index} className="flex items-start gap-2 text-muted-foreground">
                      <span className="text-destructive mt-1">•</span>
                      {threat}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Recommendations */}
              <div className="glass-panel p-6">
                <div className="flex items-center gap-3 mb-4">
                  <TrendingUp className="w-5 h-5 text-success" />
                  <h3 className="text-lg font-display font-semibold text-foreground">
                    Recommendations
                  </h3>
                </div>
                <ol className="space-y-2">
                  {analysis.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start gap-3 text-muted-foreground">
                      <span className="text-success font-mono text-sm">{index + 1}.</span>
                      {rec}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Prediction */}
              <div className="glass-panel p-6 border-l-4 border-accent">
                <div className="flex items-center gap-3 mb-2">
                  <Brain className="w-5 h-5 text-accent" />
                  <h3 className="text-sm font-display uppercase tracking-wider text-accent">
                    AI Prediction
                  </h3>
                </div>
                <p className="text-foreground italic">
                  "{analysis.prediction}"
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default AIReport;
