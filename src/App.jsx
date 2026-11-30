import React, { useState, useEffect } from 'react';
import { Thermometer, Sun } from 'lucide-react';
import DashboardLayout from './components/layout/DashboardLayout';
import MoistureCard from './components/telemetry/MoistureCard';
import ClimateCard from './components/telemetry/ClimateCard';
import ReservoirCard from './components/telemetry/ReservoirCard';
import HistoricalTrends from './components/charts/HistoricalTrends';
import WateringEventLog from './components/history/WateringEventLog';
import { fetchDashboardData } from './services/api';
import { evaluateTemperatureStatus, evaluateLightStatus } from './utils/thresholds';

const POLL_INTERVAL_MS = 15000; // 15 seconds

export default function App() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function syncTelemetry() {
      const latestData = await fetchDashboardData();
      if (isMounted) {
        setData(latestData);
      }
    }

    syncTelemetry();
    const intervalId = setInterval(syncTelemetry, POLL_INTERVAL_MS);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm font-medium">
        Loading live sensor telemetry...
      </div>
    );
  }

  const tempStatus = evaluateTemperatureStatus(data.live.temperature.current);
  const lightStatus = evaluateLightStatus(data.live.light.current);

  return (
    <DashboardLayout system={data.system}>
      {/* Live Sensor Grid: 1 col on mobile, 2 on tablet, 4 on desktop */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MoistureCard moisture={data.live.moisture} />
        <ClimateCard
          title="Temperature"
          value={data.live.temperature.current}
          unit={data.live.temperature.unit}
          icon={Thermometer}
          badgeText={tempStatus.label}
          badgeClass={tempStatus.badgeClass}
        />
        <ClimateCard
          title="Ambient Light"
          value={data.live.light.current}
          unit={data.live.light.unit}
          icon={Sun}
          badgeText={lightStatus.label}
          badgeClass={lightStatus.badgeClass}
        />
        <ReservoirCard status={data.system.tankStatus} />
      </section>

      {/* Analytics & Events Grid: Single column on mobile, 2/3 and 1/3 split on desktop */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <HistoricalTrends
            history={data.history}
            lowerThreshold={data.live.moisture.lowerThreshold}
            upperThreshold={data.live.moisture.upperThreshold}
          />
        </div>
        <div className="lg:col-span-1">
          <WateringEventLog logs={data.wateringLogs} />
        </div>
      </section>
    </DashboardLayout>
  );
}
