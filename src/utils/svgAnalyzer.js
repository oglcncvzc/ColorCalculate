/**
 * SVG Color Analysis Engine
 * Complete SVG analysis with color detection, clustering, and paint calculation
 */

import { rgbToHex, hexToRgb } from './colorMath.js';
import { findClosestPantone, PANTONE_DATABASE } from './pantoneDatabase.js';
import { findOptimalClusters, clusterColorsWithShares } from './kmeans.js';
import { completePaintAnalysis } from './paintCalculator.js';

/**
 * Analyze colors from canvas image data
 * @param {ImageData} imageData - Canvas image data
 * @param {number} tolerance - Color similarity tolerance (0-255)
 * @returns {object} Color counts and statistics
 */
export function analyzeImageColors(imageData, tolerance = 5) {
  const { data, width, height } = imageData;
  const colorCounts = new Map();
  const totalPixels = width * height;
  let opaquePixels = 0;

  // Sample pixels (for performance on large images)
  const sampleRate = Math.max(1, Math.floor(totalPixels / 50000)); // Max 50k samples

  for (let i = 0; i < data.length; i += 4 * sampleRate) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    // Skip transparent pixels
    if (a < 128) continue;

    opaquePixels++;

    // Group similar colors by tolerance
    const colorKey = findSimilarColor(colorCounts, r, g, b, tolerance) || rgbToHex(r, g, b);
    
    if (colorCounts.has(colorKey)) {
      colorCounts.set(colorKey, colorCounts.get(colorKey) + 1);
    } else {
      colorCounts.set(colorKey, 1);
    }
  }

  // Convert to object and calculate percentages
  const colorCountsObj = {};
  for (const [hex, count] of colorCounts.entries()) {
    colorCountsObj[hex] = count;
  }

  return {
    colorCounts: colorCountsObj,
    totalPixels: opaquePixels,
    uniqueColors: colorCounts.size,
    dimensions: { width, height },
    sampleRate
  };
}

/**
 * Find similar color within tolerance
 */
function findSimilarColor(colorCounts, r, g, b, tolerance) {
  for (const hex of colorCounts.keys()) {
    const rgb = hexToRgb(hex);
    if (!rgb) continue;

    const dr = Math.abs(rgb.r - r);
    const dg = Math.abs(rgb.g - g);
    const db = Math.abs(rgb.b - b);

    if (dr <= tolerance && dg <= tolerance && db <= tolerance) {
      return hex;
    }
  }
  return null;
}

/**
 * Convert SVG to canvas for analysis
 * @param {File|string} svgSource - SVG file or SVG string
 * @param {number} maxSize - Maximum dimension for rasterization
 * @returns {Promise<HTMLCanvasElement>} Canvas with rasterized SVG
 */
export async function svgToCanvas(svgSource, maxSize = 1000) {
  return new Promise((resolve, reject) => {
    let svgString;

    if (typeof svgSource === 'string') {
      svgString = svgSource;
      processSVG();
    } else if (svgSource instanceof File) {
      const reader = new FileReader();
      reader.onload = (e) => {
        svgString = e.target.result;
        processingSVG();
      };
      reader.onerror = () => reject(new Error('Failed to read SVG file'));
      reader.readAsText(svgSource);
    } else {
      reject(new Error('Invalid SVG source'));
      return;
    }

    function processingSVG() {
      try {
        // Create SVG element
        const parser = new DOMParser();
        const svgDoc = parser.parseFromString(svgString, 'image/svg+xml');
        const svgElement = svgDoc.querySelector('svg');
        
        if (!svgElement) {
          reject(new Error('Invalid SVG content'));
          return;
        }

        // Get SVG dimensions
        const viewBox = svgElement.getAttribute('viewBox');
        let width, height;

        if (viewBox) {
          const [, , vw, vh] = viewBox.split(/\s+/).map(Number);
          width = vw;
          height = vh;
        } else {
          width = parseFloat(svgElement.getAttribute('width')) || 100;
          height = parseFloat(svgElement.getAttribute('height')) || 100;
        }

        // Scale to max size while preserving aspect ratio
        const scale = Math.min(maxSize / width, maxSize / height);
        const scaledWidth = width * scale;
        const scaledHeight = height * scale;

        // Create canvas
        const canvas = document.createElement('canvas');
        canvas.width = scaledWidth;
        canvas.height = scaledHeight;
        const ctx = canvas.getContext('2d');

        // Create image from SVG
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, scaledWidth, scaledHeight);
          resolve(canvas);
        };
        img.onerror = () => reject(new Error('Failed to load SVG as image'));

        // Convert SVG to data URL
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        img.src = url;
        
        // Cleanup URL after use
        img.onload = () => {
          ctx.drawImage(img, 0, 0, scaledWidth, scaledHeight);
          URL.revokeObjectURL(url);
          resolve(canvas);
        };
      } catch (error) {
        reject(error);
      }
    }

    function processingSVG() {
      processingSVG();
    }
  });
}

/**
 * Complete SVG analysis
 * @param {File|string} svgSource - SVG file or string
 * @param {object} options - Analysis options
 * @returns {Promise<object>} Complete analysis results
 */
export async function analyzeSVG(svgSource, options = {}) {
  const {
    width = 100,           // Physical width in mm
    height = 100,          // Physical height in mm
    coatingFactor = 1.0,   // Paint coating factor
    colorTolerance = 5,    // Color grouping tolerance
    maxColors = 10,        // Maximum colors for k-means (0 = auto)
    minColors = 2,         // Minimum colors for k-means
    rasterSize = 1000,     // Rasterization size
    costPerGram = 0.1,     // Cost per gram of paint
    pantoneDatabase = PANTONE_DATABASE
  } = options;

  try {
    // Step 1: Convert SVG to canvas
    const canvas = await svgToCanvas(svgSource, rasterSize);
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Step 2: Analyze colors
    const colorAnalysis = analyzeImageColors(imageData, colorTolerance);
    const { colorCounts, totalPixels } = colorAnalysis;

    // Step 3: Calculate physical area
    const totalAreaMm2 = width * height;
    const mm2PerPixel = totalAreaMm2 / totalPixels;

    // Step 4: Process all detected colors
    const allColors = Object.entries(colorCounts)
      .map(([hex, pixelCount]) => {
        const rgb = hexToRgb(hex);
        if (!rgb) return null;

        const pantone = findClosestPantone(rgb.r, rgb.g, rgb.b, pantoneDatabase);
        const areaMm2 = pixelCount * mm2PerPixel;
        const percentage = (pixelCount / totalPixels) * 100;

        return {
          hex,
          rgb: [rgb.r, rgb.g, rgb.b],
          pantone,
          areaMm2,
          percentage,
          pixelCount
        };
      })
      .filter(color => color !== null)
      .sort((a, b) => b.percentage - a.percentage);

    // Step 5: K-means clustering for dominant colors
    let optimalK = maxColors;
    if (maxColors === 0 || maxColors > Object.keys(colorCounts).length) {
      const rgbArray = Object.keys(colorCounts).map(hex => {
        const rgb = hexToRgb(hex);
        return { r: rgb.r, g: rgb.g, b: rgb.b };
      });
      
      const kResult = findOptimalClusters(rgbArray, minColors, Math.min(10, rgbArray.length));
      optimalK = kResult.optimalK;
    }

    const clusteredColors = clusterColorsWithShares(colorCounts, optimalK);
    
    // Step 6: Add Pantone matches to clustered colors
    const dominantColors = clusteredColors.map(color => {
      const pantone = findClosestPantone(color.rgb.r, color.rgb.g, color.rgb.b, pantoneDatabase);
      const areaMm2 = color.share * totalAreaMm2;
      
      return {
        hex: rgbToHex(color.rgb.r, color.rgb.g, color.rgb.b),
        rgb: [color.rgb.r, color.rgb.g, color.rgb.b],
        pantone,
        areaMm2,
        percentage: color.percentage,
        pixelCount: color.pixelCount
      };
    });

    // Step 7: Calculate paint amounts
    const paintAnalysis = completePaintAnalysis(totalAreaMm2, dominantColors, {
      coatingFactor,
      costPerGram
    });

    // Step 8: Compile final results
    const result = {
      // Basic info
      totalAreaMm2,
      dimensions: {
        width,
        height,
        widthPx: canvas.width,
        heightPx: canvas.height
      },
      
      // Color analysis
      colorAnalysis: {
        uniqueColorsCount: allColors.length,
        totalPixels,
        mm2PerPixel
      },
      
      // All detected colors (limited to top 20 for performance)
      allColors: allColors.slice(0, 20),
      
      // K-means clustering results
      kmeans: {
        optimalK,
        colors: dominantColors
      },
      
      // Paint calculations
      paintAnalysis,
      
      // Settings used
      settings: {
        coatingFactor,
        colorTolerance,
        maxColors,
        minColors,
        rasterSize,
        costPerGram
      }
    };

    return result;

  } catch (error) {
    throw new Error(`SVG analysis failed: ${error.message}`);
  }
}

/**
 * Quick color analysis for simple use cases
 * @param {HTMLCanvasElement} canvas - Canvas with image
 * @param {number} maxColors - Maximum number of colors to return
 * @returns {Array} Simplified color list
 */
export function quickColorAnalysis(canvas, maxColors = 5) {
  const ctx = canvas.getContext('2d');
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  
  const colorAnalysis = analyzeImageColors(imageData, 10); // Higher tolerance for simplicity
  const { colorCounts, totalPixels } = colorAnalysis;
  
  const colors = Object.entries(colorCounts)
    .map(([hex, count]) => {
      const rgb = hexToRgb(hex);
      return {
        hex,
        rgb: [rgb.r, rgb.g, rgb.b],
        percentage: (count / totalPixels) * 100,
        count
      };
    })
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, maxColors);
    
  return colors;
}