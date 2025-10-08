'use client';

import { useState, useRef } from 'react';

interface ColorRgb {
  r: number;
  g: number;
  b: number;
}

interface ColorResult {
  rgb: string;
  hex: string;
  patternArea: number;
  paintAmount: number;
}

export default function PaintCalculator() {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [colors, setColors] = useState<{ rgb: string; count: number }[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [selectedColorForPattern, setSelectedColorForPattern] = useState<string | null>(null);
  const [imageWidth, setImageWidth] = useState<number>(100);
  const [imageHeight, setImageHeight] = useState<number>(100);
  const [paintWeight, setPaintWeight] = useState<number>(0.002);
  const [colorResults, setColorResults] = useState<ColorResult[]>([]);

  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const processedCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rgbToHex = (rgb: string): string => {
    const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
  };

  const parseRgb = (rgbString: string): ColorRgb => {
    const [r, g, b] = rgbString.match(/\d+/g)!.map(Number);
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
      const quantizationFactor = 32;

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
        .filter(([rgb, count]) => count >= 50 && rgb !== dominantBackgroundColor)
        .map(([rgb, count]) => ({ rgb, count }));

      setColors(filteredColors);
      setIsAnalyzing(false);
    }, 100);
  };

  const displayColorPattern = (targetRgb: ColorRgb) => {
    const originalCanvas = originalCanvasRef.current;
    const processedCanvas = processedCanvasRef.current;
    if (!originalCanvas || !processedCanvas) return;

    const originalCtx = originalCanvas.getContext('2d');
    const processedCtx = processedCanvas.getContext('2d');
    if (!originalCtx || !processedCtx) return;

    const { width, height } = originalCanvas;
    const originalData = originalCtx.getImageData(0, 0, width, height);
    const processedData = processedCtx.createImageData(width, height);
    const colorDistanceThreshold = 45;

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
        processedData.data[i] = 0;
        processedData.data[i + 1] = 0;
        processedData.data[i + 2] = 0;
      } else {
        processedData.data[i] = 255;
        processedData.data[i + 1] = 255;
        processedData.data[i + 2] = 255;
      }
      processedData.data[i + 3] = 255;
    }

    processedCtx.putImageData(processedData, 0, 0);
  };

  const handleColorSelect = (rgb: string) => {
    const color = parseRgb(rgb);
    setSelectedColorForPattern(rgb);
    displayColorPattern(color);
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
        
        // Processed canvas'ı temizle
        const processedCanvas = processedCanvasRef.current;
        if (processedCanvas) {
          const ctx = processedCanvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, processedCanvas.width, processedCanvas.height);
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

    // Maksimum 8 renk ile sınırla
    const colorsToProcess = colors.slice(0, 8);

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

      results.push({
        rgb: color.rgb,
        hex: rgbToHex(color.rgb),
        patternArea: patternArea,
        paintAmount: paintAmount
      });
    });

    setColorResults(results);
  };

  return (
    <div className="bg-gray-100 text-gray-800 flex items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-6xl bg-white rounded-2xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Çok Renkli Desen Alanı ve Boya Miktarı Hesaplama</h1>
          <p className="text-gray-500 mt-2">Görseldeki her bir rengin alanını ve boya miktarını ayrı ayrı hesaplayın.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Sol Panel: Ayarlar */}
          <div className="lg:col-span-1 flex flex-col p-6 bg-gray-50 rounded-xl border border-gray-200">
            <h2 className="text-xl font-semibold mb-4 text-gray-700">1. Ayarlar</h2>
            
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

            <hr className="my-6 border-gray-200" />

            <h3 className="text-lg font-semibold mb-3 text-gray-700">2. Fiziksel Boyutlar</h3>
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
            
            <button
              onClick={calculateAllColors}
              disabled={!originalImage || colors.length === 0}
              className="mt-8 w-full bg-green-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors shadow-md disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              Tüm Renkleri Hesapla
            </button>
          </div>

          {/* Sağ Panel: Görseller ve Sonuçlar */}
          <div className="lg:col-span-2 flex flex-col gap-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col items-center">
                <h2 className="text-xl font-semibold mb-4 text-gray-700">Orjinal Resim</h2>
                <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden border">
                  <canvas ref={originalCanvasRef} className="max-w-full max-h-full bg-white" />
                </div>
              </div>
              <div className="flex flex-col items-center">
                <h2 className="text-xl font-semibold mb-4 text-gray-700">Seçili Rengin Deseni</h2>
                <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden border relative">
                  <canvas ref={processedCanvasRef} className="max-w-full max-h-full bg-white" />
                  {!selectedColorForPattern && (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-500 text-center p-4 bg-gray-200 bg-opacity-90">
                      Tablodaki bir renge tıklayarak desenini görün
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-col p-6 bg-gray-50 rounded-xl border border-gray-200">
              <h2 className="text-xl font-semibold mb-4 text-gray-700">Hesaplama Sonuçları</h2>
              {colorResults.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  Hesaplama sonuçları burada görüntülenecek
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full bg-white rounded-lg shadow-sm">
                    <thead>
                      <tr className="bg-gray-100 border-b">
                        <th className="px-4 py-3 text-left font-semibold text-gray-700">Seçili Renk</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-700">Desen Alanı</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-700">Boya Miktarı</th>
                      </tr>
                    </thead>
                    <tbody>
                      {colorResults.map((result, index) => (
                        <tr 
                          key={index} 
                          className={`border-b hover:bg-gray-50 cursor-pointer transition-colors ${
                            selectedColorForPattern === result.rgb ? 'bg-blue-50 border-blue-200' : ''
                          }`}
                          onClick={() => handleColorSelect(result.rgb)}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center">
                              <div
                                className={`w-8 h-8 rounded-md border-2 mr-3 ${
                                  selectedColorForPattern === result.rgb 
                                    ? 'border-blue-500' 
                                    : 'border-gray-300'
                                }`}
                                style={{ backgroundColor: result.rgb }}
                              />
                              <span className="font-mono text-sm text-gray-700">{result.hex}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-bold text-blue-600">
                            {result.patternArea.toFixed(2)} mm²
                          </td>
                          <td className="px-4 py-3 font-bold text-green-600">
                            {result.paintAmount.toFixed(3)} gr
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
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}