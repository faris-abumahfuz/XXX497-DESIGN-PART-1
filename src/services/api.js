import { mockDashboardData } from '../mock/sensorData';
import { TankStatus, SensorHealth } from '../types/telemetry';

const RAW_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const API_BASE_URL = RAW_BASE_URL.trim().replace(/\/+$/, '');

async function fetchJsonWithTimeout(url, timeoutMs = 65000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function formatTimeLabel(isoString) {
  if (!isoString) return 'Unknown';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatLogTimestamp(isoString) {
  if (!isoString) return 'Unknown time';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function mapIrrigationLogs(logs = []) {
  if (!Array.isArray(logs)) return [];
  return logs.map((log) => ({
    id: `w-${log.id}`,
    timestamp: formatLogTimestamp(log.applied_at),
    durationSeconds: log.duration_seconds ?? 0,
    volumeMl:
      log.amount_of_water != null
        ? Math.round(Number(log.amount_of_water))
        : (log.duration_seconds ?? 0) * 15,
    triggeredBy:
      log.mode === 'automatic'
        ? 'Auto Threshold (< 30%)'
        : log.mode || 'Autonomous ESP32',
  }));
}

function mapBackendToDashboard(readings, plants = [], irrigationLogs = null) {
  const latest = readings[0];
  const activePlant = Array.isArray(plants) && plants.length > 0 ? plants[0] : null;

  const lowerThreshold = activePlant?.min_soil_moisture ?? 30;
  const upperThreshold = activePlant?.max_soil_moisture ?? 45;

  const chronologicalReadings = [...readings]
    .slice(0, 8)
    .reverse()
    .map((row) => ({
      timestamp: formatTimeLabel(row.recorded_at),
      moisture: Math.round(Number(row.soil_moisture ?? 0)),
      temp: Number(Number(row.temperature ?? 0).toFixed(1)),
      light: Math.round(Number(row.light ?? 0)),
      watered: false,
    }));

  return {
    system: {
      potId: activePlant?.plant_name || `POT-G17-0${latest.plant_id ?? 1}`,
      lastHeartbeat: `Synced ${formatTimeLabel(latest.recorded_at)}`,
      serverConnected: true,
      connectionLabel: 'Live Server',
      sensorStatus: latest.sensor_status ?? SensorHealth.HEALTHY,
      tankStatus: latest.tank_status ?? TankStatus.NORMAL,
    },
    live: {
      moisture: {
        current: Math.round(Number(latest.soil_moisture ?? 0)),
        lowerThreshold,
        upperThreshold,
        unit: '%',
      },
      temperature: {
        current: Number(Number(latest.temperature ?? 0).toFixed(1)),
        unit: '°C',
      },
      light: {
        current: Math.round(Number(latest.light ?? 0)),
        unit: 'lux',
      },
    },
    history:
      chronologicalReadings.length > 0
        ? chronologicalReadings
        : mockDashboardData.history,
    wateringLogs:
      irrigationLogs !== null
        ? mapIrrigationLogs(irrigationLogs)
        : mockDashboardData.wateringLogs,
  };
}

export async function fetchDashboardData() {
  if (!API_BASE_URL) {
    return {
      ...mockDashboardData,
      system: {
        ...mockDashboardData.system,
        serverConnected: false,
        lastHeartbeat: 'Local Mock Mode',
      },
    };
  }

  try {
    const [readingsRes, plantsRes, logsRes] = await Promise.allSettled([
      fetchJsonWithTimeout(`${API_BASE_URL}/sensor-readings`),
      fetchJsonWithTimeout(`${API_BASE_URL}/plants`),
      fetchJsonWithTimeout(`${API_BASE_URL}/irrigation-logs?limit=10`),
    ]);

    if (
      readingsRes.status !== 'fulfilled' ||
      !Array.isArray(readingsRes.value) ||
      readingsRes.value.length === 0
    ) {
      throw new Error('No live sensor readings returned');
    }

    const plants = plantsRes.status === 'fulfilled' ? plantsRes.value : [];
    const logs = logsRes.status === 'fulfilled' ? logsRes.value : null;

    return mapBackendToDashboard(readingsRes.value, plants, logs);
  } catch (err) {
    console.warn('[Telemetry API] Falling back to mock dataset:', err.message);
    return {
      ...mockDashboardData,
      system: {
        ...mockDashboardData.system,
        serverConnected: false,
        lastHeartbeat: 'Server Offline · Fallback Data',
      },
    };
  }
}
