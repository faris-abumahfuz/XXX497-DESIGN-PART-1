import { mockDashboardData } from '../mock/sensorData';
import { TankStatus, SensorHealth } from '../types/telemetry';

const RAW_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const API_BASE_URL = RAW_BASE_URL.trim().replace(/\/+$/, '');

async function fetchJsonWithTimeout(url, timeoutMs = 4000) {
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

/**
 * Maps Görkem's FastAPI / PostgreSQL snake_case rows into the frontend UI model.
 */
function mapBackendToDashboard(readings, plants = [], irrigationLogs = null) {
  // Görkem's GET /sensor-readings returns rows ordered by recorded_at DESC
  const latest = readings[0];
  const activePlant = Array.isArray(plants) && plants.length > 0 ? plants[0] : null;

  const lowerThreshold = activePlant?.min_soil_moisture ?? 30;
  const upperThreshold = activePlant?.max_soil_moisture ?? 45;

  // Take up to 8 most recent readings and reverse to chronological order (oldest -> newest)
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

  const mappedLogs = Array.isArray(irrigationLogs)
    ? irrigationLogs.map((log, index) => ({
        id: log.id ?? `w-${index}`,
        timestamp: formatTimeLabel(log.watered_at || log.recorded_at || log.timestamp),
        durationSeconds: log.duration_seconds ?? 0,
        volumeMl: log.volume_ml ?? Math.round((log.duration_seconds ?? 0) * 15),
        triggeredBy: log.trigger_reason ?? 'Auto Threshold (< 30%)',
      }))
    : mockDashboardData.wateringLogs;

  return {
    system: {
      potId: activePlant?.pot_code ?? `POT-G17-0${latest.plant_id ?? 1}`,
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
    wateringLogs: mappedLogs,
  };
}

/**
 * Fetches live telemetry from FastAPI if VITE_API_BASE_URL is configured.
 * Falls back cleanly to mock data when working offline or awaiting server URL.
 */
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
      fetchJsonWithTimeout(`${API_BASE_URL}/irrigation-logs`),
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