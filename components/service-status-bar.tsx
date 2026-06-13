"use client";

import { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface ServiceStatus {
  key: string;
  label: string;
  online: boolean;
  status: number;
}

export function ServiceStatusBar() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [loading, setLoading] = useState(false);

  const check = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = await res.json();
      setServices(data.services ?? []);
    } catch {
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    check();
    const interval = setInterval(check, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs">
      <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
        <Activity className="h-3.5 w-3.5" /> Services
      </span>
      {services.length === 0 && (
        <span className="text-muted-foreground">checking…</span>
      )}
      {services.map((s) => (
        <span key={s.key} className="flex items-center gap-1.5">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              s.online ? "bg-green-500" : "bg-red-500"
            )}
          />
          <span
            className={cn(
              s.online ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {s.label}
          </span>
        </span>
      ))}
      <button
        type="button"
        onClick={check}
        className="ml-auto text-muted-foreground hover:text-foreground"
        aria-label="Refresh service status"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
      </button>
    </div>
  );
}
