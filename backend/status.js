const moment = require('moment');
const config = require('./config');
const storage = require('./storage');

function calculateAvailability(results) {
  if (!results || results.length === 0) return { availability: 0, avgResponseTime: 0, totalChecks: 0, successfulChecks: 0 };

  const effective = results.filter(r => !r.is_maintenance);
  if (effective.length === 0) return { availability: 0, avgResponseTime: 0, totalChecks: 0, successfulChecks: 0 };

  const successful = effective.filter(r => r.success);
  const availability = (successful.length / effective.length) * 100;

  const withRT = effective.filter(r => r.response_time_ms != null);
  const avgRT = withRT.length > 0
    ? withRT.reduce((sum, r) => sum + r.response_time_ms, 0) / withRT.length
    : 0;

  return {
    availability: Math.round(availability * 100) / 100,
    avgResponseTime: Math.round(avgRT),
    totalChecks: effective.length,
    successfulChecks: successful.length
  };
}

async function getTrendData(serviceId, hours = config.trendWindowHours) {
  const to = moment().toISOString();
  const from = moment().subtract(hours, 'hours').toISOString();
  const results = await storage.checkResults.getByTimeRange(serviceId, from, to);

  const slotMinutes = Math.max(5, Math.ceil((hours * 60) / 96));
  const slots = [];
  const slotData = new Map();

  let current = moment(from).startOf('minute');
  const end = moment(to).startOf('minute');

  while (current <= end) {
    const key = current.format('YYYY-MM-DD HH:mm');
    slots.push(key);
    slotData.set(key, []);
    current = current.add(slotMinutes, 'minutes');
  }

  for (const r of results) {
    const tm = moment(r.timestamp).startOf('minute');
    const slotStart = moment(from).startOf('minute');
    const diff = tm.diff(slotStart, 'minutes');
    const slotIndex = Math.floor(diff / slotMinutes);
    if (slotIndex >= 0 && slotIndex < slots.length) {
      slotData.get(slots[slotIndex]).push(r);
    }
  }

  return slots.map(slot => {
    const data = slotData.get(slot);
    const calc = calculateAvailability(data);
    return {
      timestamp: slot,
      availability: calc.availability,
      avgResponseTime: calc.avgResponseTime,
      checks: calc.totalChecks
    };
  });
}

async function getServiceStatus(serviceId) {
  const latest = await storage.checkResults.getLatest(serviceId, 1);
  if (!latest || latest.length === 0) {
    return {
      status: 'unknown',
      lastCheck: null,
      response_time_ms: null,
      error_message: null,
      in_maintenance: false
    };
  }

  const latestResult = latest[0];
  const active = await storage.maintenance.getActive(serviceId);
  const inMaintenance = active.length > 0;

  let status;
  if (inMaintenance) {
    status = 'maintenance';
  } else if (latestResult.success) {
    status = 'up';
  } else {
    status = 'down';
  }

  return {
    status,
    lastCheck: latestResult.timestamp,
    response_time_ms: latestResult.response_time_ms,
    error_message: latestResult.error_message,
    in_maintenance: inMaintenance,
    status_code: latestResult.status_code
  };
}

async function getServiceSummary(serviceId, hours = config.trendWindowHours) {
  const to = moment().toISOString();
  const from = moment().subtract(hours, 'hours').toISOString();
  const results = await storage.checkResults.getByTimeRange(serviceId, from, to);
  const stats = calculateAvailability(results);
  const status = await getServiceStatus(serviceId);

  return {
    ...status,
    availability: stats.availability,
    avgResponseTime: stats.avgResponseTime,
    totalChecks: stats.totalChecks,
    successfulChecks: stats.successfulChecks,
    trendHours: hours
  };
}

async function getTrendDataByRange(serviceId, from, to) {
  const results = await storage.checkResults.getByTimeRange(serviceId, from, to);

  const rangeMs = moment(to).diff(moment(from), 'minutes');
  const slotMinutes = Math.max(5, Math.ceil(rangeMs / 96));
  const slots = [];
  const slotData = new Map();

  let current = moment(from).startOf('minute');
  const end = moment(to).startOf('minute');

  while (current <= end) {
    const key = current.format('YYYY-MM-DD HH:mm');
    slots.push(key);
    slotData.set(key, []);
    current = current.add(slotMinutes, 'minutes');
  }

  for (const r of results) {
    const tm = moment(r.timestamp).startOf('minute');
    const slotStart = moment(from).startOf('minute');
    const diff = tm.diff(slotStart, 'minutes');
    const slotIndex = Math.floor(diff / slotMinutes);
    if (slotIndex >= 0 && slotIndex < slots.length) {
      slotData.get(slots[slotIndex]).push(r);
    }
  }

  return slots.map(slot => {
    const data = slotData.get(slot);
    const calc = calculateAvailability(data);
    return {
      timestamp: slot,
      availability: calc.availability,
      avgResponseTime: calc.avgResponseTime,
      checks: calc.totalChecks
    };
  });
}

async function getComparisonData(serviceId, fromA, toA, fromB, toB) {
  const [dataA, dataB] = await Promise.all([
    getTrendDataByRange(serviceId, fromA, toA),
    getTrendDataByRange(serviceId, fromB, toB)
  ]);

  const statsA = computePeriodStats(dataA);
  const statsB = computePeriodStats(dataB);

  return { periodA: { from: fromA, to: toA, data: dataA, stats: statsA }, periodB: { from: fromB, to: toB, data: dataB, stats: statsB } };
}

function computePeriodStats(data) {
  if (!data || data.length === 0) {
    return { avgAvailability: 0, avgResponseTime: 0, totalChecks: 0, faultCount: 0, hasData: false };
  }
  const withData = data.filter(d => d.checks > 0);
  if (withData.length === 0) {
    return { avgAvailability: 0, avgResponseTime: 0, totalChecks: 0, faultCount: 0, hasData: false };
  }
  const avgAvailability = withData.reduce((s, d) => s + d.availability, 0) / withData.length;
  const avgResponseTime = withData.reduce((s, d) => s + d.avgResponseTime, 0) / withData.length;
  const totalChecks = withData.reduce((s, d) => s + d.checks, 0);
  const faultCount = withData.filter(d => d.availability < 80).length;
  return { avgAvailability: Math.round(avgAvailability * 100) / 100, avgResponseTime: Math.round(avgResponseTime), totalChecks, faultCount, hasData: true };
}

module.exports = {
  calculateAvailability,
  getTrendData,
  getTrendDataByRange,
  getComparisonData,
  getServiceStatus,
  getServiceSummary
};
