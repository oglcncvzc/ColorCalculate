/**
 * K-Means clustering for color analysis
 * JavaScript implementation with LAB color space support
 */

import { rgbToLab, labToRgb } from './colorMath.js';

/**
 * Calculate Euclidean distance between two points in LAB space
 */
function labDistance(lab1, lab2) {
  const dL = lab1.L - lab2.L;
  const da = lab1.a - lab2.a;
  const db = lab1.b - lab2.b;
  return Math.sqrt(dL * dL + da * da + db * db);
}

/**
 * Initialize centroids using K-means++ algorithm
 */
function initializeCentroidsKMeansPlusPlus(dataPoints, k) {
  const centroids = [];
  
  // Choose first centroid randomly
  const firstIdx = Math.floor(Math.random() * dataPoints.length);
  centroids.push({ ...dataPoints[firstIdx] });

  // Choose remaining centroids using K-means++
  for (let c = 1; c < k; c++) {
    const distances = [];
    let totalDistance = 0;

    // Calculate distance to nearest centroid for each point
    for (let i = 0; i < dataPoints.length; i++) {
      let minDist = Infinity;
      for (let j = 0; j < centroids.length; j++) {
        const dist = labDistance(dataPoints[i], centroids[j]);
        minDist = Math.min(minDist, dist);
      }
      distances[i] = minDist * minDist; // Squared distance
      totalDistance += distances[i];
    }

    // Choose next centroid with probability proportional to squared distance
    let randValue = Math.random() * totalDistance;
    let chosenIdx = 0;
    
    for (let i = 0; i < distances.length; i++) {
      randValue -= distances[i];
      if (randValue <= 0) {
        chosenIdx = i;
        break;
      }
    }

    centroids.push({ ...dataPoints[chosenIdx] });
  }

  return centroids;
}

/**
 * Perform K-means clustering in LAB color space
 */
export function kMeansCluster(rgbColors, k, maxIterations = 100) {
  if (rgbColors.length === 0) return { centroids: [], labels: [], inertia: 0 };
  if (k <= 0) return { centroids: [], labels: [], inertia: 0 };
  if (k >= rgbColors.length) {
    // If k >= number of unique colors, return all colors as centroids
    const centroids = rgbColors.map(rgb => {
      const lab = rgbToLab(rgb.r, rgb.g, rgb.b);
      return { ...lab, rgb };
    });
    const labels = centroids.map((_, idx) => idx);
    return { centroids, labels, inertia: 0 };
  }

  // Convert RGB to LAB
  const labPoints = rgbColors.map(rgb => ({
    ...rgbToLab(rgb.r, rgb.g, rgb.b),
    originalRgb: rgb
  }));

  // Initialize centroids using K-means++
  let centroids = initializeCentroidsKMeansPlusPlus(labPoints, k);
  let labels = new Array(labPoints.length);
  let hasConverged = false;

  for (let iter = 0; iter < maxIterations && !hasConverged; iter++) {
    // Assign points to nearest centroid
    const newLabels = new Array(labPoints.length);
    
    for (let i = 0; i < labPoints.length; i++) {
      let minDist = Infinity;
      let closestCentroid = 0;

      for (let j = 0; j < centroids.length; j++) {
        const dist = labDistance(labPoints[i], centroids[j]);
        if (dist < minDist) {
          minDist = dist;
          closestCentroid = j;
        }
      }

      newLabels[i] = closestCentroid;
    }

    // Check for convergence
    hasConverged = newLabels.every((label, idx) => label === labels[idx]);
    labels = newLabels;

    if (hasConverged) break;

    // Update centroids
    const newCentroids = [];
    
    for (let j = 0; j < k; j++) {
      const clusterPoints = labPoints.filter((_, idx) => labels[idx] === j);
      
      if (clusterPoints.length === 0) {
        // If no points assigned to this centroid, keep the old one
        newCentroids[j] = centroids[j];
        continue;
      }

      // Calculate mean of cluster points
      const sumL = clusterPoints.reduce((sum, point) => sum + point.L, 0);
      const sumA = clusterPoints.reduce((sum, point) => sum + point.a, 0);
      const sumB = clusterPoints.reduce((sum, point) => sum + point.b, 0);

      newCentroids[j] = {
        L: sumL / clusterPoints.length,
        a: sumA / clusterPoints.length,
        b: sumB / clusterPoints.length
      };
    }

    centroids = newCentroids;
  }

  // Calculate inertia (sum of squared distances to centroids)
  let inertia = 0;
  for (let i = 0; i < labPoints.length; i++) {
    const centroidIdx = labels[i];
    const dist = labDistance(labPoints[i], centroids[centroidIdx]);
    inertia += dist * dist;
  }

  // Convert centroids back to RGB and add original data
  const finalCentroids = centroids.map(centroid => {
    const rgb = labToRgb(centroid.L, centroid.a, centroid.b);
    return {
      L: centroid.L,
      a: centroid.a,
      b: centroid.b,
      rgb: rgb
    };
  });

  return {
    centroids: finalCentroids,
    labels: labels,
    inertia: inertia
  };
}

/**
 * Find optimal number of clusters using Elbow Method
 */
export function findOptimalClusters(rgbColors, minK = 2, maxK = 10) {
  if (rgbColors.length === 0) return { optimalK: 2, inertias: [] };
  
  const actualMaxK = Math.min(maxK, rgbColors.length);
  const actualMinK = Math.min(minK, actualMaxK);
  
  if (actualMinK >= actualMaxK) {
    return { optimalK: actualMinK, inertias: [] };
  }

  const inertias = [];
  const kValues = [];

  // Calculate inertias for different k values
  for (let k = actualMinK; k <= actualMaxK; k++) {
    const result = kMeansCluster(rgbColors, k);
    inertias.push(result.inertia);
    kValues.push(k);
  }

  // Find elbow point using the rate of decrease in inertia
  let optimalK = actualMinK;
  
  if (inertias.length >= 3) {
    // Calculate second derivatives (acceleration of inertia decrease)
    const firstDerivatives = [];
    for (let i = 1; i < inertias.length; i++) {
      firstDerivatives.push(inertias[i] - inertias[i - 1]);
    }

    const secondDerivatives = [];
    for (let i = 1; i < firstDerivatives.length; i++) {
      secondDerivatives.push(firstDerivatives[i] - firstDerivatives[i - 1]);
    }

    // Find the point where the second derivative is maximum (sharpest elbow)
    if (secondDerivatives.length > 0) {
      let maxSecondDerivative = -Infinity;
      let elbowIndex = 0;

      for (let i = 0; i < secondDerivatives.length; i++) {
        if (secondDerivatives[i] > maxSecondDerivative) {
          maxSecondDerivative = secondDerivatives[i];
          elbowIndex = i + 1; // Adjust for offset
        }
      }

      optimalK = kValues[elbowIndex];
    }
  } else if (inertias.length >= 2) {
    // Simple fallback: choose k where inertia reduction slows down most
    let maxReduction = 0;
    let bestK = actualMinK;

    for (let i = 1; i < inertias.length; i++) {
      const reduction = inertias[i - 1] - inertias[i];
      if (reduction > maxReduction) {
        maxReduction = reduction;
        bestK = kValues[i - 1];
      }
    }

    optimalK = bestK;
  }

  return {
    optimalK,
    inertias,
    kValues
  };
}

/**
 * Cluster colors and calculate their shares/percentages
 */
export function clusterColorsWithShares(colorCounts, k) {
  // Prepare RGB colors with their counts
  const rgbColors = [];
  const counts = [];
  let totalPixels = 0;

  Object.entries(colorCounts).forEach(([hex, count]) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    
    rgbColors.push({ r, g, b });
    counts.push(count);
    totalPixels += count;
  });

  if (rgbColors.length === 0) return [];

  // Perform clustering
  const clusterResult = kMeansCluster(rgbColors, k);
  
  // Calculate shares for each cluster
  const clusterShares = new Array(k).fill(0);
  
  clusterResult.labels.forEach((label, idx) => {
    clusterShares[label] += counts[idx];
  });

  // Create result with centroids and their shares
  const clusteredColors = clusterResult.centroids.map((centroid, idx) => {
    const share = clusterShares[idx] / totalPixels;
    return {
      rgb: centroid.rgb,
      lab: { L: centroid.L, a: centroid.a, b: centroid.b },
      share: share,
      percentage: share * 100,
      pixelCount: clusterShares[idx]
    };
  });

  // Sort by share (descending)
  clusteredColors.sort((a, b) => b.share - a.share);

  return clusteredColors.filter(color => color.pixelCount > 0); // Remove empty clusters
}