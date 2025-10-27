/**
 * Custom hook for SVG color analysis
 */

import { useState, useCallback } from 'react';
import { analyzeSVG } from '../utils/svgAnalyzer.js';

export function useSvgAnalysis() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState(null);

  const analyzeFile = useCallback(async (file, options = {}) => {
    if (!file) return;

    setIsAnalyzing(true);
    setError(null);
    setAnalysisResult(null);

    try {
      // Default options
      const defaultOptions = {
        width: 100,           // mm
        height: 100,          // mm
        coatingFactor: 1.0,   // Normal coating
        colorTolerance: 5,    // Color grouping tolerance
        maxColors: 0,         // Auto-detect optimal
        minColors: 2,         // Minimum colors
        rasterSize: 1000,     // Rasterization size
        costPerGram: 0.1      // Cost per gram
      };

      const finalOptions = { ...defaultOptions, ...options };
      
      // Perform analysis
      const result = await analyzeSVG(file, finalOptions);
      
      setAnalysisResult(result);
      return result;

    } catch (err) {
      console.error('SVG Analysis Error:', err);
      setError(err.message || 'Analysis failed');
      throw err;
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const analyzeCanvas = useCallback(async (canvas, options = {}) => {
    if (!canvas) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      // Quick analysis for canvas
      const { quickColorAnalysis } = await import('../utils/svgAnalyzer.js');
      const colors = quickColorAnalysis(canvas, options.maxColors || 5);
      
      const result = {
        colors,
        canvas,
        totalColors: colors.length,
        analysisType: 'quick'
      };
      
      setAnalysisResult(result);
      return result;

    } catch (err) {
      console.error('Canvas Analysis Error:', err);
      setError(err.message || 'Canvas analysis failed');
      throw err;
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const reset = useCallback(() => {
    setAnalysisResult(null);
    setError(null);
    setIsAnalyzing(false);
  }, []);

  return {
    isAnalyzing,
    analysisResult,
    error,
    analyzeFile,
    analyzeCanvas,
    reset
  };
}