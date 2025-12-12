import { Layout } from "@/components/layout/Layout";
import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { Search, Filter, ArrowUpDown, ChevronDown } from "lucide-react";

interface Device {
  id: string;
  name: string;
  type: string;
  ip: string;
  mac: string;
  vendor: string;
  os: string;
  riskScore: number;
  lastSeen: string;
  status: "active" | "inactive" | "quarantined";
}

const devices: Device[] = [
  { id: "1", name: "Web Server 01", type: "Server", ip: "10.0.1.10", mac: "00:1A:2B:3C:4D:5E", vendor: "Dell", os: "Ubuntu 22.04", riskScore: 15, lastSeen: "2 min ago", status: "active" },
  { id: "2", name: "App Server 01", type: "Server", ip: "10.0.1.11", mac: "00:1A:2B:3C:4D:5F", vendor: "HP", os: "CentOS 8", riskScore: 35, lastSeen: "5 min ago", status: "active" },
  { id: "3", name: "Database Primary", type: "Database", ip: "10.0.2.10", mac: "00:1A:2B:3C:4D:60", vendor: "Dell", os: "Oracle Linux", riskScore: 10, lastSeen: "1 min ago", status: "active" },
  { id: "4", name: "Workstation-JSmith", type: "Workstation", ip: "10.0.3.100", mac: "00:1A:2B:3C:4D:61", vendor: "Lenovo", os: "Windows 11", riskScore: 85, lastSeen: "10 min ago", status: "active" },
  { id: "5", name: "Workstation-MJones", type: "Workstation", ip: "10.0.3.101", mac: "00:1A:2B:3C:4D:62", vendor: "Dell", os: "Windows 10", riskScore: 25, lastSeen: "1 hour ago", status: "inactive" },
  { id: "6", name: "Mobile-CEO", type: "Mobile", ip: "10.0.4.50", mac: "00:1A:2B:3C:4D:63", vendor: "Apple", os: "iOS 17", riskScore: 20, lastSeen: "30 min ago", status: "active" },
  { id: "7", name: "Network Printer", type: "Printer", ip: "10.0.5.10", mac: "00:1A:2B:3C:4D:64", vendor: "HP", os: "Firmware 3.2", riskScore: 45, lastSeen: "2 days ago", status: "inactive" },
  { id: "8", name: "IoT Sensor Hub", type: "IoT", ip: "10.0.6.10", mac: "00:1A:2B:3C:4D:65", vendor: "Arduino", os: "Custom", riskScore: 95, lastSeen: "5 min ago", status: "quarantined" },
  { id: "9", name: "VoIP Phone 01", type: "VoIP", ip: "10.0.7.10", mac: "00:1A:2B:3C:4D:66", vendor: "Cisco", os: "SIP 2.0", riskScore: 30, lastSeen: "15 min ago", status: "active" },
  { id: "10", name: "Backup Server", type: "Server", ip: "10.0.1.20", mac: "00:1A:2B:3C:4D:67", vendor: "Synology", os: "DSM 7", riskScore: 12, lastSeen: "3 min ago", status: "active" },
];

const Inventory = () => {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<keyof Device>("riskScore");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredDevices = useMemo(() => {
    return devices
      .filter((device) => {
        const matchesSearch = 
          device.name.toLowerCase().includes(search.toLowerCase()) ||
          device.ip.includes(search) ||
          device.mac.toLowerCase().includes(search.toLowerCase());
        const matchesType = typeFilter === "all" || device.type === typeFilter;
        const matchesStatus = statusFilter === "all" || device.status === statusFilter;
        return matchesSearch && matchesType && matchesStatus;
      })
      .sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        if (typeof aVal === "number" && typeof bVal === "number") {
          return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
        }
        return sortOrder === "asc" 
          ? String(aVal).localeCompare(String(bVal))
          : String(bVal).localeCompare(String(aVal));
      });
  }, [search, sortBy, sortOrder, typeFilter, statusFilter]);

  const getRiskBarColor = (score: number) => {
    if (score >= 80) return "bg-destructive";
    if (score >= 50) return "bg-orange-500";
    if (score >= 30) return "bg-warning";
    return "bg-success";
  };

  const handleSort = (column: keyof Device) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("desc");
    }
  };

  const uniqueTypes = [...new Set(devices.map((d) => d.type))];

  return (
    <Layout>
      <div className="mb-6 animate-fade-in">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">
          Device Inventory
        </h1>
        <p className="text-muted-foreground">
          Complete asset database with risk assessment and vendor information
        </p>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 mb-6 animate-fade-in" style={{ animationDelay: "100ms" }}>
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by name, IP, or MAC..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-input border border-border rounded-md text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="pl-10 pr-8 py-2 bg-input border border-border rounded-md text-foreground appearance-none focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="all">All Types</option>
              {uniqueTypes.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-4 pr-8 py-2 bg-input border border-border rounded-md text-foreground appearance-none focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="quarantined">Quarantined</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel overflow-hidden animate-fade-in" style={{ animationDelay: "200ms" }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/50 bg-muted/30">
                {[
                  { key: "name", label: "Device Name" },
                  { key: "type", label: "Type" },
                  { key: "ip", label: "IP Address" },
                  { key: "vendor", label: "Vendor" },
                  { key: "os", label: "OS" },
                  { key: "riskScore", label: "Risk Score" },
                  { key: "lastSeen", label: "Last Seen" },
                  { key: "status", label: "Status" },
                ].map((col) => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key as keyof Device)}
                    className="px-4 py-3 text-left text-xs uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {col.label}
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredDevices.map((device, index) => (
                <tr
                  key={device.id}
                  className="border-b border-border/30 hover:bg-muted/20 transition-colors animate-fade-in"
                  style={{ animationDelay: `${300 + index * 50}ms` }}
                >
                  <td className="px-4 py-3 font-medium text-foreground">{device.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{device.type}</td>
                  <td className="px-4 py-3 font-mono text-sm text-secondary">{device.ip}</td>
                  <td className="px-4 py-3 text-muted-foreground">{device.vendor}</td>
                  <td className="px-4 py-3 text-muted-foreground text-sm">{device.os}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={cn("h-full transition-all", getRiskBarColor(device.riskScore))}
                          style={{ width: `${device.riskScore}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono">{device.riskScore}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-sm">{device.lastSeen}</td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      "px-2 py-1 text-xs uppercase tracking-wider rounded-full",
                      device.status === "active" && "bg-success/20 text-success",
                      device.status === "inactive" && "bg-muted text-muted-foreground",
                      device.status === "quarantined" && "bg-destructive/20 text-destructive"
                    )}>
                      {device.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredDevices.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No devices match your search criteria
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Inventory;
