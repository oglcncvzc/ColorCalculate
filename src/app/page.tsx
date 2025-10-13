'use client';

import { useState, useRef, useEffect } from 'react';

interface ColorRgb {
  r: number;
  g: number;
  b: number;
}

interface ColorCMYK {
  c: number;
  m: number;
  y: number;
  k: number;
}

interface ColorResult {
  rgb: string;
  hex: string;
  cmyk: string;
  patternArea: number;
  paintAmount: number;
  pantoneCode?: string;
  customCode?: string;
}

interface AssignedColor {
  originalColor: string;
  assignedCode: string;
  pantoneCode?: string;
}

type Step = 'upload' | 'colorAssignment' | 'calculation';

export default function PaintCalculator() {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [colors, setColors] = useState<{ rgb: string; count: number }[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [selectedColorForPattern, setSelectedColorForPattern] = useState<string | null>(null);
  const [imageWidth, setImageWidth] = useState<number>(100);
  const [imageHeight, setImageHeight] = useState<number>(100);
  const [paintWeight, setPaintWeight] = useState<number>(0.002);
  const [maxColors, setMaxColors] = useState<number>(8);
  const [colorResults, setColorResults] = useState<ColorResult[]>([]);
  const [pantoneCodes, setPantoneCodes] = useState<{[key: string]: string}>({});
  const [customCodes, setCustomCodes] = useState<{[key: string]: string}>({});
  const [showColorCatalog, setShowColorCatalog] = useState<boolean>(false);
  const [showAddColorForm, setShowAddColorForm] = useState<boolean>(false);
  const [newColorName, setNewColorName] = useState<string>('');
  const [newColorPantone, setNewColorPantone] = useState<string>('');
  const [newColorHex, setNewColorHex] = useState<string>('');
  const [removedColors, setRemovedColors] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [colorMappings, setColorMappings] = useState<{[key: string]: string}>({});
  
  // Örnek renk katalogu - gerçek uygulamada API'den gelecek
  const [colorCatalog, setColorCatalog] = useState([
    { id: 1, name: "Kırmızı", pantone: "PMS 186 C", hex: "#CE2029" },
    { id: 2, name: "Mavi", pantone: "PMS 286 C", hex: "#0033A0" },
    { id: 3, name: "Yeşil", pantone: "PMS 348 C", hex: "#00B04F" },
    { id: 4, name: "Sarı", pantone: "PMS 109 C", hex: "#FFD100" },
    { id: 5, name: "Turuncu", pantone: "PMS 021 C", hex: "#FF6900" },
    { id: 6, name: "Mor", pantone: "PMS 2685 C", hex: "#663399" },
    { id: 7, name: "Siyah", pantone: "Process Black C", hex: "#000000" },
    { id: 8, name: "Beyaz", pantone: "White", hex: "#FFFFFF" }
  ]);

  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const processedCanvasRef = useRef<HTMLCanvasElement>(null);
  const combinedCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rgbToHex = (rgb: string): string => {
    if (!rgb) {
      return "#000000";
    }
    const matches = rgb.match(/\d+/g);
    if (!matches || matches.length < 3) {
      return "#000000";
    }
    const [r, g, b] = matches.map(Number);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
  };

  const parseRgb = (rgbString: string): ColorRgb => {
    if (!rgbString) {
      return { r: 0, g: 0, b: 0 };
    }
    const matches = rgbString.match(/\d+/g);
    if (!matches || matches.length < 3) {
      return { r: 0, g: 0, b: 0 };
    }
    const [r, g, b] = matches.map(Number);
    return { r, g, b };
  };

  const downloadPatternAsSVG = () => {
    const canvas = processedCanvasRef.current;
    if (!canvas) return;

    const { width, height } = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imageData = ctx.getImageData(0, 0, width, height);
    const svgPaths: string[] = [];

    // Canvas'tan SVG path'leri oluştur
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const r = imageData.data[i];
        const g = imageData.data[i + 1];
        const b = imageData.data[i + 2];
        
        // Beyaz olmayan pikselleri (desen) SVG'ye ekle
        if (!(r === 255 && g === 255 && b === 255)) {
          const color = `rgb(${r},${g},${b})`;
          svgPaths.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`);
        }
      }
    }

    const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="white"/>
  ${svgPaths.join('\n  ')}
</svg>`;

    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `desen-${selectedColorForPattern ? 'secili-renk' : 'pattern'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadCombinedAsSVG = () => {
    const canvas = combinedCanvasRef.current;
    if (!canvas) return;

    const { width, height } = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imageData = ctx.getImageData(0, 0, width, height);
    const svgPaths: string[] = [];

    // Canvas'tan SVG path'leri oluştur
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const r = imageData.data[i];
        const g = imageData.data[i + 1];
        const b = imageData.data[i + 2];
        
        // Beyaz olmayan pikselleri (desen) SVG'ye ekle
        if (!(r === 255 && g === 255 && b === 255)) {
          const color = `rgb(${r},${g},${b})`;
          svgPaths.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`);
        }
      }
    }

    const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="white"/>
  ${svgPaths.join('\n  ')}
</svg>`;

    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `birlestirilmis-renkler-${selectedColors.length}-renk.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rgbToCmyk = (r: number, g: number, b: number): string => {
    // RGB değerlerini 0-1 arasına normalize et
    const rNorm = r / 255;
    const gNorm = g / 255;
    const bNorm = b / 255;

    // K (siyah) değerini hesapla
    const k = 1 - Math.max(rNorm, gNorm, bNorm);

    // CMY değerlerini hesapla
    const c = k === 1 ? 0 : (1 - rNorm - k) / (1 - k);
    const m = k === 1 ? 0 : (1 - gNorm - k) / (1 - k);
    const y = k === 1 ? 0 : (1 - bNorm - k) / (1 - k);

    // Yüzde değerlere çevir ve yuvarla
    const cPercent = Math.round(c * 100);
    const mPercent = Math.round(m * 100);
    const yPercent = Math.round(y * 100);
    const kPercent = Math.round(k * 100);

    return `C:${cPercent} M:${mPercent} Y:${yPercent} K:${kPercent}`;
  };

  const parseCmyk = (cmykString: string): ColorCMYK => {
    if (!cmykString) {
      return { c: 0, m: 0, y: 0, k: 0 };
    }
    const matches = cmykString.match(/C:(\d+) M:(\d+) Y:(\d+) K:(\d+)/);
    if (!matches || matches.length < 5) {
      return { c: 0, m: 0, y: 0, k: 0 };
    }
    return {
      c: parseInt(matches[1]),
      m: parseInt(matches[2]),
      y: parseInt(matches[3]),
      k: parseInt(matches[4])
    };
  };

  const cmykToRgb = (cmyk: ColorCMYK): ColorRgb => {
    const c = cmyk.c / 100;
    const m = cmyk.m / 100;
    const y = cmyk.y / 100;
    const k = cmyk.k / 100;

    const r = Math.round(255 * (1 - c) * (1 - k));
    const g = Math.round(255 * (1 - m) * (1 - k));
    const b = Math.round(255 * (1 - y) * (1 - k));

    return { r, g, b };
  };

  const setCanvasSizeAndDraw = (img: HTMLImageElement) => {
    const MAX_WIDTH = 400;
    const MAX_HEIGHT = 300;
    let { width, height } = img;

    if (width > height) {
      if (width > MAX_WIDTH) {
        height *= MAX_WIDTH / width;
        width = MAX_WIDTH;
      }
    } else {
      if (height > MAX_HEIGHT) {
        width *= MAX_HEIGHT / height;
        height = MAX_HEIGHT;
      }
    }

    const originalCanvas = originalCanvasRef.current;
    const processedCanvas = processedCanvasRef.current;

    if (originalCanvas && processedCanvas) {
      originalCanvas.width = width;
      originalCanvas.height = height;
      processedCanvas.width = width;
      processedCanvas.height = height;

      const ctx = originalCanvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
      }
    }
  };

  const analyzeAndDisplayColors = () => {
    const canvas = originalCanvasRef.current;
    if (!canvas) return;

    setIsAnalyzing(true);
    
    setTimeout(() => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const colorCounts: { [key: string]: number } = {};
      const quantizationFactor = 16;

      for (let i = 0; i < imageData.length; i += 4) {
        if (imageData[i + 3] < 255) continue;

        let r = Math.round(imageData[i] / quantizationFactor) * quantizationFactor;
        let g = Math.round(imageData[i + 1] / quantizationFactor) * quantizationFactor;
        let b = Math.round(imageData[i + 2] / quantizationFactor) * quantizationFactor;

        if (r < quantizationFactor && g < quantizationFactor && b < quantizationFactor) {
          r = g = b = 0;
        }
        if (r > 255 - quantizationFactor && g > 255 - quantizationFactor && b > 255 - quantizationFactor) {
          r = g = b = 255;
        }

        const rgb = `rgb(${r},${g},${b})`;
        colorCounts[rgb] = (colorCounts[rgb] || 0) + 1;
      }

      const sortedColors = Object.entries(colorCounts).sort(([, a], [, b]) => b - a);
      const dominantBackgroundColor = sortedColors.length > 0 ? sortedColors[0][0] : null;

      const filteredColors = sortedColors
        .filter(([rgb, count]) => count >= 5 && rgb !== dominantBackgroundColor)
        .map(([rgb, count]) => ({ rgb, count }));

      setColors(filteredColors);
      setIsAnalyzing(false);
    }, 100);
  };

  const displayColorPattern = (targetRgb: ColorRgb) => {
    const sourceCanvas = originalCanvasRef.current;
    const processedCanvas = processedCanvasRef.current;
    if (!sourceCanvas || !processedCanvas) return;

    const sourceCtx = sourceCanvas.getContext('2d');
    const processedCtx = processedCanvas.getContext('2d');
    if (!sourceCtx || !processedCtx) return;

    const { width, height } = sourceCanvas;
    processedCanvas.width = width;
    processedCanvas.height = height;
    
    const originalData = sourceCtx.getImageData(0, 0, width, height);
    const processedData = processedCtx.createImageData(width, height);
    const colorDistanceThreshold = 45;

    // Hedef RGB string formatı
    const targetRgbString = `rgb(${targetRgb.r},${targetRgb.g},${targetRgb.b})`;

    for (let i = 0; i < originalData.data.length; i += 4) {
      const r = originalData.data[i];
      const g = originalData.data[i + 1];
      const b = originalData.data[i + 2];
      const a = originalData.data[i + 3];

      let shouldShow = false;
      let displayR = targetRgb.r, displayG = targetRgb.g, displayB = targetRgb.b;

      // Ana hedef renk kontrolü
      const distance = Math.sqrt(
        Math.pow(r - targetRgb.r, 2) +
        Math.pow(g - targetRgb.g, 2) +
        Math.pow(b - targetRgb.b, 2)
      );

      if (a === 255 && distance < colorDistanceThreshold) {
        shouldShow = true;
        displayR = r;
        displayG = g;
        displayB = b;
      }

      // Eşleştirilen renkler kontrolü
      Object.entries(colorMappings).forEach(([sourceHex, targetRgbString2]) => {
        if (targetRgbString2 === targetRgbString) {
          // sourceHex renginin piksellerini bul ve hedef renge dönüştür
          const hexR = parseInt(sourceHex.slice(1, 3), 16);
          const hexG = parseInt(sourceHex.slice(3, 5), 16);  
          const hexB = parseInt(sourceHex.slice(5, 7), 16);
          
          const sourceDistance = Math.sqrt(
            Math.pow(r - hexR, 2) +
            Math.pow(g - hexG, 2) +
            Math.pow(b - hexB, 2)
          );
          
          if (a === 255 && sourceDistance < colorDistanceThreshold) {
            shouldShow = true;
            // Hedef renk tonunda göster
            displayR = targetRgb.r;
            displayG = targetRgb.g;
            displayB = targetRgb.b;
          }
        }
      });

      if (shouldShow) {
        processedData.data[i] = displayR;
        processedData.data[i + 1] = displayG;
        processedData.data[i + 2] = displayB;
      } else {
        processedData.data[i] = 255;
        processedData.data[i + 1] = 255;
        processedData.data[i + 2] = 255;
      }
      processedData.data[i + 3] = 255;
    }

    processedCtx.putImageData(processedData, 0, 0);
  };

  const displayCombinedColors = (targetColors: string[]) => {
    const sourceCanvas = originalCanvasRef.current;
    const combinedCanvas = combinedCanvasRef.current;
    if (!sourceCanvas || !combinedCanvas || targetColors.length === 0) return;

    const sourceCtx = sourceCanvas.getContext('2d');
    const combinedCtx = combinedCanvas.getContext('2d');
    if (!sourceCtx || !combinedCtx) return;

    const { width, height } = sourceCanvas;
    combinedCanvas.width = width;
    combinedCanvas.height = height;
    
    const originalData = sourceCtx.getImageData(0, 0, width, height);
    const combinedData = combinedCtx.createImageData(width, height);
    const colorDistanceThreshold = 120;

    // Hedef renkleri RGB'ye çevir
    const targetRgbs = targetColors.map(color => parseRgb(color));

    for (let i = 0; i < originalData.data.length; i += 4) {
      const r = originalData.data[i];
      const g = originalData.data[i + 1];
      const b = originalData.data[i + 2];
      const a = originalData.data[i + 3];

      // Beyaz piksel kontrolü (arka plan)
      if (a < 255 || (r > 240 && g > 240 && b > 240)) {
        combinedData.data[i] = 255;
        combinedData.data[i + 1] = 255;
        combinedData.data[i + 2] = 255;
        combinedData.data[i + 3] = 255;
        continue;
      }

      // En yakın hedef rengi bul
      let minDistance = Infinity;
      let closestColorIndex = -1;

      for (let j = 0; j < targetRgbs.length; j++) {
        const targetRgb = targetRgbs[j];
        const distance = Math.sqrt(
          Math.pow(r - targetRgb.r, 2) +
          Math.pow(g - targetRgb.g, 2) +
          Math.pow(b - targetRgb.b, 2)
        );

        if (distance < minDistance) {
          minDistance = distance;
          closestColorIndex = j;
        }
      }

      // Eğer yeterince yakın bir renk varsa, orijinal tonunu göster
      if (closestColorIndex !== -1 && minDistance < colorDistanceThreshold) {
        combinedData.data[i] = r;
        combinedData.data[i + 1] = g;
        combinedData.data[i + 2] = b;
      } else {
        // Arka planı beyaz yap
        combinedData.data[i] = 255;
        combinedData.data[i + 1] = 255;
        combinedData.data[i + 2] = 255;
      }
      combinedData.data[i + 3] = 255;
    }

    combinedCtx.putImageData(combinedData, 0, 0);
  };

  const handleColorSelect = (rgb: string) => {
    const color = parseRgb(rgb);
    setSelectedColorForPattern(rgb);
    displayColorPattern(color);
  };

  const handleMultiColorSelect = (rgb: string) => {
    setSelectedColors(prev => {
      const newSelected = prev.includes(rgb) 
        ? prev.filter(color => color !== rgb)
        : [...prev, rgb];
      
      if (newSelected.length > 0) {
        displayCombinedColors(newSelected);
      } else {
        // Kombinasyon canvas'ını temizle
        const combinedCanvas = combinedCanvasRef.current;
        if (combinedCanvas) {
          const ctx = combinedCanvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, combinedCanvas.width, combinedCanvas.height);
          }
        }
      }
      
      return newSelected;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setOriginalImage(img);
        setCanvasSizeAndDraw(img);
        analyzeAndDisplayColors();
        setColorResults([]);
        setSelectedColorForPattern(null);
        setSelectedColors([]);
        setColorMappings({});
        
        const processedCanvas = processedCanvasRef.current;
        const combinedCanvas = combinedCanvasRef.current;
        if (processedCanvas) {
          const ctx = processedCanvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, processedCanvas.width, processedCanvas.height);
          }
        }
        if (combinedCanvas) {
          const ctx = combinedCanvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, combinedCanvas.width, combinedCanvas.height);
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };



  const calculateAllColors = () => {
    const canvas = originalCanvasRef.current;
    if (!canvas || colors.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    const originalData = ctx.getImageData(0, 0, width, height);
    const physicalArea = imageWidth * imageHeight;
    const totalPixels = width * height;
    const results: ColorResult[] = [];

    // Maksimum renk sayısını kullanıcı ayarına göre belirle
    const colorsToProcess = colors.slice(0, maxColors);

    colorsToProcess.forEach((color) => {
      const targetRgb = parseRgb(color.rgb);
      let patternPixelCount = 0;
      const colorDistanceThreshold = 45;

      // Her piksel için renk mesafesini kontrol et
      for (let i = 0; i < originalData.data.length; i += 4) {
        const r = originalData.data[i];
        const g = originalData.data[i + 1];
        const b = originalData.data[i + 2];
        const a = originalData.data[i + 3];

        const distance = Math.sqrt(
          Math.pow(r - targetRgb.r, 2) +
          Math.pow(g - targetRgb.g, 2) +
          Math.pow(b - targetRgb.b, 2)
        );

        if (a === 255 && distance < colorDistanceThreshold) {
          patternPixelCount++;
        }
      }

      const patternRatio = totalPixels > 0 ? patternPixelCount / totalPixels : 0;
      const patternArea = physicalArea * patternRatio;
      const paintAmount = patternArea * paintWeight;

      const hex = rgbToHex(color.rgb);
      const [r, g, b] = color.rgb.match(/\d+/g)!.map(Number);
      
      results.push({
        rgb: color.rgb,
        hex: hex,
        cmyk: rgbToCmyk(r, g, b),
        patternArea: patternArea,
        paintAmount: paintAmount
      });
    });

    setColorResults(results);
  };

  const exportToCSV = () => {
    const csvContent = [
      ['CMYK Değeri', 'Hex Kodu', 'Pantone Kodu', 'Özel Kod', 'Desen Alanı (mm²)', 'Boya Miktarı (gr)'],
      ...colorResults.map((result) => [
        result.cmyk,
        result.hex,
        pantoneCodes[result.hex] || '',
        customCodes[result.hex] || '',
        result.patternArea.toFixed(2),
        result.paintAmount.toFixed(3)
      ]),
      ['', '', '', 'TOPLAM', 
       colorResults.reduce((sum, result) => sum + result.patternArea, 0).toFixed(2),
       colorResults.reduce((sum, result) => sum + result.paintAmount, 0).toFixed(3)
      ]
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boya-hesaplama-${fileName.replace(/\.[^/.]+$/, '')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportToJSON = () => {
    const data = {
      fileName,
      imageWidth,
      imageHeight,
      paintWeight,
      colors: colorResults.map((result) => ({
        cmykValue: result.cmyk,
        hexCode: result.hex,
        pantoneCode: pantoneCodes[result.hex] || '',
        customCode: customCodes[result.hex] || '',
        patternArea: result.patternArea,
        paintAmount: result.paintAmount
      })),
      totals: {
        totalArea: colorResults.reduce((sum, result) => sum + result.patternArea, 0),
        totalPaint: colorResults.reduce((sum, result) => sum + result.paintAmount, 0)
      }
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boya-hesaplama-${fileName.replace(/\.[^/.]+$/, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportToPDF = () => {
    // PDF export için basit HTML to PDF yaklaşımı
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Boya Hesaplama Raporu</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { background-color: #f9f9f9; padding: 10px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Dekor Boya Hesaplama Raporu</h1>
            <p>Dosya: ${fileName}</p>
            <p>Boyutlar: ${imageWidth}mm x ${imageHeight}mm</p>
          </div>
          
          <table>
            <tr>
              <th>CMYK Değeri</th>
              <th>Renk Önizleme</th>
              <th>Pantone Kodu</th>
              <th>Özel Kod</th>
              <th>Desen Alanı (mm²)</th>
              <th>Boya Miktarı (gr)</th>
            </tr>
            ${colorResults.map(result => `
              <tr>
                <td><strong>${result.cmyk}</strong></td>
                <td style="background-color: ${result.rgb};">${result.hex}</td>
                <td>${pantoneCodes[result.hex] || '-'}</td>
                <td>${customCodes[result.hex] || '-'}</td>
                <td>${result.patternArea.toFixed(2)}</td>
                <td>${result.paintAmount.toFixed(3)}</td>
              </tr>
            `).join('')}
          </table>
          
          <div class="summary">
            <h3>Toplam</h3>
            <p>Toplam Alan: ${colorResults.reduce((sum, result) => sum + result.patternArea, 0).toFixed(2)} mm²</p>
            <p>Toplam Boya: ${colorResults.reduce((sum, result) => sum + result.paintAmount, 0).toFixed(3)} gr</p>
          </div>
        </body>
      </html>
    `;
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const exportToSVG = () => {
    // Canvas'ı SVG'ye dönüştür
    const canvas = originalCanvasRef.current;
    if (!canvas) return;
    
    const svgContent = `
      <svg width="${canvas.width}" height="${canvas.height}" xmlns="http://www.w3.org/2000/svg">
        <image href="${canvas.toDataURL()}" width="${canvas.width}" height="${canvas.height}"/>
        <text x="10" y="20" font-family="Arial" font-size="14" fill="black">
          Dekor Analizi - ${fileName}
        </text>
      </svg>
    `;
    
    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dekor-analizi-${fileName.replace(/\.[^/.]+$/, '')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addNewColor = () => {
    if (newColorName && newColorHex) {
      const newColor = {
        id: Date.now(),
        name: newColorName,
        pantone: newColorPantone,
        hex: newColorHex
      };
      setColorCatalog(prev => [...prev, newColor]);
      setNewColorName('');
      setNewColorPantone('');
      setNewColorHex('');
      setShowAddColorForm(false);
    }
  };

  const removeColorFromCatalog = (colorId: number) => {
    setColorCatalog(prev => prev.filter(color => color.id !== colorId));
  };

  const removeColorFromResults = (hexColor: string) => {
    setRemovedColors(prev => [...prev, hexColor]);
    setColors(prev => prev.filter(color => color.rgb !== hexColor));
    setColorResults(prev => prev.filter(result => result.hex !== hexColor));
  };

  const mergeColors = (targetHex: string, sourceHex: string) => {
    // Renk eşleştirmesini kaydet
    const sourceRgb = colorResults.find(r => r.hex === sourceHex)?.rgb;
    const targetRgb = colorResults.find(r => r.hex === targetHex)?.rgb;
    
    if (sourceRgb && targetRgb) {
      setColorMappings(prev => ({
        ...prev,
        [sourceHex]: targetRgb
      }));
    }
    
    // Kaynak rengin alanını hedef renge ekle
    setColorResults(prev => {
      const targetIndex = prev.findIndex(c => c.hex === targetHex);
      const sourceIndex = prev.findIndex(c => c.hex === sourceHex);
      
      if (targetIndex !== -1 && sourceIndex !== -1) {
        const updated = [...prev];
        const sourceResult = updated[sourceIndex];
        
        updated[targetIndex].patternArea += sourceResult.patternArea;
        updated[targetIndex].paintAmount += sourceResult.paintAmount;
        
        // Kaynak renkten hedef renge dönüştürme mesajı
        console.log(`${sourceHex} rengi ${targetHex} rengine dönüştürüldü. Alan: ${sourceResult.patternArea.toFixed(2)}mm² eklendi.`);
        
        return updated.filter((_, index) => index !== sourceIndex);
      }
      return prev;
    });
    
    // Kaynak rengi colors'dan kaldır - RGB formatına çevir
    if (sourceRgb) {
      setColors(prev => prev.filter(color => color.rgb !== sourceRgb));
    }
    
    // Seçili renkleri güncelle
    setSelectedColors(prev => prev.filter(color => {
      const colorHex = rgbToHex(color);
      return colorHex !== sourceHex;
    }));
    
    // Pantone kodlarını birleştir
    if (pantoneCodes[sourceHex] && !pantoneCodes[targetHex]) {
      setPantoneCodes(prev => ({
        ...prev,
        [targetHex]: prev[sourceHex]
      }));
    }
    
    // Custom kodları birleştir  
    if (customCodes[sourceHex] && !customCodes[targetHex]) {
      setCustomCodes(prev => ({
        ...prev,
        [targetHex]: prev[sourceHex]
      }));
    }
    
    // Görüntüyü yenile - eğer hedef renk seçiliyse
    if (selectedColorForPattern === targetRgb) {
      const targetColor = parseRgb(targetRgb);
      displayColorPattern(targetColor);
    }
  };

  return (
    <div className="bg-gray-100 text-gray-800 min-h-screen p-3 md:p-6">
      <div className="w-full max-w-7xl mx-auto bg-white rounded-2xl shadow-lg p-3 md:p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Çok Renkli Desen Alanı ve Boya Miktarı Hesaplama</h1>
          <p className="text-gray-500 mt-2 text-sm md:text-base">Görseldeki her bir rengin alanını ve boya miktarını ayrı ayrı hesaplayın.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 lg:gap-6">
          {/* Sol Panel: Ayarlar */}
          <div className="lg:col-span-1 flex flex-col p-4 bg-gray-50 rounded-xl border border-gray-200">
            <h2 className="text-lg font-semibold mb-3 text-gray-700">Ayarlar</h2>
            
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleFileChange}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer w-full text-center bg-blue-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-600 transition-colors shadow-md"
            >
              Görsel Seç
            </button>
            {fileName && <p className="text-sm text-gray-500 mt-3 text-center">{fileName}</p>}

            <hr className="my-4 border-gray-200" />

            <h3 className="text-base font-semibold mb-2 text-gray-700">Fiziksel Boyutlar</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700">Resim Genişliği (mm)</label>
              <input
                type="number"
                value={imageWidth}
                onChange={(e) => setImageWidth(Number(e.target.value))}
                className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700">Resim Yüksekliği (mm)</label>
              <input
                type="number"
                value={imageHeight}
                onChange={(e) => setImageHeight(Number(e.target.value))}
                className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700">Ağırlık Kat Sayısı (gr/mm²)</label>
              <input
                type="number"
                value={paintWeight}
                onChange={(e) => setPaintWeight(Number(e.target.value))}
                step="0.001"
                className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700">Maksimum Renk Sayısı</label>
              <input
                type="number"
                value={maxColors}
                onChange={(e) => {
                  setMaxColors(Number(e.target.value));
                  if (originalImage) {
                    setTimeout(analyzeAndDisplayColors, 100);
                  }
                }}
                min="8"
                max="32"
                className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
              <p className="mt-1 text-xs text-gray-500">Daha fazla renk = daha detaylı analiz</p>
            </div>
            
            <button
              onClick={calculateAllColors}
              disabled={!originalImage || colors.length === 0}
              className="mt-8 w-full bg-green-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors shadow-md disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              Tüm Renkleri Hesapla
            </button>
            
            <hr className="my-6 border-gray-200" />
            
            <div>
              <button
                onClick={() => setShowColorCatalog(!showColorCatalog)}
                className="w-full bg-purple-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-600 transition-colors"
              >
                {showColorCatalog ? 'Katalogu Gizle' : 'Renk Katalogu'}
              </button>
              
              {showColorCatalog && (
                <div className="mt-4 max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                  <div className="p-3 bg-gray-50 border-b flex justify-between items-center">
                    <h4 className="font-semibold text-gray-700">Standart Renkler</h4>
                    <button
                      onClick={() => setShowAddColorForm(!showAddColorForm)}
                      className="text-sm bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                    >
                      {showAddColorForm ? 'İptal' : '+ Ekle'}
                    </button>
                  </div>
                  
                  {showAddColorForm && (
                    <div className="p-3 border-b bg-blue-50 space-y-2">
                      <input
                        type="text"
                        value={newColorName}
                        onChange={(e) => setNewColorName(e.target.value)}
                        placeholder="Renk adı"
                        className="w-full px-2 py-1 text-sm border rounded"
                      />
                      <input
                        type="text"
                        value={newColorPantone}
                        onChange={(e) => setNewColorPantone(e.target.value)}
                        placeholder="Pantone kodu (opsiyonel)"
                        className="w-full px-2 py-1 text-sm border rounded"
                      />
                      <input
                        type="color"
                        value={newColorHex}
                        onChange={(e) => setNewColorHex(e.target.value)}
                        className="w-full h-8 border rounded"
                      />
                      <button
                        onClick={addNewColor}
                        disabled={!newColorName || !newColorHex}
                        className="w-full bg-green-500 text-white px-2 py-1 rounded text-sm hover:bg-green-600 disabled:bg-gray-400"
                      >
                        Ekle
                      </button>
                    </div>
                  )}
                  
                  {colorCatalog.map((color) => (
                    <div key={color.id} className="p-2 border-b border-gray-100 flex items-center space-x-3 hover:bg-gray-50">
                      <div 
                        className="w-6 h-6 rounded border border-gray-300"
                        style={{ backgroundColor: color.hex }}
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-700">{color.name}</div>
                        <div className="text-xs text-gray-500">{color.pantone}</div>
                        <div className="text-xs font-mono text-gray-500">{color.hex}</div>
                      </div>
                      <button
                        onClick={() => removeColorFromCatalog(color.id)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sağ Panel: Görseller ve Sonuçlar */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div className="flex flex-col items-center bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                <h2 className="text-lg font-semibold mb-3 text-gray-700">Orjinal Resim</h2>
                <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden border-2 border-gray-300">
                  <canvas ref={originalCanvasRef} className="max-w-full max-h-full bg-white rounded-lg shadow-inner" />
                </div>
              </div>
              <div className="flex flex-col items-center bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                <h2 className="text-lg font-semibold mb-3 text-gray-700">Seçili Rengin Deseni</h2>
                <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden border-2 border-gray-300 relative group">
                  <canvas ref={processedCanvasRef} className="max-w-full max-h-full bg-white rounded-lg shadow-inner" />
                  {!selectedColorForPattern && (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-500 text-center p-4 bg-gray-200 bg-opacity-90">
                      Tablodaki bir renge tıklayarak desenini görün
                    </div>
                  )}
                  {selectedColorForPattern && (
                    <button
                      onClick={downloadPatternAsSVG}
                      className="absolute top-2 right-2 bg-blue-500 text-white p-2 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-blue-600"
                      title="Deseni SVG olarak indir"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-col bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-3 w-full">
                  <h2 className="text-lg font-semibold text-gray-700">
                    Birleştirilmiş Renkler 
                    {selectedColors.length > 0 && (
                      <span className="text-sm text-blue-600 ml-2">({selectedColors.length} renk)</span>
                    )}
                  </h2>
                  {colorResults.length > 0 && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          const allColors = colorResults.map(result => result.rgb);
                          setSelectedColors(allColors);
                          displayCombinedColors(allColors);
                        }}
                        className="text-xs bg-blue-500 text-white px-2 py-1 rounded-lg hover:bg-blue-600 font-medium shadow-sm"
                        title="Tüm renkleri seç"
                      >
                        Tümünü Seç
                      </button>
                      {selectedColors.length > 0 && (
                        <button
                          onClick={() => {
                            setSelectedColors([]);
                            const combinedCanvas = combinedCanvasRef.current;
                            if (combinedCanvas) {
                              const ctx = combinedCanvas.getContext('2d');
                              if (ctx) {
                                ctx.clearRect(0, 0, combinedCanvas.width, combinedCanvas.height);
                              }
                            }
                          }}
                          className="text-xs bg-red-500 text-white px-2 py-1 rounded-lg hover:bg-red-600 font-medium shadow-sm"
                          title="Tüm seçimleri temizle"
                        >
                          Temizle
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden border-2 border-gray-300 relative group">
                  <canvas ref={combinedCanvasRef} className="max-w-full max-h-full bg-white rounded-lg shadow-inner" />
                  {selectedColors.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-500 text-center p-4 bg-gray-200 bg-opacity-90">
                      Onay kutularını işaretleyerek birden fazla renk seçin
                    </div>
                  )}
                  {selectedColors.length > 0 && (
                    <button
                      onClick={downloadCombinedAsSVG}
                      className="absolute top-2 right-2 bg-green-500 text-white p-2 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-green-600"
                      title="Birleştirilmiş deseni SVG olarak indir"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </button>
                  )}
                </div>
                {selectedColors.length > 0 && (
                  <div className="mt-3 w-full">
                    <h3 className="text-sm font-medium text-gray-600 mb-2">Seçili Renk Paleti:</h3>
                    <div className="grid grid-cols-6 gap-1.5">
                      {selectedColors.slice(0, 12).map((color, index) => (
                        <div
                          key={index}
                          className="aspect-square rounded-md border border-gray-300 shadow-sm hover:scale-105 transition-transform"
                          style={{ backgroundColor: color }}
                          title={`${rgbToHex(color)} - ${color}`}
                        />
                      ))}
                    </div>
                    {selectedColors.length > 12 && (
                      <p className="text-xs text-gray-500 mt-1">+{selectedColors.length - 12} renk daha</p>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-col bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
              <h2 className="text-lg font-semibold mb-3 text-gray-700">Hesaplama Sonuçları</h2>
              {colorResults.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  Hesaplama sonuçları burada görüntülenecek
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full bg-white rounded-lg shadow-sm">
                    <thead>
                      <tr className="bg-gray-100 border-b">
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 text-sm">CMYK</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 text-sm">Renk</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 text-sm">Pantone</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 text-sm">Özel</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 text-sm">Alan (mm²)</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 text-sm">Boya (gr)</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 text-sm">İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {colorResults.map((result, index) => (
                        <tr 
                          key={index} 
                          className={`border-b hover:bg-gray-50 ${
                            selectedColorForPattern === result.rgb ? 'bg-blue-50 border-blue-200' : ''
                          }`}
                        >
                          <td className="px-2 py-2">
                            <div className="font-mono text-xs font-bold text-gray-800 bg-blue-50 px-2 py-1 rounded border border-blue-200">
                              {result.cmyk}
                            </div>
                          </td>
                          <td className="px-2 py-2">
                            <div className="flex items-center">
                              <div className="flex items-center mr-2">
                                <div
                                  className={`w-6 h-6 rounded border cursor-pointer ${
                                    selectedColorForPattern === result.rgb 
                                      ? 'border-blue-500' 
                                      : 'border-gray-300'
                                  }`}
                                  style={{ backgroundColor: result.rgb }}
                                  onClick={() => handleColorSelect(result.rgb)}
                                  title="Desen görünümü"
                                />
                                <div
                                  className={`w-4 h-4 rounded border ml-1 cursor-pointer ${
                                    selectedColors.includes(result.rgb)
                                      ? 'border-green-500 bg-green-100' 
                                      : 'border-gray-300'
                                  }`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMultiColorSelect(result.rgb);
                                  }}
                                  title="Birleştir"
                                >
                                  {selectedColors.includes(result.rgb) && (
                                    <div className="w-full h-full flex items-center justify-center text-green-600 text-xs">
                                      ✓
                                    </div>
                                  )}
                                </div>
                              </div>
                              <span className="font-mono text-xs text-gray-500">{result.hex}</span>
                            </div>
                          </td>
                          <td className="px-2 py-3">
                            <input
                              type="text"
                              value={pantoneCodes[result.hex] || ''}
                              onChange={(e) => setPantoneCodes(prev => ({
                                ...prev,
                                [result.hex]: e.target.value
                              }))}
                              placeholder="PMS 186 C"
                              className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-3">
                            <input
                              type="text"
                              value={customCodes[result.hex] || ''}
                              onChange={(e) => setCustomCodes(prev => ({
                                ...prev,
                                [result.hex]: e.target.value
                              }))}
                              placeholder="Özel kod"
                              className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 font-bold text-blue-600">
                            {result.patternArea.toFixed(2)} mm²
                          </td>
                          <td className="px-4 py-3 font-bold text-green-600">
                            {result.paintAmount.toFixed(3)} gr
                          </td>
                          <td className="px-2 py-3">
                            <div className="flex flex-col space-y-1">
                              <div className="flex space-x-1">
                                <button
                                  onClick={() => removeColorFromResults(result.hex)}
                                  className="text-red-500 hover:text-red-700 text-xs px-2 py-1 rounded border border-red-300 hover:bg-red-50"
                                  title="Bu rengi kaldır"
                                >
                                  Kaldır
                                </button>
                              </div>
                              <div className="text-xs text-gray-600 font-medium">
                                Bu rengi şuna dönüştür:
                              </div>
                              <select
                                onChange={(e) => {
                                  if (e.target.value) {
                                    mergeColors(e.target.value, result.hex);
                                    e.target.value = '';
                                  }
                                }}
                                className="text-xs px-2 py-1 border rounded bg-orange-50 border-orange-300 focus:border-orange-500"
                                title={`${result.hex} rengini başka renge dönüştür`}
                              >
                                <option value="">Hedef rengi seçin</option>
                                {colorResults
                                  .filter(c => c.hex !== result.hex)
                                  .map(otherResult => (
                                    <option key={otherResult.hex} value={otherResult.hex}>
                                      {result.hex} → {otherResult.hex}
                                    </option>
                                  ))
                                }
                              </select>
                              <div className="text-xs text-gray-500">
                                ↗ Alan hedef renge eklenecek
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-gray-700">Toplam Alan:</span>
                      <span className="font-bold text-lg text-blue-600">
                        {colorResults.reduce((sum, result) => sum + result.patternArea, 0).toFixed(2)} mm²
                      </span>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="font-semibold text-gray-700">Toplam Boya:</span>
                      <span className="font-bold text-lg text-green-600">
                        {colorResults.reduce((sum, result) => sum + result.paintAmount, 0).toFixed(3)} gr
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-6 space-y-4">
                    <div className="flex space-x-4">
                      <button
                        onClick={() => exportToCSV()}
                        className="flex-1 bg-blue-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-600 transition-colors"
                      >
                        CSV İndir
                      </button>
                      
                      <button
                        onClick={() => exportToJSON()}
                        className="flex-1 bg-green-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors"
                      >
                        JSON İndir
                      </button>
                    </div>
                    
                    <div className="flex space-x-4">
                      <button
                        onClick={() => exportToPDF()}
                        className="flex-1 bg-red-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-red-600 transition-colors"
                      >
                        PDF İndir
                      </button>
                      
                      <button
                        onClick={() => exportToSVG()}
                        className="flex-1 bg-purple-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-600 transition-colors"
                      >
                        SVG İndir
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}