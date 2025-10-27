/**
 * Pantone Color Database
 * JavaScript port of Python PANTONE_DATABASE with LAB values
 */

import { rgbToLab, hexToRgb, deltaE2000 } from './colorMath.js';

// Expanded Pantone database with LAB values calculated from RGB
const PANTONE_COLORS_RGB = [
  // Temel renkler
  { name: "PANTONE Black C", code: "Black C", hex: "#000000" },
  { name: "PANTONE White", code: "White", hex: "#FFFFFF" },

  // Kırmızılar
  { name: "PANTONE 186 C", code: "186 C", hex: "#CE2029" },
  { name: "PANTONE 185 C", code: "185 C", hex: "#E4002B" },
  { name: "PANTONE Bright Red C", code: "Bright Red C", hex: "#F5282D" },
  { name: "PANTONE 1788 C", code: "1788 C", hex: "#C8102E" },
  { name: "PANTONE 187 C", code: "187 C", hex: "#A6192E" },
  { name: "PANTONE 485 C", code: "485 C", hex: "#DA291C" },
  { name: "PANTONE 200 C", code: "200 C", hex: "#BA0C2F" },

  // Turuncular
  { name: "PANTONE 021 C", code: "021 C", hex: "#FF5800" },
  { name: "PANTONE 1375 C", code: "1375 C", hex: "#FFA300" },
  { name: "PANTONE 165 C", code: "165 C", hex: "#FF6900" },
  { name: "PANTONE 158 C", code: "158 C", hex: "#FF7900" },
  { name: "PANTONE 1665 C", code: "1665 C", hex: "#FF4D00" },

  // Sarılar
  { name: "PANTONE Yellow C", code: "Yellow C", hex: "#FFED00" },
  { name: "PANTONE 012 C", code: "012 C", hex: "#FFD100" },
  { name: "PANTONE 109 C", code: "109 C", hex: "#FFDE00" },
  { name: "PANTONE 116 C", code: "116 C", hex: "#FFCD00" },
  { name: "PANTONE 7548 C", code: "7548 C", hex: "#FFC72C" },

  // Yeşiller
  { name: "PANTONE 348 C", code: "348 C", hex: "#00B04F" },
  { name: "PANTONE 355 C", code: "355 C", hex: "#2E8B57" },
  { name: "PANTONE 3405 C", code: "3405 C", hex: "#00A651" },
  { name: "PANTONE 567 C", code: "567 C", hex: "#8DBE3C" },
  { name: "PANTONE 368 C", code: "368 C", hex: "#00A95C" },
  { name: "PANTONE 577 C", code: "577 C", hex: "#B5BD00" },
  { name: "PANTONE 349 C", code: "349 C", hex: "#046A38" },
  { name: "PANTONE 354 C", code: "354 C", hex: "#00A94F" },

  // Maviler
  { name: "PANTONE 300 C", code: "300 C", hex: "#005EB8" },
  { name: "PANTONE Reflex Blue C", code: "Reflex Blue C", hex: "#001489" },
  { name: "PANTONE Process Cyan C", code: "Process Cyan C", hex: "#00B7EB" },
  { name: "PANTONE 298 C", code: "298 C", hex: "#00A3E0" },
  { name: "PANTONE 286 C", code: "286 C", hex: "#0033A0" },
  { name: "PANTONE 287 C", code: "287 C", hex: "#003087" },
  { name: "PANTONE 288 C", code: "288 C", hex: "#002E5D" },
  { name: "PANTONE 293 C", code: "293 C", hex: "#003DA5" },
  { name: "PANTONE 294 C", code: "294 C", hex: "#002F6C" },
  { name: "PANTONE 2728 C", code: "2728 C", hex: "#0047BB" },
  { name: "PANTONE 072 C", code: "072 C", hex: "#0085CA" },

  // Morlar
  { name: "PANTONE 2617 C", code: "2617 C", hex: "#6B2C91" },
  { name: "PANTONE 253 C", code: "253 C", hex: "#B565A7" },
  { name: "PANTONE 2685 C", code: "2685 C", hex: "#9B1C8C" },
  { name: "PANTONE 265 C", code: "265 C", hex: "#8B2395" },
  { name: "PANTONE Violet C", code: "Violet C", hex: "#8B00FF" },

  // Pembe
  { name: "PANTONE Rubine Red C", code: "Rubine Red C", hex: "#CE0058" },
  { name: "PANTONE 182 C", code: "182 C", hex: "#FF69B4" },
  { name: "PANTONE 213 C", code: "213 C", hex: "#FF1493" },
  { name: "PANTONE 226 C", code: "226 C", hex: "#E91E63" },

  // Kahverengi/Bej
  { name: "PANTONE 7518 C", code: "7518 C", hex: "#8B4513" },
  { name: "PANTONE 4715 C", code: "4715 C", hex: "#D2B48C" },
  { name: "PANTONE 466 C", code: "466 C", hex: "#DEB887" },
  { name: "PANTONE Warm Gray 3 C", code: "Warm Gray 3 C", hex: "#C7C6C1" },
  { name: "PANTONE 4695 C", code: "4695 C", hex: "#A0522D" },
  { name: "PANTONE 7526 C", code: "7526 C", hex: "#CD853F" },

  // Gri
  { name: "PANTONE Cool Gray 7 C", code: "Cool Gray 7 C", hex: "#97999B" },
  { name: "PANTONE Cool Gray 5 C", code: "Cool Gray 5 C", hex: "#B1B3B3" },
  { name: "PANTONE Cool Gray 9 C", code: "Cool Gray 9 C", hex: "#75787B" },
  { name: "PANTONE Cool Gray 11 C", code: "Cool Gray 11 C", hex: "#53565A" },
  { name: "PANTONE Warm Gray 5 C", code: "Warm Gray 5 C", hex: "#B7B09C" },
  { name: "PANTONE Warm Gray 7 C", code: "Warm Gray 7 C", hex: "#A7998C" },

  // Ek renkler
  { name: "PANTONE 102 C", code: "102 C", hex: "#F7E600" },
  { name: "PANTONE 130 C", code: "130 C", hex: "#FF8200" },
  { name: "PANTONE 151 C", code: "151 C", hex: "#FF6A13" },
  { name: "PANTONE 172 C", code: "172 C", hex: "#FA4616" },
  { name: "PANTONE 199 C", code: "199 C", hex: "#B72A33" },
  { name: "PANTONE 307 C", code: "307 C", hex: "#006BA6" },
  { name: "PANTONE 313 C", code: "313 C", hex: "#4CB5AE" },
  { name: "PANTONE 320 C", code: "320 C", hex: "#0099A8" },
  { name: "PANTONE 333 C", code: "333 C", hex: "#25D366" },
  { name: "PANTONE 375 C", code: "375 C", hex: "#8BC34A" },
];

// Calculate LAB values for all colors
const PANTONE_DATABASE = PANTONE_COLORS_RGB.map(color => {
  const rgb = hexToRgb(color.hex);
  if (!rgb) {
    console.warn(`Invalid hex color for ${color.name}: ${color.hex}`);
    return { ...color, L: 50, a: 0, b: 0 }; // Fallback values
  }
  
  const lab = rgbToLab(rgb.r, rgb.g, rgb.b);
  return {
    ...color,
    L: lab.L,
    a: lab.a,
    b: lab.b,
    rgb: rgb
  };
});

export { PANTONE_DATABASE };

/**
 * Find the closest Pantone color using Delta E 2000
 */
export function findClosestPantone(r, g, b, pantoneDatabase = PANTONE_DATABASE) {
  const targetLab = rgbToLab(r, g, b);
  
  let minDeltaE = Infinity;
  let bestMatch = null;

  for (const pantone of pantoneDatabase) {
    const pantoneLab = { L: pantone.L, a: pantone.a, b: pantone.b };
    const deltaE = deltaE2000(targetLab, pantoneLab);

    if (deltaE < minDeltaE) {
      minDeltaE = deltaE;
      bestMatch = {
        name: pantone.name,
        code: pantone.code,
        hex: pantone.hex,
        deltaE: Math.round(deltaE * 100) / 100 // 2 decimal places
      };
    }
  }

  return bestMatch;
}

/**
 * Get Pantone color by code
 */
export function getPantoneByCode(code, pantoneDatabase = PANTONE_DATABASE) {
  return pantoneDatabase.find(color => 
    color.code.toLowerCase() === code.toLowerCase() ||
    color.name.toLowerCase().includes(code.toLowerCase())
  );
}

/**
 * Search Pantone colors by name
 */
export function searchPantoneColors(query, pantoneDatabase = PANTONE_DATABASE) {
  const lowerQuery = query.toLowerCase();
  return pantoneDatabase.filter(color =>
    color.name.toLowerCase().includes(lowerQuery) ||
    color.code.toLowerCase().includes(lowerQuery)
  );
}