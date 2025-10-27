/**
 * Color Analysis Utils
 * Main export file for all color analysis utilities
 */

// Color math functions
export {
  rgbToLab,
  labToRgb,
  deltaE2000,
  hexToRgb,
  rgbToHex
} from './colorMath.js';

// Pantone database
export {
  PANTONE_DATABASE,
  findClosestPantone,
  getPantoneByCode,
  searchPantoneColors
} from './pantoneDatabase.js';

// K-means clustering
export {
  kMeansCluster,
  findOptimalClusters,
  clusterColorsWithShares
} from './kmeans.js';

// Paint calculations
export {
  calculatePaint,
  calculatePaintForColors,
  calculateTotalPaint,
  calculatePaintWithCoating,
  estimateDryingTime,
  calculateCost,
  completePaintAnalysis,
  AreaConverter,
  WeightConverter,
  CoatingTypes
} from './paintCalculator.js';

// SVG analysis
export {
  analyzeSVG,
  analyzeImageColors,
  svgToCanvas,
  quickColorAnalysis
} from './svgAnalyzer.js';

// Helper functions for UI integration
export const ColorAnalysisUtils = {
  /**
   * Format color for display
   */
  formatColor: (color) => ({
    hex: color.hex,
    rgb: color.rgb,
    pantone: color.pantone?.name || 'Unknown',
    pantoneCode: color.pantone?.code || '',
    deltaE: color.pantone?.deltaE || 0
  }),

  /**
   * Format paint amount for display
   */
  formatPaintAmount: (grams, unit = 'gr') => {
    if (grams < 1) {
      return `${(grams * 1000).toFixed(0)} mg`;
    } else if (grams >= 1000) {
      return `${(grams / 1000).toFixed(2)} kg`;
    } else {
      return `${grams.toFixed(2)} ${unit}`;
    }
  },

  /**
   * Format area for display
   */
  formatArea: (mm2, unit = 'mm²') => {
    if (mm2 >= 1000000) {
      return `${(mm2 / 1000000).toFixed(2)} m²`;
    } else if (mm2 >= 100) {
      return `${(mm2 / 100).toFixed(2)} cm²`;
    } else {
      return `${mm2.toFixed(2)} ${unit}`;
    }
  },

  /**
   * Get color quality rating based on Delta E
   */
  getColorMatchQuality: (deltaE) => {
    if (deltaE <= 1) return { quality: 'Excellent', color: '#4CAF50' };
    if (deltaE <= 2) return { quality: 'Very Good', color: '#8BC34A' };
    if (deltaE <= 4) return { quality: 'Good', color: '#FFC107' };
    if (deltaE <= 8) return { quality: 'Fair', color: '#FF9800' };
    return { quality: 'Poor', color: '#F44336' };
  },

  /**
   * Generate color palette from analysis
   */
  generatePalette: (colors, maxColors = 5) => {
    return colors
      .slice(0, maxColors)
      .map((color, index) => ({
        id: index,
        ...ColorAnalysisUtils.formatColor(color),
        percentage: color.percentage,
        area: color.areaMm2,
        paint: color.paint
      }));
  }
};

// Export everything as default for easy import
export default {
  // Math
  rgbToLab,
  labToRgb,
  deltaE2000,
  hexToRgb,
  rgbToHex,
  
  // Pantone
  PANTONE_DATABASE,
  findClosestPantone,
  getPantoneByCode,
  searchPantoneColors,
  
  // Clustering
  kMeansCluster,
  findOptimalClusters,
  clusterColorsWithShares,
  
  // Paint calculations
  calculatePaint,
  calculatePaintForColors,
  calculateTotalPaint,
  calculatePaintWithCoating,
  estimateDryingTime,
  calculateCost,
  completePaintAnalysis,
  AreaConverter,
  WeightConverter,
  CoatingTypes,
  
  // SVG analysis
  analyzeSVG,
  analyzeImageColors,
  svgToCanvas,
  quickColorAnalysis,
  
  // Utils
  ColorAnalysisUtils
};