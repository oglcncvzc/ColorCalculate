'use client';

import { useState, useRef, useEffect } from 'react';
import { 
  UploadOutlined, 
  SettingOutlined, 
  PictureOutlined, 
  EyeOutlined, 
  BgColorsOutlined,
  BarChartOutlined,
  InfoCircleOutlined,
  DownloadOutlined,
  CheckOutlined,
  CloseOutlined,
  EditOutlined,
  PlusOutlined,
  RedoOutlined,
  FileTextOutlined,
  DragOutlined
} from '@ant-design/icons';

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
  id: string;  // Benzersiz ID - satırları ayırt etmek için
  rgb: string;
  hex: string;
  pantoneCode: string;
  patternArea: number;
  paintAmount: number;
  cmykDetail?: string;
  customCode?: string;
}

export default function PaintCalculator() {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [colors, setColors] = useState<{ rgb: string; count: number }[]>([]);
  const [selectedColorForPattern, setSelectedColorForPattern] = useState<string | null>(null);
  const [imageWidth, setImageWidth] = useState<number>(100);
  const [imageHeight, setImageHeight] = useState<number>(100);
  const [paintWeight, setPaintWeight] = useState<number>(0.002);
  const [maxColors, setMaxColors] = useState<number>(0); // 0 = Otomatik tespit
  const [colorResults, setColorResults] = useState<ColorResult[]>([]);
  const [cmykDetails, setCmykDetails] = useState<{[key: string]: string}>({});
  const [customCodes, setCustomCodes] = useState<{[key: string]: string}>({});
  const [showColorCatalog, setShowColorCatalog] = useState<boolean>(false);
  const [showAddColorForm, setShowAddColorForm] = useState<boolean>(false);
  const [newColorName, setNewColorName] = useState<string>('');
  const [newColorPantone, setNewColorPantone] = useState<string>('');
  const [newColorHex, setNewColorHex] = useState<string>('#000000');
  const [newColorCmyk, setNewColorCmyk] = useState<string>('C:0 M:0 Y:0 K:100');
  const [editingColorId, setEditingColorId] = useState<number | null>(null);
  const [customPantoneCodes, setCustomPantoneCodes] = useState<{[key: string]: string}>({});  // resultId -> pantone kodu
  const [quickEditId, setQuickEditId] = useState<string | null>(null);  // Düzenlenen result ID'si
  const [quickEditHex, setQuickEditHex] = useState<string | null>(null);
  const [quickEditPantone, setQuickEditPantone] = useState<string>('');
  const [draggedCatalogColor, setDraggedCatalogColor] = useState<{id: number; name: string; pantone: string; hex: string; cmyk: string} | null>(null);
  const [dragOverResultHex, setDragOverResultHex] = useState<string | null>(null);
  const [selectedResultIds, setSelectedResultIds] = useState<string[]>([]); // Seçili result ID'leri (checkbox için)
  const [selectedColors, setSelectedColors] = useState<string[]>([]); // Backward compatibility için
  const [colorMappings, setColorMappings] = useState<{[key: string]: string}>({});
  const [colorReplacements, setColorReplacements] = useState<{[key: string]: string}>({});
  const [originalColorMap, setOriginalColorMap] = useState<{[key: string]: string}>({});
  
  // 🌍 GLOBAL PANTONE VERİTABANI - Standart Pantone kodları (herkes için ortak)
  const GLOBAL_PANTONE_COLORS = [
    // Kırmızılar
    { pantone: "PMS 185 C", hex: "#E4002B", cmyk: "C:0 M:100 Y:100 K:0" },
    { pantone: "PMS 186 C", hex: "#CE2029", cmyk: "C:0 M:84 Y:87 K:20" },
    { pantone: "PMS 187 C", hex: "#A6192E", cmyk: "C:0 M:100 Y:79 K:35" },
    { pantone: "PMS 485 C", hex: "#DA291C", cmyk: "C:0 M:95 Y:100 K:0" },
    { pantone: "PMS 200 C", hex: "#BA0C2F", cmyk: "C:0 M:100 Y:63 K:12" },
    { pantone: "PMS 1795 C", hex: "#C8102E", cmyk: "C:0 M:100 Y:66 K:6" },
    
    // Maviler
    { pantone: "PMS 286 C", hex: "#0033A0", cmyk: "C:100 M:67 Y:0 K:37" },
    { pantone: "PMS 287 C", hex: "#003087", cmyk: "C:100 M:78 Y:0 K:20" },
    { pantone: "PMS 288 C", hex: "#002E5D", cmyk: "C:100 M:79 Y:0 K:54" },
    { pantone: "PMS 293 C", hex: "#003DA5", cmyk: "C:100 M:80 Y:0 K:0" },
    { pantone: "PMS 294 C", hex: "#002F6C", cmyk: "C:100 M:67 Y:0 K:61" },
    { pantone: "PMS 2728 C", hex: "#0047BB", cmyk: "C:100 M:72 Y:0 K:0" },
    { pantone: "PMS 072 C", hex: "#0085CA", cmyk: "C:100 M:6 Y:0 K:0" },
    { pantone: "PMS 300 C", hex: "#005EB8", cmyk: "C:100 M:44 Y:0 K:0" },
    
    // Yeşiller
    { pantone: "PMS 348 C", hex: "#00B04F", cmyk: "C:100 M:0 Y:55 K:31" },
    { pantone: "PMS 349 C", hex: "#046A38", cmyk: "C:100 M:0 Y:65 K:55" },
    { pantone: "PMS 354 C", hex: "#00A94F", cmyk: "C:85 M:0 Y:100 K:0" },
    { pantone: "PMS 355 C", hex: "#009639", cmyk: "C:100 M:0 Y:91 K:0" },
    { pantone: "PMS 356 C", hex: "#007A33", cmyk: "C:100 M:0 Y:75 K:20" },
    { pantone: "PMS 347 C", hex: "#009A44", cmyk: "C:100 M:0 Y:75 K:0" },
    
    // Sarılar
    { pantone: "PMS 102 C", hex: "#FFED00", cmyk: "C:0 M:7 Y:100 K:0" },
    { pantone: "PMS 109 C", hex: "#FFD100", cmyk: "C:0 M:18 Y:100 K:0" },
    { pantone: "PMS 116 C", hex: "#FFCD00", cmyk: "C:0 M:25 Y:100 K:0" },
    { pantone: "PMS 123 C", hex: "#FFC72C", cmyk: "C:0 M:23 Y:85 K:0" },
    { pantone: "PMS Yellow C", hex: "#FEDD00", cmyk: "C:0 M:9 Y:100 K:0" },
    
    // Turuncular
    { pantone: "PMS 021 C", hex: "#FF6900", cmyk: "C:0 M:59 Y:100 K:0" },
    { pantone: "PMS 1505 C", hex: "#FF6A13", cmyk: "C:0 M:64 Y:95 K:0" },
    { pantone: "PMS 165 C", hex: "#FF8200", cmyk: "C:0 M:56 Y:100 K:0" },
    { pantone: "PMS 151 C", hex: "#FF6900", cmyk: "C:0 M:64 Y:100 K:0" },
    { pantone: "PMS Orange 021 C", hex: "#FE5000", cmyk: "C:0 M:75 Y:100 K:0" },
    
    // Morlar
    { pantone: "PMS 2685 C", hex: "#663399", cmyk: "C:33 M:67 Y:0 K:40" },
    { pantone: "PMS 2665 C", hex: "#440099", cmyk: "C:85 M:100 Y:0 K:0" },
    { pantone: "PMS 2597 C", hex: "#6C4C9C", cmyk: "C:70 M:85 Y:0 K:0" },
    { pantone: "PMS 268 C", hex: "#582C83", cmyk: "C:73 M:100 Y:0 K:12" },
    { pantone: "PMS Purple C", hex: "#BB29BB", cmyk: "C:15 M:100 Y:0 K:0" },
    
    // Pembeler
    { pantone: "PMS 219 C", hex: "#E4002B", cmyk: "C:0 M:100 Y:50 K:0" },
    { pantone: "PMS Rubine Red C", hex: "#CE0058", cmyk: "C:0 M:100 Y:28 K:0" },
    { pantone: "PMS 213 C", hex: "#FF1493", cmyk: "C:0 M:100 Y:20 K:0" },
    
    // Kahverengiler
    { pantone: "PMS 1545 C", hex: "#C04C00", cmyk: "C:0 M:75 Y:100 K:20" },
    { pantone: "PMS 7588 C", hex: "#8D6437", cmyk: "C:25 M:50 Y:100 K:35" },
    { pantone: "PMS 469 C", hex: "#693F23", cmyk: "C:30 M:60 Y:100 K:60" },
    
    // Gri ve Siyah-Beyaz
    { pantone: "PMS Cool Gray 11 C", hex: "#53565A", cmyk: "C:50 M:39 Y:28 K:73" },
    { pantone: "PMS Cool Gray 9 C", hex: "#75787B", cmyk: "C:42 M:31 Y:22 K:53" },
    { pantone: "PMS Cool Gray 7 C", hex: "#97999B", cmyk: "C:32 M:22 Y:17 K:27" },
    { pantone: "PMS Black C", hex: "#2D2926", cmyk: "C:0 M:0 Y:0 K:100" },
    { pantone: "Process Black C", hex: "#000000", cmyk: "C:0 M:0 Y:0 K:100" },
    { pantone: "White", hex: "#FFFFFF", cmyk: "C:0 M:0 Y:0 K:0" },
  ];
  
  // 📚 Kullanıcının özel renk kataloğu (soldaki liste)
  const [colorCatalog, setColorCatalog] = useState([
    { id: 1, name: "Kırmızı", pantone: "PMS 186 C", hex: "#CE2029", cmyk: "C:0 M:84 Y:87 K:20" },
    { id: 2, name: "Mavi", pantone: "PMS 286 C", hex: "#0033A0", cmyk: "C:100 M:67 Y:0 K:37" },
    { id: 3, name: "Yeşil", pantone: "PMS 348 C", hex: "#00B04F", cmyk: "C:100 M:0 Y:55 K:31" },
    { id: 4, name: "Sarı", pantone: "PMS 109 C", hex: "#FFD100", cmyk: "C:0 M:18 Y:100 K:0" },
    { id: 5, name: "Turuncu", pantone: "PMS 021 C", hex: "#FF6900", cmyk: "C:0 M:59 Y:100 K:0" },
    { id: 6, name: "Mor", pantone: "PMS 2685 C", hex: "#663399", cmyk: "C:33 M:67 Y:0 K:40" },
    { id: 7, name: "Siyah", pantone: "Process Black C", hex: "#000000", cmyk: "C:0 M:0 Y:0 K:100" },
    { id: 8, name: "Beyaz", pantone: "White", hex: "#FFFFFF", cmyk: "C:0 M:0 Y:0 K:0" }
  ]);

  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const processedCanvasRef = useRef<HTMLCanvasElement>(null);
  const combinedCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Session storage'dan renk kataloğunu yükle
  useEffect(() => {
    const savedCatalog = sessionStorage.getItem('colorCatalog');
    if (savedCatalog) {
      try {
        setColorCatalog(JSON.parse(savedCatalog));
      } catch (error) {
        console.error('Renk kataloğu yüklenirken hata:', error);
      }
    }
  }, []);

  // Renk kataloğu değiştiğinde session storage'a kaydet
  useEffect(() => {
    sessionStorage.setItem('colorCatalog', JSON.stringify(colorCatalog));
  }, [colorCatalog]);

  // Custom Pantone kodlarını session storage'a kaydet
  useEffect(() => {
    sessionStorage.setItem('customPantoneCodes', JSON.stringify(customPantoneCodes));
  }, [customPantoneCodes]);

  // Session storage'dan custom Pantone kodlarını yükle
  useEffect(() => {
    const savedPantoneCodes = sessionStorage.getItem('customPantoneCodes');
    if (savedPantoneCodes) {
      try {
        setCustomPantoneCodes(JSON.parse(savedPantoneCodes));
      } catch (error) {
        console.error('Pantone kodları yüklenirken hata:', error);
      }
    }
  }, []);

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
    const matches = cmykString.match(/C:\s*(\d+)\s*M:\s*(\d+)\s*Y:\s*(\d+)\s*K:\s*(\d+)/i);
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
    
    setTimeout(() => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const colorCounts: { [key: string]: number } = {};
      const quantizationFactor = 100; // 🎯 Benzer tonları birleştir (2-3 ana renk için)

      for (let i = 0; i < imageData.length; i += 4) {
        if (imageData[i + 3] < 255) continue;

        let r = Math.round(imageData[i] / quantizationFactor) * quantizationFactor;
        let g = Math.round(imageData[i + 1] / quantizationFactor) * quantizationFactor;
        let b = Math.round(imageData[i + 2] / quantizationFactor) * quantizationFactor;

        // Sadece gerçek siyah/gri tonları filtrele (renkli tonları değil!)
        const maxChannel = Math.max(r, g, b);
        const minChannel = Math.min(r, g, b);
        const saturation = maxChannel === 0 ? 0 : (maxChannel - minChannel) / maxChannel;
        
        // Eğer saturasyon düşük VE koyu ise → Siyah/gri (atla)
        if (maxChannel < 100 && saturation < 0.3) {
          continue; // Sadece gerçek siyah/gri tonları atla
        }
        
        // Beyaz ve açık griye yakın renkleri beyaza çevir
        if (r > 190 && g > 190 && b > 190) {
          r = g = b = 255;
        }

        const rgb = `rgb(${r},${g},${b})`;
        colorCounts[rgb] = (colorCounts[rgb] || 0) + 1;
      }

      const sortedColors = Object.entries(colorCounts).sort(([, a], [, b]) => b - a);
      
      // 🎯 En dominant rengi (arka plan) bul - toplam piksel sayısının %20'sinden fazlaysa arka plandır
      const totalPixels = canvas.width * canvas.height;
      const dominantBackgroundColor = sortedColors.length > 0 && sortedColors[0][1] > totalPixels * 0.2 
        ? sortedColors[0][0] 
        : null;

      // 🎯 Minimum piksel sayısı - dengeli eşik (ana renkleri yakala)
      const minPixelCount = Math.max(80, Math.floor(totalPixels * 0.002));
      
      const filteredColors = sortedColors
        .filter(([rgb, count]) => {
          // Arka planı filtrele
          if (rgb === dominantBackgroundColor) return false;
          // Minimum piksel kontrolü
          if (count < minPixelCount) return false;
          // Siyahı tekrar kontrol et (ekstra güvenlik)
          if (rgb === 'rgb(0,0,0)') return false;
          return true;
        })
        .map(([rgb, count]) => ({ rgb, count }));

      console.log('🎨 Renk analizi:', {
        totalColors: sortedColors.length,
        filteredColors: filteredColors.length,
        minPixelCount,
        dominantBg: dominantBackgroundColor
      });

      setColors(filteredColors);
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
    
    // 🎯 Rengin parlaklığına göre arka plan rengini belirle
    const brightness = (targetRgb.r * 299 + targetRgb.g * 587 + targetRgb.b * 114) / 1000;
    const backgroundColor = brightness > 128 ? '#000000' : '#FFFFFF'; // Açık renk → siyah, koyu renk → beyaz
    
    // Canvas'ı arka plan rengiyle doldur
    processedCtx.fillStyle = backgroundColor;
    processedCtx.fillRect(0, 0, width, height);
    
    const originalData = sourceCtx.getImageData(0, 0, width, height);
    const processedData = processedCtx.createImageData(width, height);
    const colorDistanceThreshold = 70; // Quantization için yüksek threshold

    // Hedef RGB string formatı
    const targetRgbString = `rgb(${targetRgb.r},${targetRgb.g},${targetRgb.b})`;

    // Hangi orijinal rengin bu hedefe map edildiğini bul
    let originalTargetRgb: ColorRgb | null = null;
    
    // colorReplacements'dan mapping kontrolü (yeni renk -> orijinal renk)
    const originalRgbString = colorReplacements[targetRgbString];
    if (originalRgbString) {
      originalTargetRgb = parseRgb(originalRgbString);
      console.log('Mapping bulundu:', targetRgbString, '->', originalRgbString);
    } else {
      // Eğer mapping yoksa, bu orijinal bir renk demektir
      originalTargetRgb = targetRgb;
      console.log('Orijinal renk (mapping yok):', targetRgbString);
    }

    console.log('ColorReplacements durumu:', colorReplacements);
    console.log('Aranan renk:', targetRgbString);
    console.log('Bulunan orijinal:', originalTargetRgb);

    for (let i = 0; i < originalData.data.length; i += 4) {
      const r = originalData.data[i];
      const g = originalData.data[i + 1];
      const b = originalData.data[i + 2];
      const a = originalData.data[i + 3];

      let shouldShow = false;
      let displayR = targetRgb.r, displayG = targetRgb.g, displayB = targetRgb.b;

      // Orijinal renk ile karşılaştır
      const distance = Math.sqrt(
        Math.pow(r - originalTargetRgb.r, 2) +
        Math.pow(g - originalTargetRgb.g, 2) +
        Math.pow(b - originalTargetRgb.b, 2)
      );

      if (a === 255 && distance < colorDistanceThreshold) {
        shouldShow = true;
        // Yeni renk tonunda göster ama orijinal varyasyonu koru
        displayR = Math.min(255, Math.max(0, targetRgb.r + (r - originalTargetRgb.r) * 0.3));
        displayG = Math.min(255, Math.max(0, targetRgb.g + (g - originalTargetRgb.g) * 0.3));
        displayB = Math.min(255, Math.max(0, targetRgb.b + (b - originalTargetRgb.b) * 0.3));
      }

      // Eşleştirilen renkler kontrolü (mevcut sistem)
      Object.entries(colorMappings).forEach(([sourceHex, targetRgbString2]) => {
        if (targetRgbString2 === targetRgbString) {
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
            displayR = targetRgb.r;
            displayG = targetRgb.g;
            displayB = targetRgb.b;
          }
        }
      });

      if (shouldShow) {
        processedData.data[i] = Math.round(displayR);
        processedData.data[i + 1] = Math.round(displayG);
        processedData.data[i + 2] = Math.round(displayB);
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
    
    // 🎯 En koyu rengi bul, ona göre arka plan belirle
    let minBrightness = 255;
    targetColors.forEach(rgbString => {
      const rgb = parseRgb(rgbString);
      const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
      if (brightness < minBrightness) minBrightness = brightness;
    });
    const backgroundColor = minBrightness > 128 ? '#000000' : '#FFFFFF';
    
    // Canvas'ı arka plan rengiyle doldur
    combinedCtx.fillStyle = backgroundColor;
    combinedCtx.fillRect(0, 0, width, height);
    
    const originalData = sourceCtx.getImageData(0, 0, width, height);
    const combinedData = combinedCtx.createImageData(width, height);
    const colorDistanceThreshold = 70; // Quantization için yüksek threshold

    // 🎯 Hedef renkleri RGB'ye çevir ve orijinal renklerini bul
    const targetColorMappings = targetColors.map(targetRgbString => {
      const targetRgb = parseRgb(targetRgbString);
      
      // Eğer bu renk değiştirilmişse, orijinal rengini bul
      const originalRgbString = colorReplacements[targetRgbString];
      const originalRgb = originalRgbString ? parseRgb(originalRgbString) : targetRgb;
      
      return {
        target: targetRgb,
        original: originalRgb
      };
    });

    console.log('🎨 displayCombinedColors:', { 
      targetColors, 
      colorReplacements, 
      mappings: targetColorMappings 
    });

    for (let i = 0; i < originalData.data.length; i += 4) {
      const r = originalData.data[i];
      const g = originalData.data[i + 1];
      const b = originalData.data[i + 2];
      const a = originalData.data[i + 3];

      let shouldShow = false;
      let displayR = r, displayG = g, displayB = b;

      // Her hedef renk için kontrol et
      for (const mapping of targetColorMappings) {
        const distance = Math.sqrt(
          Math.pow(r - mapping.original.r, 2) +
          Math.pow(g - mapping.original.g, 2) +
          Math.pow(b - mapping.original.b, 2)
        );

        if (a === 255 && distance < colorDistanceThreshold) {
          shouldShow = true;
          // Hedef renge göre göster (ufak varyasyonları koru)
          displayR = Math.min(255, Math.max(0, mapping.target.r + (r - mapping.original.r) * 0.3));
          displayG = Math.min(255, Math.max(0, mapping.target.g + (g - mapping.original.g) * 0.3));
          displayB = Math.min(255, Math.max(0, mapping.target.b + (b - mapping.original.b) * 0.3));
          break;
        }
      }

      if (shouldShow) {
        combinedData.data[i] = Math.round(displayR);
        combinedData.data[i + 1] = Math.round(displayG);
        combinedData.data[i + 2] = Math.round(displayB);
        combinedData.data[i + 3] = a;
      } else {
        combinedData.data[i] = 0;
        combinedData.data[i + 1] = 0;
        combinedData.data[i + 2] = 0;
        combinedData.data[i + 3] = 0;
      }
    }

    combinedCtx.putImageData(combinedData, 0, 0);
  };

  const handleColorSelect = (rgb: string) => {
    const color = parseRgb(rgb);
    setSelectedColorForPattern(rgb);
    displayColorPattern(color);
  };

  const handleMultiColorSelect = (resultId: string) => {
    setSelectedResultIds(prev => {
      const newSelected = prev.includes(resultId) 
        ? prev.filter(id => id !== resultId)
        : [...prev, resultId];
      
      // RGB'leri al
      const rgbColors = newSelected
        .map(id => colorResults.find(r => r.id === id)?.rgb)
        .filter(Boolean) as string[];
      
      setSelectedColors(rgbColors);
      
      if (newSelected.length > 0) {
        displayCombinedColors(rgbColors);
        
        // 🎯 Eğer sadece 1 renk seçiliyse, o rengi "Seçili Renk Deseni" olarak da göster
        if (newSelected.length === 1 && rgbColors.length === 1) {
          setSelectedColorForPattern(rgbColors[0]);
          displayColorPattern(parseRgb(rgbColors[0]));
        }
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
        setSelectedResultIds([]);
        setSelectedColors([]);
        setColorMappings({});
        setColorReplacements({});
        setOriginalColorMap({});
        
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

    // 🎯 Maksimum renk sayısını belirle
    // Eğer maxColors = 0 veya boşsa → Otomatik (tüm renkleri işle)
    // Eğer maxColors > 0 ise → Kullanıcının belirlediği sayıyı kullan
    const effectiveMaxColors = maxColors > 0 ? maxColors : colors.length;
    const colorsToProcess = colors.slice(0, effectiveMaxColors);
    
    console.log('🎨 calculateAllColors:', { 
      totalColors: colors.length, 
      maxColors, 
      effectiveMaxColors, 
      colorsToProcess: colorsToProcess.length 
    });

    colorsToProcess.forEach((color) => {
      const targetRgb = parseRgb(color.rgb);
      let patternPixelCount = 0;
      const colorDistanceThreshold = 70; // 🎯 Quantization nedeniyle yüksek threshold (100 quantization için)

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
        id: `color_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,  // Benzersiz ID
        rgb: color.rgb,
        hex: hex,
        pantoneCode: '', // Başlangıçta boş, kullanıcı girecek
        cmykDetail: rgbToCmyk(r, g, b),
        patternArea: patternArea,
        paintAmount: paintAmount
      });
    });

    setColorResults(results);
    
    // Orijinal renkleri kaydet (ilk hesaplama)
    const originalColors: {[key: string]: string} = {};
    results.forEach(result => {
      originalColors[result.hex] = result.rgb;
    });
    setOriginalColorMap(originalColors);
  };

  const exportToCSV = () => {
    const csvContent = [
      ['Pantone Kodu', 'CMYK Detayı', 'Hex Kodu', 'Özel Kod', 'Desen Alanı (mm²)', 'Boya Miktarı (gr)'],
      ...colorResults.map((result) => [
        customPantoneCodes[result.id] || result.pantoneCode || '',
        cmykDetails[result.hex] || result.cmykDetail || '',
        result.hex,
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
        pantoneCode: customPantoneCodes[result.id] || result.pantoneCode || '',
        cmykDetail: cmykDetails[result.hex] || result.cmykDetail || '',
        hexCode: result.hex,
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
              <th>Pantone Kodu</th>
              <th>Renk Önizleme</th>
              <th>CMYK Detayı</th>
              <th>Özel Kod</th>
              <th>Desen Alanı (mm²)</th>
              <th>Boya Miktarı (gr)</th>
            </tr>
            ${colorResults.map(result => `
              <tr>
                <td><strong>${customPantoneCodes[result.id] || result.pantoneCode || '-'}</strong></td>
                <td style="background-color: ${result.hex};">${result.hex}</td>
                <td>${cmykDetails[result.hex] || result.cmykDetail || '-'}</td>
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
    if (newColorName && newColorPantone && newColorHex) {
      // Hex'ten CMYK otomatik hesapla
      let cmykValue = newColorCmyk;
      if (!cmykValue && newColorHex) {
        const hexR = parseInt(newColorHex.slice(1, 3), 16);
        const hexG = parseInt(newColorHex.slice(3, 5), 16);
        const hexB = parseInt(newColorHex.slice(5, 7), 16);
        cmykValue = rgbToCmyk(hexR, hexG, hexB);
      }
      
      const newColor = {
        id: Date.now(),
        name: newColorName,
        pantone: newColorPantone,
        hex: newColorHex,
        cmyk: cmykValue
      };
      setColorCatalog(prev => [...prev, newColor]);
      setNewColorName('');
      setNewColorPantone('');
      setNewColorHex('#000000');
      setNewColorCmyk('C:0 M:0 Y:0 K:100');
      setShowAddColorForm(false);
    }
  };

  const removeColorFromCatalog = (colorId: number) => {
    setColorCatalog(prev => prev.filter(color => color.id !== colorId));
  };

  const updateColorCatalogCmyk = (colorId: number, newCmyk: string) => {
    setColorCatalog(prev => prev.map(color => 
      color.id === colorId 
        ? { 
            ...color, 
            cmyk: newCmyk
          }
        : color
    ));
  };

  const updateColorCatalogHex = (colorId: number, newHex: string) => {
    setColorCatalog(prev => prev.map(color => 
      color.id === colorId 
        ? { ...color, hex: newHex }
        : color
    ));
  };

  const openQuickEdit = (resultId: string) => {
    const result = colorResults.find(r => r.id === resultId);
    if (result) {
      setQuickEditId(resultId);  // ID'yi kaydet
      setQuickEditPantone(customPantoneCodes[resultId] || result.pantoneCode || '');
      setQuickEditHex(result.hex);
    }
  };

  const applyQuickEdit = () => {
    if (quickEditId && quickEditPantone) {
      // 1. Önce kullanıcının kataloğunda ara
      let catalogMatch = colorCatalog.find(
        c => c.pantone.toLowerCase().trim() === quickEditPantone.toLowerCase().trim()
      );
      
      // 2. Katalogda yoksa global Pantone listesinde ara
      if (!catalogMatch) {
        const globalMatch = GLOBAL_PANTONE_COLORS.find(
          c => c.pantone.toLowerCase().trim() === quickEditPantone.toLowerCase().trim()
        );
        if (globalMatch) {
          // Global listeden catalog formatına çevir
          catalogMatch = {
            id: -1,
            name: globalMatch.pantone,
            pantone: globalMatch.pantone,
            hex: globalMatch.hex,
            cmyk: globalMatch.cmyk
          };
          console.log('🎯 applyQuickEdit: 🌍 Global Pantone listesinde bulundu');
        }
      } else {
        console.log('🎯 applyQuickEdit: 📚 Kullanıcı kataloğunda bulundu');
      }
      
      if (catalogMatch) {
        // Rengi uygula
        applyCatalogColorToResult(quickEditId, catalogMatch);
      } else {
        // Hiçbir yerde bulunamadı, sadece kodu kaydet
        console.log('🎯 applyQuickEdit: ❌ Bulunamadı, sadece kod kaydediliyor');
        updateResultPantone(quickEditId, quickEditPantone);
      }
      
      setQuickEditId(null);
      setQuickEditHex(null);
    }
  };

  const updateResultPantone = (resultId: string, newPantone: string) => {
    setCustomPantoneCodes(prev => ({
      ...prev,
      [resultId]: newPantone
    }));
    
    // colorResults'u güncelle
    setColorResults(prev => prev.map(result => 
      result.id === resultId 
        ? { 
            ...result, 
            pantoneCode: newPantone
          }
        : result
    ));
  };

  const removeColorFromResults = (resultId: string) => {
    const result = colorResults.find(r => r.id === resultId);
    if (!result) return;
    
    console.log('🗑️ removeColorFromResults:', { resultId, hex: result.hex });
    setColors(prev => prev.filter(color => color.rgb !== result.rgb));
    setColorResults(prev => prev.filter(r => r.id !== resultId));
    setSelectedResultIds(prev => prev.filter(id => id !== resultId));
    setSelectedColors(prev => prev.filter(color => color !== result.rgb));
  };

  const handleDragStart = (e: React.DragEvent, catalogColor: {id: number; name: string; pantone: string; hex: string; cmyk: string}) => {
    setDraggedCatalogColor(catalogColor);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragOver = (e: React.DragEvent, resultHex: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setDragOverResultHex(resultHex);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverResultHex(null);
  };

  const handleDrop = (e: React.DragEvent, resultId: string) => {
    e.preventDefault();
    setDragOverResultHex(null);
    
    if (draggedCatalogColor) {
      applyCatalogColorToResult(resultId, draggedCatalogColor);
      setDraggedCatalogColor(null);
    }
  };

  const applyCatalogColorToResult = (resultId: string, catalogColor: {id: number; name: string; pantone: string; hex: string; cmyk: string}) => {
    console.log('🎨 applyCatalogColorToResult:', { resultId, catalogColor });
    
    // Katalog renginin Pantone ve CMYK değerlerini al
    const catalogPantone = catalogColor.pantone;
    const catalogCmyk = catalogColor.cmyk;
    const catalogHex = catalogColor.hex;
    
    // CMYK'den RGB'ye dönüştür
    const cmykValues = parseCmyk(catalogCmyk);
    const newRgb = cmykToRgb(cmykValues);
    const newRgbString = `rgb(${newRgb.r},${newRgb.g},${newRgb.b})`;
    
    // Eski result'ı bul
    const oldResult = colorResults.find(r => r.id === resultId);
    if (!oldResult) {
      console.error('❌ Result bulunamadı:', resultId);
      return;
    }
    const oldRgbString = oldResult.rgb;
    const resultHex = oldResult.hex;
    
    // Orijinal RGB değerini al - önce mevcut mapping'den, sonra originalColorMap'den, en son oldRgbString'den
    let originalRgbString = null;
    
    // Eğer bu renk daha önce değiştirilmişse, mevcut replacement'tan orijinal rengi al
    if (oldRgbString && colorReplacements[oldRgbString]) {
      originalRgbString = colorReplacements[oldRgbString];
      console.log('Mevcut mapping\'den orijinal bulundu:', oldRgbString, '->', originalRgbString);
    } else {
      // İlk değişiklik ise originalColorMap'den al
      originalRgbString = originalColorMap[resultHex] || oldRgbString;
      console.log('OriginalColorMap\'den alındı:', resultHex, '->', originalRgbString);
    }

    // colorResults'u güncelle - alan miktarını koru, sadece rengi değiştir
    setColorResults(prev => prev.map(result => 
      result.id === resultId 
        ? { 
            ...result, 
            pantoneCode: catalogPantone,
            cmykDetail: catalogCmyk,
            rgb: newRgbString,
            hex: catalogHex
          }
        : result
    ));

    // colors array'ini de güncelle
    setColors(prev => prev.map(color => 
      rgbToHex(color.rgb) === resultHex
        ? { ...color, rgb: newRgbString }
        : color
    ));

    // Renk değişikliği mapping'ini güncelle - orijinal rengi yeni renkle eşleştir
    if (originalRgbString) {
      setColorReplacements(prev => {
        // Eski mapping'i temizle (eğer bu renk daha önce değiştirilmişse)
        const newMappings = { ...prev };
        
        // Eski yeni rengi bul ve sil
        if (oldRgbString) {
          delete newMappings[oldRgbString];
        }
        
        // Yeni mapping'i ekle
        newMappings[newRgbString] = originalRgbString;
        
        console.log('Mapping güncellendi:', newMappings);
        return newMappings;
      });
    }

    // CMYK detayını güncelle
    setCmykDetails(prev => ({
      ...prev,
      [catalogHex]: catalogCmyk
    }));

    // Pantone kodunu ID bazlı güncelle (hex değişse bile kaybolmaz!)
    setCustomPantoneCodes(prev => ({
      ...prev,
      [resultId]: catalogPantone
    }));
    console.log('✅ Pantone kodu güncellendi:', { resultId, catalogPantone });

    // Eğer bu renk şu anda seçili desen rengi ise, görüntüyü güncelle
    if (selectedColorForPattern && rgbToHex(selectedColorForPattern) === resultHex) {
      setSelectedColorForPattern(newRgbString);
      displayColorPattern(parseRgb(newRgbString));
    }

    // Eğer bu result seçili renkler arasındaysa, kombinasyon görüntüsünü güncelle
    if (selectedResultIds.includes(resultId)) {
      const updatedSelectedColors = selectedResultIds
        .map(id => colorResults.find(r => r.id === id)?.rgb)
        .filter(Boolean) as string[];
      
      // resultId'nin RGB'si henüz colorResults'ta güncellenmedi, manuel ekle
      const updatedWithNewColor = updatedSelectedColors.map(rgb => 
        rgbToHex(rgb) === resultHex ? newRgbString : rgb
      );
      
      setSelectedColors(updatedWithNewColor);
      displayCombinedColors(updatedWithNewColor);
    }
  };

  const mergeColors = (targetId: string, sourceId: string) => {
    console.log('🔀 mergeColors çağrıldı:', { targetId, sourceId });
    
    const sourceResult = colorResults.find(r => r.id === sourceId);
    const targetResult = colorResults.find(r => r.id === targetId);
    
    if (!sourceResult || !targetResult) {
      console.error('❌ mergeColors: Result bulunamadı', { sourceId, targetId });
      return;
    }
    
    const sourceRgb = sourceResult.rgb;
    const targetRgb = targetResult.rgb;
    const sourceHex = sourceResult.hex;
    const targetHex = targetResult.hex;
    
    // Renk eşleştirmesini kaydet
    setColorMappings(prev => ({
      ...prev,
      [sourceHex]: targetRgb
    }));
    
    // Kaynak rengin alanını hedef renge ekle
    setColorResults(prev => {
      const updated = prev.map(result => {
        if (result.id === targetId) {
          return {
            ...result,
            patternArea: result.patternArea + sourceResult.patternArea,
            paintAmount: result.paintAmount + sourceResult.paintAmount
          };
        }
        return result;
      });
      
      // Kaynak satırı kaldır
      return updated.filter(r => r.id !== sourceId);
    });
    
    // Kaynak rengi colors'dan kaldır
    setColors(prev => prev.filter(color => color.rgb !== sourceRgb));
    
    // Seçili result ID'lerden kaynak ID'yi kaldır
    setSelectedResultIds(prev => prev.filter(id => id !== sourceId));
    setSelectedColors(prev => prev.filter(color => color !== sourceRgb));
    
    // Görüntüyü yenile - eğer hedef renk seçiliyse
    if (selectedColorForPattern === targetRgb) {
      const targetColor = parseRgb(targetRgb);
      displayColorPattern(targetColor);
    }
    
    console.log(`✅ ${sourceHex} satırı ${targetHex} satırına birleştirildi. Alan: ${sourceResult.patternArea.toFixed(2)}mm² eklendi.`);
  };

  return (
    <div className="bg-gradient-to-br from-slate-50 via-gray-50 to-blue-50 min-h-screen p-3 md:p-4">
      <div className="w-full max-w-[1600px] mx-auto bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-4 md:p-6">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl">
              <BgColorsOutlined className="text-xl text-white" />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Çok Renkli Desen Analizi
            </h1>
          </div>
          <p className="text-gray-600 text-sm md:text-base max-w-2xl mx-auto">
            Görseldeki her rengin alanını ve boya miktarını hassas şekilde hesaplayın
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 lg:gap-4">
          {/* Sol Panel: Ayarlar */}
          <div className="lg:col-span-1 flex flex-col">
            <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/30 shadow-lg p-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                  <SettingOutlined className="text-white text-base" />
                </div>
                <h2 className="text-lg font-bold text-gray-800">Ayarlar</h2>
              </div>
              
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleFileChange}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-4 py-3 rounded-xl font-semibold transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 mb-3"
              >
                <UploadOutlined className="text-base" />
                Görsel Yükle
              </button>
              {fileName && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-2 mb-3">
                  <div className="flex items-center gap-2">
                    <CheckOutlined className="text-green-600 text-xs" />
                    <p className="text-xs text-green-800 font-medium truncate">{fileName}</p>
                  </div>
                </div>
              )}

              <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-3 mb-3">
                <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <BarChartOutlined className="text-blue-600" />
                  Fiziksel Boyutlar
                </h3>
                
                <div className="space-y-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Resim Genişliği</label>
                    <div className="relative">
                      <input
                        type="number"
                        value={imageWidth}
                        onChange={(e) => setImageWidth(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white/70 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10"
                        placeholder="100"
                      />
                      <span className="absolute right-3 top-2 text-xs text-gray-500">mm</span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Resim Yüksekliği</label>
                    <div className="relative">
                      <input
                        type="number"
                        value={imageHeight}
                        onChange={(e) => setImageHeight(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white/70 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10"
                        placeholder="100"
                      />
                      <span className="absolute right-3 top-2 text-xs text-gray-500">mm</span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Ağırlık Katsayısı</label>
                    <div className="relative">
                      <input
                        type="number"
                        value={paintWeight}
                        onChange={(e) => setPaintWeight(Number(e.target.value))}
                        step="0.001"
                        className="w-full px-3 py-2 bg-white/70 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-14"
                        placeholder="0.002"
                      />
                      <span className="absolute right-3 top-2 text-xs text-gray-500">gr/mm²</span>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-gray-700">Maksimum Renk Sayısı</label>
                      <InfoCircleOutlined className="text-gray-400 text-xs cursor-help" title="0 = Otomatik tespit (tüm renkler), Sayı gir = O kadar renk" />
                    </div>
                    <input
                      type="number"
                      value={maxColors || ''}
                      onChange={(e) => {
                        const value = e.target.value === '' ? 0 : Number(e.target.value);
                        setMaxColors(value);
                        if (originalImage) {
                          setTimeout(analyzeAndDisplayColors, 100);
                        }
                      }}
                      min="0"
                      max="50"
                      className="w-full px-3 py-2 bg-white/70 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0 (Otomatik)"
                    />
                    <div className="text-[10px] text-gray-500 mt-1">
                      {colors.length > 0 && (
                        <span>
                          🎨 Tespit edilen: <span className="font-semibold text-blue-600">{colors.length} renk</span>
                          {maxColors > 0 && maxColors < colors.length && (
                            <span className="text-orange-600"> (İlk {maxColors} renk işlenecek)</span>
                          )}
                          {(maxColors === 0 || maxColors >= colors.length) && (
                            <span className="text-green-600"> (Tüm renkler işlenecek)</span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              
              <button
                onClick={calculateAllColors}
                disabled={!originalImage || colors.length === 0}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-500 text-white px-4 py-3 rounded-xl font-bold transition-all duration-200 shadow-md hover:shadow-lg disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <BarChartOutlined className="text-base" />
                Tüm Renkleri Hesapla
              </button>
            </div>
            
            <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/30 shadow-lg p-4 mt-3">
              <button
                onClick={() => setShowColorCatalog(!showColorCatalog)}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-4 py-3 rounded-xl font-bold transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              >
                <BgColorsOutlined className="text-base" />
                {showColorCatalog ? 'Katalogu Gizle' : 'Renk Katalogu'}
              </button>
              
              {showColorCatalog && (
                <div className="mt-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                  <div className="p-2 bg-gray-50 border-b">
                    <div className="flex justify-between items-center mb-1">
                      <h4 className="text-sm font-semibold text-gray-700">Standart Renkler</h4>
                      <div className="flex gap-1">
                        <button
                          onClick={() => setShowAddColorForm(!showAddColorForm)}
                          className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 flex items-center gap-1"
                        >
                          {showAddColorForm ? <CloseOutlined /> : <PlusOutlined />}
                          {showAddColorForm ? 'İptal' : 'Ekle'}
                        </button>
                        <button
                          onClick={() => {
                            sessionStorage.removeItem('colorCatalog');
                            sessionStorage.removeItem('customPantoneCodes');
                            setColorCatalog([
                              { id: 1, name: "Kırmızı", pantone: "PMS 186 C", hex: "#CE2029", cmyk: "C:0 M:84 Y:87 K:20" },
                              { id: 2, name: "Mavi", pantone: "PMS 286 C", hex: "#0033A0", cmyk: "C:100 M:67 Y:0 K:37" },
                              { id: 3, name: "Yeşil", pantone: "PMS 348 C", hex: "#00B04F", cmyk: "C:100 M:0 Y:55 K:31" },
                              { id: 4, name: "Sarı", pantone: "PMS 109 C", hex: "#FFD100", cmyk: "C:0 M:18 Y:100 K:0" },
                              { id: 5, name: "Turuncu", pantone: "PMS 021 C", hex: "#FF6900", cmyk: "C:0 M:59 Y:100 K:0" },
                              { id: 6, name: "Mor", pantone: "PMS 2685 C", hex: "#663399", cmyk: "C:33 M:67 Y:0 K:40" },
                              { id: 7, name: "Siyah", pantone: "Process Black C", hex: "#000000", cmyk: "C:0 M:0 Y:0 K:100" },
                              { id: 8, name: "Beyaz", pantone: "White", hex: "#FFFFFF", cmyk: "C:0 M:0 Y:0 K:0" }
                            ]);
                            setCustomPantoneCodes({});
                          }}
                          className="text-xs bg-gray-500 text-white px-2 py-1 rounded hover:bg-gray-600"
                          title="Kataloğu varsayılana sıfırla"
                        >
                          <RedoOutlined />
                        </button>
                      </div>
                    </div>
                    <div className="text-[10px] text-gray-500 bg-orange-50 p-1.5 rounded border border-orange-200 flex items-center gap-1">
                      <DragOutlined className="text-orange-600" />
                      Renk karelerini sürükleyip tabloya bırakın
                    </div>
                  </div>
                  
                  {showAddColorForm && (
                    <div className="p-3 border-b bg-gradient-to-r from-purple-50 to-pink-50 space-y-3">
                      <div className="text-xs font-semibold text-purple-900 mb-2">🎨 Yeni Renk Ekle</div>
                      
                      <div>
                        <label className="text-xs font-medium text-gray-700 block mb-1">Renk Adı *</label>
                        <input
                          type="text"
                          value={newColorName}
                          onChange={(e) => setNewColorName(e.target.value)}
                          placeholder="Örn: Koyu Mavi"
                          className="w-full px-2 py-1.5 text-sm border-2 border-purple-200 rounded-lg focus:border-purple-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-700 block mb-1">Pantone/PMS Kodu *</label>
                        <input
                          type="text"
                          value={newColorPantone}
                          onChange={(e) => setNewColorPantone(e.target.value)}
                          onBlur={(e) => {
                            const pantoneValue = e.target.value.trim();
                            if (pantoneValue) {
                              // 1. Önce kullanıcının kataloğunda ara
                              let existingColor = colorCatalog.find(
                                c => c.pantone.toLowerCase() === pantoneValue.toLowerCase()
                              );
                              
                              // 2. Katalogda yoksa global Pantone listesinde ara
                              if (!existingColor) {
                                const globalMatch = GLOBAL_PANTONE_COLORS.find(
                                  c => c.pantone.toLowerCase() === pantoneValue.toLowerCase()
                                );
                                if (globalMatch) {
                                  // Global listeden bulundu
                                  setNewColorHex(globalMatch.hex);
                                  setNewColorCmyk(globalMatch.cmyk);
                                  console.log('🌍 Global Pantone listesinde bulundu:', globalMatch);
                                  return;
                                }
                              }
                              
                              if (existingColor) {
                                // Katalogda bulundu
                                setNewColorHex(existingColor.hex);
                                setNewColorCmyk(existingColor.cmyk);
                                console.log('📚 Kullanıcı kataloğunda bulundu:', existingColor);
                              }
                            }
                          }}
                          placeholder="PMS 186 C"
                          className="w-full px-2 py-1.5 text-sm border-2 border-orange-200 rounded-lg focus:border-orange-400 focus:outline-none font-semibold bg-orange-50"
                        />
                        <div className="text-[10px] text-gray-500 mt-1">
                          Ana renk tanımlayıcı {newColorPantone && (() => {
                            const inCatalog = colorCatalog.find(c => c.pantone.toLowerCase() === newColorPantone.toLowerCase());
                            const inGlobal = GLOBAL_PANTONE_COLORS.find(c => c.pantone.toLowerCase() === newColorPantone.toLowerCase());
                            if (inCatalog) return <span className="text-green-600 font-semibold">✓ Katalogda mevcut</span>;
                            if (inGlobal) return <span className="text-blue-600 font-semibold">✓ Standart Pantone kodu</span>;
                            return null;
                          })()}
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-700 block mb-1">Renk Seçici *</label>
                        <input
                          type="color"
                          value={newColorHex}
                          onChange={(e) => {
                            setNewColorHex(e.target.value);
                            // Hex değeri değiştiğinde CMYK'yi otomatik hesapla
                            if (e.target.value) {
                              const hexR = parseInt(e.target.value.slice(1, 3), 16);
                              const hexG = parseInt(e.target.value.slice(3, 5), 16);
                              const hexB = parseInt(e.target.value.slice(5, 7), 16);
                              setNewColorCmyk(rgbToCmyk(hexR, hexG, hexB));
                            }
                          }}
                          className="w-full h-10 border-2 border-gray-300 rounded-lg cursor-pointer"
                        />
                        <div className="text-[10px] text-gray-500 mt-1">Hex: {newColorHex || '#000000'}</div>
                      </div>

                      <div className="bg-blue-50 p-2 rounded border border-blue-200">
                        <label className="text-xs font-medium text-blue-900 block mb-1">ℹ️ CMYK Bilgisi (Otomatik)</label>
                        <div className="font-mono text-xs text-gray-700 bg-white px-2 py-1.5 rounded border">
                          {newColorCmyk || 'Renk seçildikçe otomatik hesaplanacak'}
                        </div>
                        <div className="text-[10px] text-gray-600 mt-1">Sadece bilgi amaçlı</div>
                      </div>

                      <button
                        onClick={addNewColor}
                        disabled={!newColorName || !newColorPantone || !newColorHex}
                        className="w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:from-green-600 hover:to-emerald-600 disabled:from-gray-400 disabled:to-gray-400 shadow-md transition-all"
                      >
                        ✓ Kataloğa Ekle
                      </button>
                    </div>
                  )}
                  
                  {colorCatalog.map((color) => (
                    <div key={color.id} className="p-2 border-b border-gray-100 hover:bg-gray-50">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-6 h-6 rounded border border-gray-300 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
                          style={{ backgroundColor: color.hex }}
                          draggable
                          onDragStart={(e) => handleDragStart(e, color)}
                          title={`${color.name} rengini sürükleyip sonuç tablosuna bırakın`}
                        />
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-700">{color.name}</div>
                          <div className="text-xs text-gray-500">{color.pantone}</div>
                          <div className="text-xs font-mono text-gray-500">{color.hex}</div>
                          {color.cmyk && (
                            <div className="text-xs font-mono text-blue-600 bg-blue-50 px-1 rounded mt-1">
                              {color.cmyk}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col space-y-1">
                          <button
                            onClick={() => setEditingColorId(editingColorId === color.id ? null : color.id)}
                            className="text-blue-500 hover:text-blue-700 text-xs px-1 py-0.5 border border-blue-300 rounded"
                            title="Pantone ve Renk düzenle"
                          >
                            ✎
                          </button>
                          <button
                            onClick={() => removeColorFromCatalog(color.id)}
                            className="text-red-500 hover:text-red-700 text-xs px-1 py-0.5 border border-red-300 rounded"
                            title="Sil"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                      
                      {editingColorId === color.id && (
                        <div className="mt-2 pt-2 border-t border-gray-200 bg-gradient-to-r from-yellow-50 to-orange-50 p-3 rounded space-y-3">
                          <div className="text-xs font-semibold text-orange-900 mb-1">✏️ Renk Düzenle</div>
                          
                          <div>
                            <label className="text-xs font-medium text-gray-700 block mb-1">Pantone/PMS Kodu:</label>
                            <input
                              type="text"
                              value={color.pantone || ''}
                              onChange={(e) => {
                                setColorCatalog(prev => prev.map(c => 
                                  c.id === color.id 
                                    ? { ...c, pantone: e.target.value }
                                    : c
                                ));
                              }}
                              placeholder="PMS 186 C"
                              className="w-full px-2 py-1.5 text-xs border-2 border-orange-200 rounded-lg font-semibold bg-orange-50 focus:border-orange-400 focus:outline-none"
                            />
                            <div className="text-[10px] text-gray-500 mt-0.5">Ana renk tanımlayıcı</div>
                          </div>

                          <div>
                            <label className="text-xs font-medium text-gray-700 block mb-1">Hex Renk:</label>
                            <input
                              type="color"
                              value={color.hex}
                              onChange={(e) => {
                                updateColorCatalogHex(color.id, e.target.value);
                                // Hex değiştiğinde CMYK'yi otomatik güncelle
                                const hexR = parseInt(e.target.value.slice(1, 3), 16);
                                const hexG = parseInt(e.target.value.slice(3, 5), 16);
                                const hexB = parseInt(e.target.value.slice(5, 7), 16);
                                updateColorCatalogCmyk(color.id, rgbToCmyk(hexR, hexG, hexB));
                              }}
                              className="w-full h-8 border-2 border-gray-300 rounded-lg cursor-pointer"
                            />
                            <div className="text-[10px] text-gray-500 mt-0.5">{color.hex}</div>
                          </div>

                          <div className="bg-blue-50 p-2 rounded border border-blue-200">
                            <label className="text-xs font-medium text-blue-900 block mb-1">ℹ️ CMYK Bilgisi (Otomatik):</label>
                            <div className="font-mono text-xs text-gray-700 bg-white px-2 py-1 rounded border">
                              {color.cmyk || 'C:0 M:0 Y:0 K:0'}
                            </div>
                            <div className="text-[10px] text-gray-600 mt-1">Renk seçici değiştiğinde otomatik güncellenir</div>
                          </div>

                          <button
                            onClick={() => setEditingColorId(null)}
                            className="w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:from-green-600 hover:to-emerald-600 shadow-md"
                          >
                            ✓ Kaydet
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sağ Panel: Görseller ve Sonuçlar */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Orijinal Resim */}
              <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/30 shadow-lg p-3 group">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                    <PictureOutlined className="text-white text-sm" />
                  </div>
                  <h2 className="text-sm font-bold text-gray-800">Orijinal Resim</h2>
                </div>
                <div className="relative w-full h-48 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg overflow-hidden border-2 border-gray-200/50 group-hover:border-blue-200 transition-colors duration-300">
                  <canvas ref={originalCanvasRef} className="max-w-full max-h-full object-contain mx-auto" />
                  {!originalImage && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                      <PictureOutlined className="text-3xl mb-2" />
                      <p className="text-xs font-medium">Görsel yüklenecek</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Seçili Rengin Deseni */}
              <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/30 shadow-lg p-3 group">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                    <EyeOutlined className="text-white text-sm" />
                  </div>
                  <h2 className="text-sm font-bold text-gray-800">Seçili Renk Deseni</h2>
                </div>
                <div className="relative w-full h-48 bg-gray-200 rounded-lg overflow-hidden border-2 border-gray-200/50 group-hover:border-green-200 transition-colors duration-300">
                  <canvas ref={processedCanvasRef} className="max-w-full max-h-full object-contain mx-auto" />
                  {!selectedColorForPattern && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 p-3">
                      <EyeOutlined className="text-2xl mb-1" />
                      <p className="text-xs font-medium text-center">Tablodaki bir renge tıklayın</p>
                    </div>
                  )}
                  {selectedColorForPattern && (
                    <button
                      onClick={downloadPatternAsSVG}
                      className="absolute top-2 right-2 bg-blue-500 hover:bg-blue-600 text-white p-1.5 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-200"
                      title="Deseni SVG olarak indir"
                    >
                      <DownloadOutlined className="text-xs" />
                    </button>
                  )}
                </div>
              </div>
              {/* Birleştirilmiş Renkler */}
              <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/30 shadow-lg p-3 group">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                      <BgColorsOutlined className="text-white text-sm" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-gray-800">Birleşik Renkler</h2>
                      {selectedColors.length > 0 && (
                        <span className="text-xs text-purple-600 font-medium">({selectedColors.length} renk)</span>
                      )}
                    </div>
                  </div>
                  
                  {colorResults.length > 0 && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          const allResultIds = colorResults.map(result => result.id);
                          const allColors = colorResults.map(result => result.rgb);
                          setSelectedResultIds(allResultIds);
                          setSelectedColors(allColors);
                          displayCombinedColors(allColors);
                        }}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded text-[10px] font-semibold transition-colors"
                        title="Tüm renkleri seç"
                      >
                        Tümü
                      </button>
                      {selectedColors.length > 0 && (
                        <button
                          onClick={() => {
                            setSelectedResultIds([]);
                            setSelectedColors([]);
                            const combinedCanvas = combinedCanvasRef.current;
                            if (combinedCanvas) {
                              const ctx = combinedCanvas.getContext('2d');
                              if (ctx) {
                                ctx.clearRect(0, 0, combinedCanvas.width, combinedCanvas.height);
                              }
                            }
                          }}
                          className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-[10px] font-semibold transition-colors"
                          title="Tüm seçimleri temizle"
                        >
                          Temizle
                        </button>
                      )}
                    </div>
                  )}
                </div>
                
                <div className="relative w-full h-48 bg-gray-200 rounded-lg overflow-hidden border-2 border-gray-200/50 group-hover:border-purple-200 transition-colors duration-300">
                  <canvas ref={combinedCanvasRef} className="max-w-full max-h-full object-contain mx-auto" />
                  {selectedColors.length === 0 && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 p-3">
                      <CheckOutlined className="text-2xl mb-1" />
                      <p className="text-xs font-medium text-center">Kutucukları işaretleyin</p>
                    </div>
                  )}
                  {selectedColors.length > 0 && (
                    <button
                      onClick={downloadCombinedAsSVG}
                      className="absolute top-2 right-2 bg-green-500 hover:bg-green-600 text-white p-1.5 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-200"
                      title="Birleştirilmiş deseni SVG olarak indir"
                    >
                      <DownloadOutlined className="text-xs" />
                    </button>
                  )}
                </div>
                
                {selectedColors.length > 0 && (
                  <div className="mt-2">
                    <h3 className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                      <BgColorsOutlined className="text-purple-500 text-xs" />
                      Seçili Palet:
                    </h3>
                    <div className="grid grid-cols-6 gap-1">
                      {selectedColors.slice(0, 12).map((color, index) => (
                        <div
                          key={index}
                          className="aspect-square rounded-lg border border-white shadow-sm hover:scale-105 transition-all duration-150"
                          style={{ backgroundColor: color }}
                          title={`${rgbToHex(color)}`}
                        />
                      ))}
                    </div>
                    {selectedColors.length > 12 && (
                      <p className="text-[10px] text-gray-500 mt-1">+{selectedColors.length - 12} renk daha</p>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/30 shadow-lg p-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-green-500 rounded-lg flex items-center justify-center">
                  <BarChartOutlined className="text-white text-base" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">Hesaplama Sonuçları</h2>
                  <p className="text-xs text-gray-600">Renk analizleri ve boya hesaplamaları</p>
                </div>
              </div>
              
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-3 mb-4">
                <div className="flex items-start gap-2">
                  <div className="w-5 h-5 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <InfoCircleOutlined className="text-white text-xs" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-blue-900 mb-1">Renk Değiştirme Yöntemleri:</h3>
                    <ul className="text-[10px] text-blue-800 space-y-0.5">
                      <li className="flex items-center gap-1">
                        <DragOutlined className="text-blue-600" />
                        Sol katalogdan renk sürükleyip tabloya bırakın
                      </li>
                      <li className="flex items-center gap-1">
                        <EditOutlined className="text-blue-600" />
                        Pantone hücresine tıklayarak manuel düzenleyin
                      </li>
                      <li className="flex items-center gap-1">
                        <CheckOutlined className="text-blue-600" />
                        &ldquo;Hedef rengi seçin&rdquo; dropdown&apos;ından seçin
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
              {colorResults.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-gradient-to-r from-gray-200 to-gray-300 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <BarChartOutlined className="text-2xl text-gray-400" />
                  </div>
                  <h3 className="text-base font-bold text-gray-700 mb-1">Henüz Analiz Yapılmadı</h3>
                  <p className="text-xs text-gray-500 max-w-md mx-auto">
                    Görsel yükleyip &ldquo;Tüm Renkleri Hesapla&rdquo; butonuna tıklayın
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto -mx-4 px-4">
                  <div className="bg-white/90 rounded-lg shadow-md border border-gray-200/50 min-w-[800px]">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-gradient-to-r from-slate-50 to-gray-50 border-b border-gray-200">
                          <th className="px-3 py-2 text-left font-bold text-gray-800">
                            <div className="flex items-center gap-1">
                              <FileTextOutlined className="text-orange-500 text-sm" />
                              Pantone
                            </div>
                          </th>
                          <th className="px-3 py-2 text-left font-bold text-gray-800">
                            <div className="flex items-center gap-1">
                              <EyeOutlined className="text-purple-500 text-sm" />
                              Renk
                            </div>
                          </th>
                          <th className="px-3 py-2 text-left font-bold text-gray-800">
                            <div className="flex items-center gap-1">
                              <EditOutlined className="text-green-500 text-sm" />
                              Özel
                            </div>
                          </th>
                          <th className="px-3 py-2 text-left font-bold text-gray-800">
                            <div className="flex items-center gap-1">
                              <span className="text-blue-600">📐</span>
                              Alan
                            </div>
                          </th>
                          <th className="px-3 py-2 text-left font-bold text-gray-800">
                            <div className="flex items-center gap-1">
                              <span className="text-emerald-600">⚖️</span>
                              Boya
                            </div>
                          </th>
                          <th className="px-3 py-2 text-left font-bold text-gray-800">
                            <div className="flex items-center gap-1">
                              <SettingOutlined className="text-gray-600 text-sm" />
                              İşlem
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {colorResults.map((result, index) => (
                          <tr 
                            key={result.id} 
                            className={`border-b border-gray-100 hover:bg-gradient-to-r hover:from-gray-50 hover:to-blue-50/50 transition-all duration-200 ${
                              selectedColorForPattern === result.rgb ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 shadow-md' : ''
                            } ${
                              dragOverResultHex === result.hex ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300 shadow-lg scale-[1.02] transform' : ''
                            }`}
                            onDragOver={(e) => handleDragOver(e, result.hex)}
                            onDragLeave={handleDragLeave}
                            onDrop={(e) => handleDrop(e, result.id)}
                          >
                          <td className="px-2 py-2">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={customPantoneCodes[result.id] || result.pantoneCode}
                                  onChange={(e) => {
                                    setCustomPantoneCodes(prev => ({
                                      ...prev,
                                      [result.id]: e.target.value
                                    }));
                                  }}
                                  onBlur={(e) => {
                                    const pantoneValue = e.target.value.trim();
                                    if (pantoneValue) {
                                      // 1. Önce kullanıcının kataloğunda ara
                                      let catalogMatch = colorCatalog.find(
                                        c => c.pantone.toLowerCase().trim() === pantoneValue.toLowerCase()
                                      );
                                      
                                      // 2. Katalogda yoksa global Pantone listesinde ara
                                      if (!catalogMatch) {
                                        const globalMatch = GLOBAL_PANTONE_COLORS.find(
                                          c => c.pantone.toLowerCase().trim() === pantoneValue.toLowerCase()
                                        );
                                        if (globalMatch) {
                                          // Global listeden catalog formatına çevir
                                          catalogMatch = {
                                            id: -1,  // Geçici ID
                                            name: globalMatch.pantone,
                                            pantone: globalMatch.pantone,
                                            hex: globalMatch.hex,
                                            cmyk: globalMatch.cmyk
                                          };
                                          console.log('🌍 Global Pantone listesinde bulundu:', globalMatch);
                                        }
                                      } else {
                                        console.log('📚 Kullanıcı kataloğunda bulundu:', catalogMatch);
                                      }
                                      
                                      if (catalogMatch) {
                                        // Rengi uygula
                                        applyCatalogColorToResult(result.id, catalogMatch);
                                      } else {
                                        // Hiçbir yerde bulunamadı, sadece kodu kaydet
                                        console.log('❌ Ne katalogda ne de global listede bulunamadı, sadece kod kaydediliyor');
                                        updateResultPantone(result.id, pantoneValue);
                                      }
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  placeholder="PMS 186 C"
                                  className="w-full px-2 py-1.5 text-[11px] border border-orange-200 rounded bg-orange-50 hover:bg-orange-100 focus:bg-white focus:border-orange-400 focus:outline-none transition-colors font-semibold"
                                  title="Pantone kodu girin (katalogda varsa renk otomatik uygulanır)"
                                />
                                <button
                                  onClick={() => openQuickEdit(result.id)}
                                  className="text-orange-600 hover:text-orange-800 p-1 rounded border border-orange-300 hover:bg-orange-50 flex-shrink-0"
                                  title="Hızlı düzenle"
                                >
                                  <EditOutlined className="text-xs" />
                                </button>
                              </div>
                              <div 
                                className="text-[10px] text-gray-500 font-mono bg-gray-50 px-2 py-1 rounded border border-gray-200"
                                title="CMYK bilgisi - Sadece görüntüleme (RGB gibi). Renk değiştirmek için Pantone kodunu düzenleyin."
                              >
                                {cmykDetails[result.hex] || result.cmykDetail || 'CMYK: -'}
                              </div>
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
                                  style={{ backgroundColor: result.hex }}
                                  onClick={() => handleColorSelect(result.rgb)}
                                  title="Desen görünümü"
                                />
                                <div
                                  className={`w-4 h-4 rounded border ml-1 cursor-pointer ${
                                    selectedResultIds.includes(result.id)
                                      ? 'border-green-500 bg-green-100' 
                                      : 'border-gray-300'
                                  }`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMultiColorSelect(result.id);
                                  }}
                                  title="Birleştir"
                                >
                                  {selectedResultIds.includes(result.id) && (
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
                                  onClick={() => removeColorFromResults(result.id)}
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
                                    if (e.target.value.startsWith('catalog_')) {
                                      // Katalog rengini uygula
                                      const catalogColor = colorCatalog.find(c => c.id.toString() === e.target.value.replace('catalog_', ''));
                                      if (catalogColor) {
                                        console.log('📋 Select: catalogColor uygulanıyor, resultId:', result.id);
                                        applyCatalogColorToResult(result.id, catalogColor);
                                      }
                                    } else {
                                      // Mevcut rengi başka renge dönüştür
                                      console.log('📋 Select: merge yapılıyor, resultId:', result.id);
                                      mergeColors(e.target.value, result.id);
                                    }
                                    e.target.value = '';
                                  }
                                }}
                                className="text-xs px-2 py-1 border rounded bg-orange-50 border-orange-300 focus:border-orange-500"
                                title={`${result.hex} rengini değiştir`}
                              >
                                <option value="">Hedef rengi seçin</option>
                                <optgroup label="Katalog Renkleri">
                                  {colorCatalog.map(catalogColor => (
                                    <option key={`${result.hex}_catalog_${catalogColor.id}`} value={`catalog_${catalogColor.id}`}>
                                      📚 {catalogColor.name} ({catalogColor.hex})
                                    </option>
                                  ))}
                                </optgroup>
                                <optgroup label="Mevcut Renkler">
                                  {colorResults
                                    .filter(c => c.id !== result.id)
                                    .map(otherResult => (
                                      <option key={`${result.id}_to_${otherResult.id}`} value={otherResult.id}>
                                        {result.hex} → {otherResult.hex}
                                      </option>
                                    ))
                                  }
                                </optgroup>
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
              </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pantone Kodu Düzenleme Modal */}
      {quickEditHex && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-[450px]">
            <h3 className="text-lg font-semibold mb-4 text-gray-800">
              Pantone Kodu Düzenleme
            </h3>
            <div className="text-sm text-gray-600 mb-4 flex items-center gap-2">
              <span>Mevcut Renk:</span>
              <div className="w-6 h-6 rounded border-2 border-gray-300" style={{ backgroundColor: quickEditHex }}></div>
              <span className="font-mono bg-gray-100 px-2 py-1 rounded">{quickEditHex}</span>
            </div>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Pantone/PMS Kodu</label>
              <input
                type="text"
                value={quickEditPantone}
                onChange={(e) => setQuickEditPantone(e.target.value)}
                placeholder="PMS 186 C"
                className="w-full px-3 py-2.5 border-2 border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-orange-50 text-base font-semibold"
              />
              <div className="mt-2 text-xs text-gray-500">
                📝 Kataloğunuzda bulunan Pantone kodlarından birini girin, renk otomatik uygulanacak
              </div>
              <div className="mt-1 text-xs text-gray-400">
                Örnek: PMS 186 C, PMS 286 C, PMS 348 C
              </div>
            </div>

            <div className="mb-6 bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm font-semibold text-blue-900">ℹ️ CMYK Bilgisi (Sadece Görüntüleme):</span>
              </div>
              <div className="font-mono text-sm text-gray-700 bg-white px-3 py-2 rounded border">
                {cmykDetails[quickEditHex] || colorResults.find(r => r.hex === quickEditHex)?.cmykDetail || 'Belirtilmemiş'}
              </div>
              <div className="mt-2 text-xs text-gray-600">
                Bu CMYK değeri sadece bilgi amaçlıdır. Renk değişikliği için Pantone kodunu güncelleyin.
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
              <div className="text-xs text-yellow-800">
                💡 <strong>İpucu:</strong> Katalogdan sürükle-bırak yaparak da renk değiştirebilirsiniz.
              </div>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={applyQuickEdit}
                className="flex-1 bg-green-500 text-white px-4 py-2.5 rounded-lg hover:bg-green-600 transition-colors font-semibold shadow-md hover:shadow-lg"
              >
                ✓ Pantone Kodunu Uygula
              </button>
              <button
                onClick={() => {
                  setQuickEditId(null);
                  setQuickEditHex(null);
                }}
                className="flex-1 bg-gray-500 text-white px-4 py-2.5 rounded-lg hover:bg-gray-600 transition-colors font-semibold shadow-md hover:shadow-lg"
              >
                ✗ İptal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}