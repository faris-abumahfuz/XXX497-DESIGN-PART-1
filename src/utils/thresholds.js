export function evaluateMoistureStatus(current, lower = 30, upper = 45) {
  if (current < lower) {
    return {
      label: 'Dry (Watering due)',
      badgeClass: 'bg-amber-50 text-amber-700',
      iconBgClass: 'bg-amber-100 text-amber-700',
    };
  }
  if (current > upper) {
    return {
      label: 'Saturated',
      badgeClass: 'bg-blue-50 text-blue-700',
      iconBgClass: 'bg-botanical-100 text-botanical-700',
    };
  }
  return {
    label: 'Optimal',
    badgeClass: 'bg-emerald-50 text-emerald-700',
    iconBgClass: 'bg-botanical-100 text-botanical-700',
  };
}

export function evaluateTemperatureStatus(tempC) {
  if (tempC < 18) {
    return { label: 'Cool', badgeClass: 'bg-blue-50 text-blue-700' };
  }
  if (tempC > 28) {
    return { label: 'Warm', badgeClass: 'bg-amber-50 text-amber-700' };
  }
  return { label: 'Ambient Normal', badgeClass: 'bg-emerald-50 text-emerald-700' };
}

export function evaluateLightStatus(lux) {
  if (lux < 300) {
    return { label: 'Low Light', badgeClass: 'bg-amber-50 text-amber-700' };
  }
  if (lux > 1500) {
    return { label: 'Bright Direct', badgeClass: 'bg-blue-50 text-blue-700' };
  }
  return { label: 'Adequate', badgeClass: 'bg-emerald-50 text-emerald-700' };
}