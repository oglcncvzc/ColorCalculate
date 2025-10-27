/**
 * Paint calculation utilities
 * JavaScript port of Python paint calculation functions
 */

/**
 * Calculate paint amount in grams based on area and coating factor
 * @param {number} areaMm2 - Area in square millimeters
 * @param {number} coatingFactor - Coating weight factor (default: 1.0)
 * @returns {object} Paint calculation results
 */
export function calculatePaint(areaMm2, coatingFactor = 1.0) {
  if (areaMm2 <= 0) {
    return {
      grams: 0.0,
      areaMm2: 0.0,
      coatingFactor: coatingFactor
    };
  }

  const grams = areaMm2 * coatingFactor;

  return {
    grams: Math.round(grams * 100) / 100, // 2 decimal places
    areaMm2: Math.round(areaMm2 * 100) / 100,
    coatingFactor: coatingFactor
  };
}

/**
 * Calculate paint for multiple colors
 * @param {Array} colors - Array of color objects with area information
 * @param {number} coatingFactor - Coating weight factor
 * @returns {Array} Colors with paint calculations
 */
export function calculatePaintForColors(colors, coatingFactor = 1.0) {
  return colors.map(color => ({
    ...color,
    paint: calculatePaint(color.areaMm2 || 0, coatingFactor)
  }));
}

/**
 * Calculate total paint amount from multiple colors
 * @param {Array} colors - Array of color objects with paint calculations
 * @returns {object} Total paint calculation
 */
export function calculateTotalPaint(colors) {
  const totalGrams = colors.reduce((sum, color) => {
    return sum + (color.paint?.grams || 0);
  }, 0);

  const totalArea = colors.reduce((sum, color) => {
    return sum + (color.areaMm2 || 0);
  }, 0);

  return {
    grams: Math.round(totalGrams * 100) / 100,
    areaMm2: Math.round(totalArea * 100) / 100,
    colorCount: colors.length
  };
}

/**
 * Convert area units
 */
export const AreaConverter = {
  // mm² to other units
  mm2ToCm2: (mm2) => mm2 / 100,
  mm2ToM2: (mm2) => mm2 / 1000000,
  mm2ToInch2: (mm2) => mm2 / 645.16,

  // Other units to mm²
  cm2ToMm2: (cm2) => cm2 * 100,
  m2ToMm2: (m2) => m2 * 1000000,
  inch2ToMm2: (inch2) => inch2 * 645.16
};

/**
 * Convert weight units
 */
export const WeightConverter = {
  // Grams to other units
  gramsToKg: (grams) => grams / 1000,
  gramsToOz: (grams) => grams / 28.35,
  gramsToLb: (grams) => grams / 453.59,

  // Other units to grams
  kgToGrams: (kg) => kg * 1000,
  ozToGrams: (oz) => oz * 28.35,
  lbToGrams: (lb) => lb * 453.59
};

/**
 * Paint calculation with different coating types
 */
export const CoatingTypes = {
  LIGHT: { factor: 0.8, name: "Light Coating", description: "Thin layer" },
  NORMAL: { factor: 1.0, name: "Normal Coating", description: "Standard layer" },
  HEAVY: { factor: 1.5, name: "Heavy Coating", description: "Thick layer" },
  DOUBLE: { factor: 2.0, name: "Double Coating", description: "Two layers" },
  TRIPLE: { factor: 3.0, name: "Triple Coating", description: "Three layers" }
};

/**
 * Calculate paint with coating type
 * @param {number} areaMm2 - Area in square millimeters
 * @param {string} coatingType - Coating type key
 * @returns {object} Paint calculation with coating info
 */
export function calculatePaintWithCoating(areaMm2, coatingType = 'NORMAL') {
  const coating = CoatingTypes[coatingType] || CoatingTypes.NORMAL;
  const result = calculatePaint(areaMm2, coating.factor);
  
  return {
    ...result,
    coating: {
      type: coatingType,
      name: coating.name,
      description: coating.description,
      factor: coating.factor
    }
  };
}

/**
 * Estimate drying time based on paint amount and conditions
 * @param {number} paintGrams - Paint amount in grams
 * @param {object} conditions - Environmental conditions
 * @returns {object} Drying time estimates
 */
export function estimateDryingTime(paintGrams, conditions = {}) {
  const {
    temperature = 20, // °C
    humidity = 50, // %
    airflow = 'normal' // low, normal, high
  } = conditions;

  // Base drying time (minutes per gram)
  let baseTimePerGram = 2; // 2 minutes per gram baseline

  // Temperature adjustment
  if (temperature < 15) baseTimePerGram *= 1.5;
  else if (temperature > 25) baseTimePerGram *= 0.8;

  // Humidity adjustment
  if (humidity > 70) baseTimePerGram *= 1.3;
  else if (humidity < 30) baseTimePerGram *= 0.9;

  // Airflow adjustment
  const airflowMultiplier = {
    low: 1.2,
    normal: 1.0,
    high: 0.8
  };
  baseTimePerGram *= airflowMultiplier[airflow] || 1.0;

  const totalMinutes = paintGrams * baseTimePerGram;

  return {
    minutes: Math.round(totalMinutes),
    hours: Math.round((totalMinutes / 60) * 10) / 10,
    conditions: conditions,
    baseTimePerGram: Math.round(baseTimePerGram * 10) / 10
  };
}

/**
 * Calculate cost estimation
 * @param {number} paintGrams - Paint amount in grams
 * @param {number} costPerGram - Cost per gram
 * @returns {object} Cost calculation
 */
export function calculateCost(paintGrams, costPerGram = 0.1) {
  const totalCost = paintGrams * costPerGram;
  
  return {
    paintGrams: paintGrams,
    costPerGram: costPerGram,
    totalCost: Math.round(totalCost * 100) / 100,
    currency: 'TL' // Can be configurable
  };
}

/**
 * Complete paint analysis with all calculations
 * @param {number} areaMm2 - Total area in mm²
 * @param {Array} colors - Color analysis results
 * @param {object} options - Calculation options
 * @returns {object} Complete analysis
 */
export function completePaintAnalysis(areaMm2, colors, options = {}) {
  const {
    coatingFactor = 1.0,
    costPerGram = 0.1,
    conditions = {}
  } = options;

  // Calculate paint for each color
  const colorsWithPaint = colors.map(color => {
    const colorArea = (color.percentage / 100) * areaMm2;
    const paint = calculatePaint(colorArea, coatingFactor);
    
    return {
      ...color,
      areaMm2: colorArea,
      paint: paint,
      cost: calculateCost(paint.grams, costPerGram),
      drying: estimateDryingTime(paint.grams, conditions)
    };
  });

  // Calculate totals
  const totalPaint = calculateTotalPaint(colorsWithPaint);
  const totalCost = calculateCost(totalPaint.grams, costPerGram);
  const totalDrying = estimateDryingTime(totalPaint.grams, conditions);

  return {
    colors: colorsWithPaint,
    totals: {
      area: {
        mm2: areaMm2,
        cm2: AreaConverter.mm2ToCm2(areaMm2),
        m2: AreaConverter.mm2ToM2(areaMm2)
      },
      paint: totalPaint,
      cost: totalCost,
      drying: totalDrying
    },
    options: {
      coatingFactor,
      costPerGram,
      conditions
    }
  };
}