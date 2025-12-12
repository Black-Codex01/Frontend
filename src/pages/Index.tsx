
import { Layout } from "@/components/layout/Layout";
import { SecurityGauge } from "@/components/ui/SecurityGauge";
import { StatCard } from "@/components/ui/StatCard";
import { FeatureCard } from "@/components/ui/FeatureCard";
import { useEffect } from "react";
import { useDeviceStore, useAlertStore, useQuarantineStore } from "@/lib/store";
import {
  Network,
  AlertTriangle,
  Scan,
  Brain,
  ShieldOff,
  Key,
  Shield,
  Wifi,
  HardDrive,
  Activity,
} from "lucide-react";

const Index = () => {
  const { devices, fetchDevices } = useDeviceStore();
  const { alerts, fetchAlerts } = useAlertStore();
  const { fetchQuarantinedDevices } = useQuarantineStore();

  useEffect(() => {
    fetchDevices();
    fetchAlerts();
    fetchQuarantinedDevices();
  }, []);

  const activeDevices = devices.filter((d: any) => d.status === "online").length;
  const criticalAlerts = alerts.filter((a: any) => a.severity === "critical" && !a.acknowledged).length;
  const recentThreats = alerts.filter((a: any) => a.type === "threat" || a.type === "intrusion").length;

  return (
    <Layout>
      {/* Hero Section */}
      <section className="mb-12 animate-fade-in">
        <div className="glass-panel-glow p-8 relative overflow-hidden">
          <div className="scan-line" />

          <div className="flex flex-col lg:flex-row items-center gap-8">
            <div className="flex-1 text-center lg:text-left">
              <p className="text-xs uppercase tracking-[0.3em] text-primary mb-2">
                System Status: Online
              </p>
              <h1 className="text-4xl lg:text-5xl font-display font-bold text-foreground mb-4">
                Cyber Defense
                <br />
                <span className="neon-text text-primary">Command Center</span>
              </h1>
              <p className="text-muted-foreground max-w-md mx-auto lg:mx-0">
                Real-time network monitoring, threat detection, and automated
                security response for your digital infrastructure.
              </p>
            </div>

            <div className="flex-shrink-0">
              <SecurityGauge score={87} size={220} />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="mb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="animate-fade-in" style={{ animationDelay: "100ms" }}>
            <StatCard
              title="Active Devices"
              value={activeDevices}
              subtitle="Online now"
              icon={Wifi}
              trend="neutral"
              trendValue="Live"
              variant="success"
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "200ms" }}>
            <StatCard
              title="Network Traffic"
              value="-- TB"
              subtitle="Monitoring..."
              icon={Activity}
              trend="neutral"
              trendValue="Stable"
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "300ms" }}>
            <StatCard
              title="Threats Detected"
              value={recentThreats}
              subtitle="All time"
              icon={Shield}
              trend="neutral"
              trendValue="Log"
              variant={recentThreats > 0 ? "warning" : "success"}
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "400ms" }}>
            <StatCard
              title="Critical Alerts"
              value={criticalAlerts}
              subtitle="Requires attention"
              icon={AlertTriangle}
              trend={criticalAlerts > 0 ? "up" : "neutral"}
              trendValue={criticalAlerts > 0 ? "Action Req" : "Safe"}
              variant={criticalAlerts > 0 ? "danger" : "success"}
            />
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-display font-bold text-foreground">
              Security Modules
            </h2>
            <p className="text-sm text-muted-foreground">
              Access all defense systems and monitoring tools
            </p>
          </div>
          <Activity className="w-6 h-6 text-primary animate-pulse-slow" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <div className="animate-fade-in" style={{ animationDelay: "100ms" }}>
            <FeatureCard
              title="Network Topology"
              description="Interactive visualization of all connected nodes and their security status"
              icon={Network}
              href="/topology"
              variant="primary"
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "150ms" }}>
            <FeatureCard
              title="Device Inventory"
              description="Complete database of hardware assets with risk assessment and vendor data"
              icon={HardDrive}
              href="/inventory"
              variant="secondary"
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "200ms" }}>
            <FeatureCard
              title="Intruder Alert Feed"
              description="Real-time threat timeline with severity filtering and incident tracking"
              icon={AlertTriangle}
              href="/intruder-feed"
              variant="danger"
              badge={`${criticalAlerts} Critical`}
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "250ms" }}>
            <FeatureCard
              title="Scan Engine"
              description="Automated vulnerability detection with customizable scan profiles"
              icon={Scan}
              href="/scan-engine"
              variant="primary"
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "300ms" }}>
            <FeatureCard
              title="AI Security Analyst"
              description="Machine learning powered threat analysis and recommendations"
              icon={Brain}
              href="/ai-report"
              variant="accent"
              badge="Beta"
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "350ms" }}>
            <FeatureCard
              title="Quarantine Kill Switch"
              description="Emergency network isolation with comprehensive audit logging"
              icon={ShieldOff}
              href="/quarantine"
              variant="danger"
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: "400ms" }}>
            <FeatureCard
              title="Admin Login Center"
              description="Centralized device administration portal with secure access"
              icon={Key}
              href="/admin-center"
              variant="secondary"
            />
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
