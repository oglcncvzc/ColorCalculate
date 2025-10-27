/**
 * Color conversion utilities (RGB ↔ LAB, color difference calculations)
 * JavaScript port of Python colormath functionality
 */

// D50 illuminant constants
const D50_X = 96.422;
const D50_Y = 100.000;
const D50_Z = 82.521;

/**
 * RGB to XYZ color space conversion
 */
function rgbToXyz(r, g, b) {
  // Normalize RGB values to 0-1
  let rNorm = r / 255.0;
  let gNorm = g / 255.0;
  let bNorm = b / 255.0;

  // Apply gamma correction
  rNorm = rNorm > 0.04045 ? Math.pow((rNorm + 0.055) / 1.055, 2.4) : rNorm / 12.92;
  gNorm = gNorm > 0.04045 ? Math.pow((gNorm + 0.055) / 1.055, 2.4) : gNorm / 12.92;
  bNorm = bNorm > 0.04045 ? Math.pow((bNorm + 0.055) / 1.055, 2.4) : bNorm / 12.92;

  // Convert to XYZ using sRGB matrix
  const x = rNorm * 0.4124564 + gNorm * 0.3575761 + bNorm * 0.1804375;
  const y = rNorm * 0.2126729 + gNorm * 0.7151522 + bNorm * 0.0721750;
  const z = rNorm * 0.0193339 + gNorm * 0.1191920 + bNorm * 0.9503041;

  return { x: x * 100, y: y * 100, z: z * 100 };
}

/**
 * XYZ to LAB color space conversion
 */
function xyzToLab(x, y, z) {
  // Normalize by D50 illuminant
  const xNorm = x / D50_X;
  const yNorm = y / D50_Y;
  const zNorm = z / D50_Z;

  // Apply LAB transformation
  const fx = xNorm > 0.008856 ? Math.pow(xNorm, 1/3) : (7.787 * xNorm + 16/116);
  const fy = yNorm > 0.008856 ? Math.pow(yNorm, 1/3) : (7.787 * yNorm + 16/116);
  const fz = zNorm > 0.008856 ? Math.pow(zNorm, 1/3) : (7.787 * zNorm + 16/116);

  const L = 116 * fy - 16;
  const a = 500 * (fx - fy);
  const b = 200 * (fy - fz);

  return { L, a, b };
}

/**
 * RGB to LAB conversion (main function)
 */
export function rgbToLab(r, g, b) {
  const xyz = rgbToXyz(r, g, b);
  return xyzToLab(xyz.x, xyz.y, xyz.z);
}

/**
 * LAB to XYZ conversion
 */
function labToXyz(L, a, b) {
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const fx3 = Math.pow(fx, 3);
  const fy3 = Math.pow(fy, 3);
  const fz3 = Math.pow(fz, 3);

  const xNorm = fx3 > 0.008856 ? fx3 : (fx - 16/116) / 7.787;
  const yNorm = fy3 > 0.008856 ? fy3 : (fy - 16/116) / 7.787;
  const zNorm = fz3 > 0.008856 ? fz3 : (fz - 16/116) / 7.787;

  return {
    x: xNorm * D50_X,
    y: yNorm * D50_Y,
    z: zNorm * D50_Z
  };
}

/**
 * XYZ to RGB conversion
 */
function xyzToRgb(x, y, z) {
  // Normalize
  const xNorm = x / 100;
  const yNorm = y / 100;
  const zNorm = z / 100;

  // Apply sRGB inverse matrix
  let r = xNorm * 3.2404542 + yNorm * -1.5371385 + zNorm * -0.4985314;
  let g = xNorm * -0.9692660 + yNorm * 1.8760108 + zNorm * 0.0415560;
  let b = xNorm * 0.0556434 + yNorm * -0.2040259 + zNorm * 1.0572252;

  // Apply inverse gamma correction
  r = r > 0.0031308 ? 1.055 * Math.pow(r, 1/2.4) - 0.055 : 12.92 * r;
  g = g > 0.0031308 ? 1.055 * Math.pow(g, 1/2.4) - 0.055 : 12.92 * g;
  b = b > 0.0031308 ? 1.055 * Math.pow(b, 1/2.4) - 0.055 : 12.92 * b;

  // Clamp and convert to 0-255
  return {
    r: Math.max(0, Math.min(255, Math.round(r * 255))),
    g: Math.max(0, Math.min(255, Math.round(g * 255))),
    b: Math.max(0, Math.min(255, Math.round(b * 255)))
  };
}

/**
 * LAB to RGB conversion (main function)
 */
export function labToRgb(L, a, b) {
  const xyz = labToXyz(L, a, b);
  return xyzToRgb(xyz.x, xyz.y, xyz.z);
}

/**
 * Delta E 2000 color difference calculation
 * Implementation of CIEDE2000 color difference formula
 */
export function deltaE2000(lab1, lab2) {
  const { L: L1, a: a1, b: b1 } = lab1;
  const { L: L2, a: a2, b: b2 } = lab2;

  // Calculate average values
  const avgL = (L1 + L2) / 2;
  const deltaL = L2 - L1;

  const c1 = Math.sqrt(a1 * a1 + b1 * b1);
  const c2 = Math.sqrt(a2 * a2 + b2 * b2);
  const avgC = (c1 + c2) / 2;
  const deltaC = c2 - c1;

  // Calculate G
  const g = 0.5 * (1 - Math.sqrt(Math.pow(avgC, 7) / (Math.pow(avgC, 7) + Math.pow(25, 7))));

  // Adjust a values
  const a1Prime = a1 * (1 + g);
  const a2Prime = a2 * (1 + g);

  // Calculate C' and h'
  const c1Prime = Math.sqrt(a1Prime * a1Prime + b1 * b1);
  const c2Prime = Math.sqrt(a2Prime * a2Prime + b2 * b2);
  const avgCPrime = (c1Prime + c2Prime) / 2;
  const deltaCPrime = c2Prime - c1Prime;

  const h1Prime = Math.atan2(b1, a1Prime) * 180 / Math.PI;
  const h2Prime = Math.atan2(b2, a2Prime) * 180 / Math.PI;

  let deltaHPrime;
  if (Math.abs(h1Prime - h2Prime) <= 180) {
    deltaHPrime = h2Prime - h1Prime;
  } else if (h2Prime - h1Prime > 180) {
    deltaHPrime = h2Prime - h1Prime - 360;
  } else {
    deltaHPrime = h2Prime - h1Prime + 360;
  }

  const deltaHPrimeValue = 2 * Math.sqrt(c1Prime * c2Prime) * Math.sin(deltaHPrime * Math.PI / 360);

  let avgHPrime;
  if (Math.abs(h1Prime - h2Prime) <= 180) {
    avgHPrime = (h1Prime + h2Prime) / 2;
  } else if (h1Prime + h2Prime < 360) {
    avgHPrime = (h1Prime + h2Prime + 360) / 2;
  } else {
    avgHPrime = (h1Prime + h2Prime - 360) / 2;
  }

  // Calculate T
  const t = 1 - 0.17 * Math.cos((avgHPrime - 30) * Math.PI / 180) +
            0.24 * Math.cos(2 * avgHPrime * Math.PI / 180) +
            0.32 * Math.cos((3 * avgHPrime + 6) * Math.PI / 180) -
            0.20 * Math.cos((4 * avgHPrime - 63) * Math.PI / 180);

  // Calculate SL, SC, SH
  const sl = 1 + (0.015 * Math.pow(avgL - 50, 2)) / Math.sqrt(20 + Math.pow(avgL - 50, 2));
  const sc = 1 + 0.045 * avgCPrime;
  const sh = 1 + 0.015 * avgCPrime * t;

  // Calculate RT
  const deltaTheta = 30 * Math.exp(-Math.pow((avgHPrime - 275) / 25, 2));
  const rc = 2 * Math.sqrt(Math.pow(avgCPrime, 7) / (Math.pow(avgCPrime, 7) + Math.pow(25, 7)));
  const rt = -rc * Math.sin(2 * deltaTheta * Math.PI / 180);

  // Calculate final Delta E 2000
  const kL = 1;
  const kC = 1;
  const kH = 1;

  const deltaE = Math.sqrt(
    Math.pow(deltaL / (kL * sl), 2) +
    Math.pow(deltaCPrime / (kC * sc), 2) +
    Math.pow(deltaHPrimeValue / (kH * sh), 2) +
    rt * (deltaCPrime / (kC * sc)) * (deltaHPrimeValue / (kH * sh))
  );

  return deltaE;
}

/**
 * Convert hex color to RGB
 */
export function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

/**
 * Convert RGB to hex
 */
export function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  }).join("");
}