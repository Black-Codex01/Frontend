import { Layout } from "@/components/layout/Layout";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Key, ExternalLink, Server, Router, Shield, Database, Wifi, Lock, Eye, EyeOff } from "lucide-react";
import { useDevices } from "@/lib/hooks";

const AdminCenter = () => {
  const { devices, fetchDevices } = useDevices();
  const [showCredentials, setShowCredentials] = useState<string | null>(null);

  useEffect(() => {
    fetchDevices();
  }, []);

  // Filter for infrastructure devices usually managed via admin panels
  const adminDevices = devices.filter(d =>
    ['router', 'gateway', 'server', 'switch', 'firewall', 'printer', 'iot'].some(type =>
      d.type.toLowerCase().includes(type) || d.name.toLowerCase().includes(type)
    )
  );

  const getDeviceIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('router') || t.includes('gateway')) return Router;
    if (t.includes('firewall')) return Shield;
    if (t.includes('server')) return Server;
    if (t.includes('database')) return Database;
    return Wifi;
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case "online": return "bg-success/20 text-success";
      case "offline": return "bg-muted text-muted-foreground";
      default: return "bg-warning/20 text-warning";
    }
  };

  return (
    <Layout>
      <div className="mb-6 animate-fade-in">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">
          Admin Login Center
        </h1>
        <p className="text-muted-foreground">
          Centralized device administration portal with secure access
        </p>
      </div>

      {/* Security Notice */}
      <div className="glass-panel p-4 mb-6 border border-warning/30 animate-fade-in" style={{ animationDelay: "100ms" }}>
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-warning" />
          <p className="text-sm text-warning">
            All admin access is logged and monitored. Use strong authentication and follow security protocols.
          </p>
        </div>
      </div>

      {/* Device Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {adminDevices.length === 0 ? (
          <div className="col-span-full text-center py-12 text-muted-foreground glass-panel">
            No manageable infrastructure devices found.
          </div>
        ) : (
          adminDevices.map((device, index) => {
            const Icon = getDeviceIcon(device.type);
            const status = device.status === 'active' ? 'online' : device.status;
            // Guess admin URL based on IP
            const adminUrl = `https://${device.ip}`;

            return (
              <div
                key={device.id}
                className="glass-panel p-6 hover:border-primary/50 transition-all group animate-fade-in"
                style={{ animationDelay: `${200 + index * 50}ms` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={cn(
                    "p-3 rounded-lg",
                    status === "online" && "bg-primary/20 text-primary",
                    status !== "online" && "bg-muted text-muted-foreground"
                  )}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className={cn(
                    "px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-full",
                    getStatusStyles(status)
                  )}>
                    {status}
                  </span>
                </div>

                <h3 className="text-lg font-display font-semibold text-foreground mb-1">
                  {device.name}
                </h3>
                <p className="text-sm font-mono text-secondary mb-4">{device.ip}</p>

                <div className="space-y-2 text-sm mb-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Type</span>
                    <span className="text-foreground capitalize">{device.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Vendor</span>
                    <span className="text-foreground">{device.manufacturer || 'Unknown'}</span>
                  </div>
                </div>

                {/* Credentials (Placeholder/Demo for now) */}
                <div className="p-3 rounded-lg bg-muted/30 mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider">
                      Credentials
                    </span>
                    <button
                      onClick={() => setShowCredentials(showCredentials === device.id ? null : device.id)}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showCredentials === device.id ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {showCredentials === device.id ? (
                    <div className="space-y-1 text-xs font-mono">
                      <p><span className="text-muted-foreground">User:</span> admin</p>
                      <p><span className="text-muted-foreground">Pass:</span> ********</p>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">Click eye to reveal</p>
                  )}
                </div>

                <a
                  href={adminUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-display uppercase tracking-wider text-sm transition-all",
                    status === "online"
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 neon-border"
                      : "bg-muted text-muted-foreground cursor-not-allowed"
                  )}
                  onClick={(e) => status !== "online" && e.preventDefault()}
                >
                  <Key className="w-4 h-4" />
                  Access Admin
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            );
          })
        )}
      </div>
    </Layout>
  );
};

export default AdminCenter;
