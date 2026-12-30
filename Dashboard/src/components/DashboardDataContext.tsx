"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { ALL_ZONES, type ZoneSummary } from "@/components/ZoneSwitcher";

export interface TableData {
  _id?: string;
  deviceId: string;
  serialNumber?: string;
  name: string;
  venueName: string;
  location: string;
  deviceToken: string;
  pricePerGame: number;
  currency: string;
  subscriptionTier: string;
  subscriptionStatus: string;
  firmwareVersion: string;
  lastHeartbeat: string | null;
  rssi: number;
  localIp: string;
  chipId: string;
  freeHeap?: number;
  resetReason?: string;
  rc522Ok?: boolean;
  offlineQueueCount?: number;
  bootCount?: number;
  totalRacksLifetime: number;
  maintenanceLocked?: boolean;
  isOnline: boolean;
  secondsSinceHeartbeat: number | null;
  todayRacks: number;
  todayRevenue: number;
  isArmed: boolean;
  armedRemainingSec: number;
  otaCmd?: {
    pending: boolean;
    targetVersion: string;
    firmwareUrl: string;
    status: "idle" | "pending" | "downloading" | "success" | "failed";
    errorMessage?: string;
  };
}

export interface CardData {
  _id?: string;
  cardUid: string;
  staffName: string;
  staffId: string;
  role: "admin" | "manager" | "staff" | "vip_member";
  status: "active" | "blocked";
  assignedTables: string[];
  dailyLimit: number;
  totalGamesUnlocked: number;
  totalRevenueGenerated: number;
  lastUsedAt: string | null;
  lastUsedDevice: string;
  notes: string;
}

export interface EventData {
  _id: string;
  deviceId: string;
  tableName: string;
  event: string;
  trigger: string;
  cardUid: string;
  staffName: string;
  staffId: string;
  priceCharged: number;
  currency: string;
  syncedFromOffline: boolean;
  createdAt: string;
  rssi?: number;
  localIp?: string;
}

export interface ReconciliationData {
  _id?: string;
  shiftDate: string;
  shiftLabel: string;
  managerName: string;
  expectedCashFromCoinBox: number;
  expectedRevenueFromStaffRfid: number;
  actualCashCounted: number;
  variance: number;
  notes: string;
  status: "balanced" | "shortage" | "overage";
  createdAt: string;
}

export interface ChartItem {
  date: string;
  label: string;
  racks: number;
  rfidRacks: number;
  buttonRacks: number;
  revenue: number;
  alerts: number;
}

export interface SummaryData {
  todayRevenue: number;
  todayRacks: number;
  todayRfidRacks: number;
  todayButtonRacks: number;
  todayRfidRevenue: number;
  todayCoinBoxRevenue: number;
  securityAlertsToday: number;
  sevenDayRevenue: number;
  sevenDayRacks: number;
  onlineTablesCount: number;
  totalTablesCount: number;
  activeCardsCount: number;
  blockedCardsCount: number;
}

interface DashboardDataContextValue {
  zones: ZoneSummary[];
  zone: string;
  zoneSwitching: boolean;
  lastSyncTime: string;
  loading: boolean;
  errorMsg: string | null;
  summary: SummaryData | null;
  tables: TableData[];
  cards: CardData[];
  events: EventData[];
  chart: ChartItem[];
  reconciliations: ReconciliationData[];
  fetchDashboardData: () => Promise<void>;
  fetchZones: () => Promise<void>;
  handleSelectZone: (nextZone: string) => void;
  handleZonesChanged: (next: ZoneSummary[]) => void;
}

const DashboardDataContext = createContext<DashboardDataContextValue | null>(null);

export function DashboardDataProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();

  const [zones, setZones] = useState<ZoneSummary[]>([]);
  const [zone, setZone] = useState<string>(ALL_ZONES);
  const [zoneSwitching, setZoneSwitching] = useState(false);
  const zoneRef = useRef<string | null>(null);

  const [lastSyncTime, setLastSyncTime] = useState<string>("Just now");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [tables, setTables] = useState<TableData[]>([]);
  const [cards, setCards] = useState<CardData[]>([]);
  const [events, setEvents] = useState<EventData[]>([]);
  const [chart, setChart] = useState<ChartItem[]>([]);
  const [reconciliations, setReconciliations] = useState<ReconciliationData[]>([]);

  const fetchDashboardData = useCallback(async () => {
    const requestedZone = zoneRef.current;
    let stale = false;
    try {
      const url =
        requestedZone === null
          ? "/api/dashboard"
          : `/api/dashboard?zone=${encodeURIComponent(requestedZone)}`;
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 401) return;
      const data = await res.json();
      if (requestedZone !== null && zoneRef.current !== requestedZone) {
        stale = true;
        return;
      }
      if (data.ok) {
        if (data.zone) {
          zoneRef.current = data.zone;
          setZone(data.zone);
        }
        setSummary(data.summary);
        setTables(data.tables || []);
        setCards(data.cards || []);
        setEvents(data.recentEvents || []);
        setChart(data.dailyChart || []);
        setReconciliations(data.reconciliations || []);
        setLastSyncTime(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        );
        setErrorMsg(null);
      } else {
        setErrorMsg(data.error || "Failed to load telemetry data");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Network error";
      setErrorMsg(message);
    } finally {
      if (!stale) {
        setLoading(false);
        setZoneSwitching(false);
      }
    }
  }, []);

  const fetchZones = useCallback(async () => {
    try {
      const res = await fetch("/api/zones", { cache: "no-store" });
      if (res.status === 401) return;
      const data = await res.json();
      if (data.ok) setZones(data.zones || []);
    } catch {
      // Keep last known zones
    }
  }, []);

  const handleSelectZone = useCallback(
    (nextZone: string) => {
      zoneRef.current = nextZone;
      setZone(nextZone);
      setZoneSwitching(true);
      fetchDashboardData();
      fetch("/api/zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "select", name: nextZone }),
      }).catch(() => {});
    },
    [fetchDashboardData]
  );

  const handleZonesChanged = useCallback(
    (next: ZoneSummary[]) => {
      setZones(next);
      const current = zoneRef.current;
      if (current && current !== ALL_ZONES && !next.some((z) => z.name === current)) {
        handleSelectZone(ALL_ZONES);
      } else {
        fetchDashboardData();
      }
    },
    [fetchDashboardData, handleSelectZone]
  );

  // Fetch once when authenticated and keep polling silently across route changes
  useEffect(() => {
    if (status !== "authenticated") return;
    fetchDashboardData();
    fetchZones();
    const interval = setInterval(fetchDashboardData, 8000);
    const zoneInterval = setInterval(fetchZones, 30000);
    return () => {
      clearInterval(interval);
      clearInterval(zoneInterval);
    };
  }, [status, fetchDashboardData, fetchZones]);

  return (
    <DashboardDataContext.Provider
      value={{
        zones,
        zone,
        zoneSwitching,
        lastSyncTime,
        loading,
        errorMsg,
        summary,
        tables,
        cards,
        events,
        chart,
        reconciliations,
        fetchDashboardData,
        fetchZones,
        handleSelectZone,
        handleZonesChanged,
      }}
    >
      {children}
    </DashboardDataContext.Provider>
  );
}

export function useDashboardData() {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) {
    throw new Error("useDashboardData must be used inside DashboardDataProvider");
  }
  return ctx;
}
