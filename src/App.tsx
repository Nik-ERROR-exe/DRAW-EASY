import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { computeContainFit, computeExportScale } from './lib/gridMath';
import { renderGrid } from './lib/renderGrid';
import { generateExportBlob } from './lib/exportPng';
import type { GridConfig, ImageInfo } from './types';

const GRID_COLORS = [
  { name: 'Red', hex: '#E53935' },
  { name: 'Cyan', hex: '#00BCD4' },
  { name: 'Yellow', hex: '#FDD835' },
  { name: 'Green', hex: '#43A047' },
  { name: 'Orange', hex: '#FB8C00' },
] as const;

export default function App() {
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const [config, setConfig] = useState<GridConfig>({
    pageWidth: 210, pageHeight: 297, cellSize: 20, unit: 'mm',
    color: '#E53935', lineWidthMm: 0.5
  });
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportCapped, setExportCapped] = useState<boolean>(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const aspectRatio = useMemo(() => {
    return imageInfo ? imageInfo.naturalWidth / imageInfo.naturalHeight : config.pageWidth / config.pageHeight;
  }, [imageInfo, config.pageWidth, config.pageHeight]);

  const handleImageUpload = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    img.onload = () => {
      const naturalWidth = img.width;
      const naturalHeight = img.height;
      const newRatio = naturalWidth / naturalHeight;
      setImageInfo({ url, naturalWidth, naturalHeight, file });
      // Lock aspect ratio to new image
      setConfig((prev: GridConfig) => ({ 
        ...prev, 
        pageHeight: Number((prev.pageWidth / newRatio).toFixed(1)) 
      }));
    };
  }, []);

  const updateWidth = (w: number) => {
    setConfig((prev: GridConfig) => ({ ...prev, pageWidth: w, pageHeight: Number((w / aspectRatio).toFixed(1)) }));
  };

  const updateHeight = (h: number) => {
    setConfig((prev: GridConfig) => ({ ...prev, pageHeight: h, pageWidth: Number((h * aspectRatio).toFixed(1)) }));
  };

  const toggleUnit = () => {
    setConfig((prev: GridConfig) => {
        const factor = prev.unit === 'mm' ? 0.1 : 10;
        return {
            unit: prev.unit === 'mm' ? 'cm' : 'mm',
            pageWidth: Number((prev.pageWidth * factor).toFixed(1)),
            pageHeight: Number((prev.pageHeight * factor).toFixed(1)),
            cellSize: Number((prev.cellSize * factor).toFixed(1)),
            color: prev.color,
            lineWidthMm: prev.lineWidthMm
        };
    });
  };

  const drawPreview = useCallback(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    
    const container = canvasRef.current.parentElement!;
    const dpr = window.devicePixelRatio || 1;
    canvasRef.current.width = container.clientWidth * dpr;
    canvasRef.current.height = container.clientHeight * dpr;
    ctx.scale(dpr, dpr);

    const unitFactor = config.unit === 'cm' ? 10 : 1;
    const pageWmm = config.pageWidth * unitFactor;
    const pageHmm = config.pageHeight * unitFactor;
    const cellMm = config.cellSize * unitFactor;
    
    const fit = computeContainFit(pageWmm, pageHmm);
    
    const previewScale = container.clientWidth / pageWmm;
    
    let imgElement: HTMLImageElement | null = null;
    if (imageInfo) {
      imgElement = new Image();
      imgElement.src = imageInfo.url;
    }

    const draw = () => renderGrid(ctx, { ...fit, pageWmm, pageHmm, cellMm }, imgElement, config.color, config.lineWidthMm, previewScale);
    
    if (imgElement) imgElement.onload = draw;
    else draw();

  }, [config, imageInfo]);

  useEffect(drawPreview, [drawPreview]);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const observer = new ResizeObserver(drawPreview);
    observer.observe(el.parentElement!);
    return () => observer.disconnect();
  }, [drawPreview]);

  const handleExport = async () => {
    if (!imageInfo || !config) return;
    setIsExporting(true);
    setExportError(null);
    setExportCapped(false);
    try {
      const exportScale = computeExportScale(
        config.pageWidth * (config.unit === 'cm' ? 10 : 1), 
        config.pageHeight * (config.unit === 'cm' ? 10 : 1),
        imageInfo.naturalWidth,
        imageInfo.naturalHeight
      );
      setExportCapped(exportScale.capped);
      
      const blob = await generateExportBlob(
        imageInfo.file,
        exportScale,
        config.color,
        config.lineWidthMm,
        config
      );
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `grid-${config.pageWidth}x${config.pageHeight}${config.unit}-cell${config.cellSize}${config.unit}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      setExportError('Export failed: ' + (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-bg text-gray-200 p-4 md:p-8">
      <h1 className="text-4xl text-neon-magenta font-bold mb-8 text-center tracking-tighter">Draw Grid Overlay</h1>
      
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 bg-cyber-panel p-6 rounded-xl border border-cyber-border space-y-6">
          <div className="border-b border-cyber-border pb-4">
            <h2 className="text-neon-cyan font-bold mb-4">1. Upload Portrait</h2>
            <div 
              className="border-2 border-dashed border-cyber-border rounded-lg p-8 text-center cursor-pointer hover:border-neon-magenta transition"
              onClick={() => fileInputRef.current?.click()}
            >
              {imageInfo ? imageInfo.file.name : "Click to select or drag image"}
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e: React.ChangeEvent<HTMLInputElement>) => e.target.files?.[0] && handleImageUpload(e.target.files[0])} />
            </div>
            {imageInfo && <p className="text-xs mt-2 text-gray-400">{imageInfo.naturalWidth} x {imageInfo.naturalHeight}px (Aspect: {aspectRatio.toFixed(3)})</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-xs text-gray-400">Page Width ({config.unit})</label>
              <input type="number" value={config.pageWidth} onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateWidth(Number(e.target.value))} className="w-full bg-cyber-bg p-2 rounded border border-cyber-border" />
            </div>
            <div><label className="block text-xs text-gray-400">Page Height ({config.unit})</label>
              <input type="number" value={config.pageHeight} onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateHeight(Number(e.target.value))} className="w-full bg-cyber-bg p-2 rounded border border-cyber-border" />
            </div>
          </div>
          <p className="text-[10px] text-neon-cyan/80">Aspect ratio locked to image (W:H = {aspectRatio.toFixed(3)})</p>
          
          <div><label className="block text-xs text-gray-400">Cell Size ({config.unit}) <span className="text-[10px]">(square)</span></label>
            <input type="number" value={config.cellSize} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfig((prev: GridConfig) => ({...prev, cellSize: Number(e.target.value)}))} className="w-full bg-cyber-bg p-2 rounded border border-cyber-border" />
          </div>
          <button onClick={toggleUnit} className="w-full bg-cyber-border p-2 rounded hover:bg-neon-cyan/20">Toggle Unit: {config.unit === 'mm' ? 'cm' : 'mm'}</button>

          <div><label className="block text-xs text-gray-400 mb-2">Grid Color</label>
            <div className="flex gap-2">
              {GRID_COLORS.map(c => (
                <button key={c.hex} onClick={() => setConfig((prev: GridConfig) => ({...prev, color: c.hex}))} className={`w-8 h-8 rounded-full border-2 ${config.color === c.hex ? 'border-white ring-2 ring-neon-cyan' : 'border-transparent'}`} style={{backgroundColor: c.hex}} title={c.name} />
              ))}
            </div>
          </div>

          <div><label className="block text-xs text-gray-400">Line width: {config.lineWidthMm.toFixed(1)} mm</label>
            <input type="range" min={0.5} max={5.0} step={0.1} value={config.lineWidthMm} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfig((prev: GridConfig) => ({...prev, lineWidthMm: Number(e.target.value)}))} className="w-full" />
          </div>

          <button onClick={handleExport} disabled={!imageInfo || isExporting} className="w-full bg-neon-magenta text-white font-bold p-4 rounded hover:bg-magenta-600 disabled:opacity-50">
            {isExporting ? 'Exporting...' : 'Download PNG'}
          </button>
          {exportCapped && <p className="text-xs text-yellow-400 text-center">Export limited to browser canvas size</p>}
          {exportError && <p className="text-xs text-red-400 text-center">{exportError}</p>}
        </div>

        <div className="lg:col-span-8 bg-cyber-panel p-4 rounded-xl border border-cyber-border flex items-center justify-center">
            {/* Aspect-ratio locked container */}
            <div 
                className="w-full shadow-2xl overflow-hidden" 
                style={{ aspectRatio: `${config.pageWidth}/${config.pageHeight}` }}
            >
                <canvas ref={canvasRef} className="w-full h-full block" />
            </div>
        </div>
      </div>
    </div>
  );
}
