import React, { useState, useCallback, useEffect, useRef } from 'react';
import { computeCoverFit, computeExportScale } from './lib/gridMath';
import { renderGrid } from './lib/renderGrid';
import { generateExportBlob } from './lib/exportPng';
import type { GridConfig, ImageInfo, Unit } from './types';

const GRID_COLORS = [
  { name: 'Red', hex: '#E53935' },
  { name: 'Cyan', hex: '#00BCD4' },
  { name: 'Yellow', hex: '#FDD835' },
  { name: 'Green', hex: '#43A047' },
  { name: 'Orange', hex: '#FB8C00' },
] as const;

const DECIMAL_RE = /^\d*\.?\d*$/;

export default function App() {
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const imageElRef = useRef<HTMLImageElement | null>(null);

  // String states allow empty input / full backspace without auto-0
  const [pageWidthStr, setPageWidthStr] = useState<string>('210');
  const [pageHeightStr, setPageHeightStr] = useState<string>('297');
  const [cellSizeStr, setCellSizeStr] = useState<string>('20');

  const [unit, setUnit] = useState<Unit>('mm');
  const [color, setColor] = useState<string>('#E53935');
  const [lineWidthMm, setLineWidthMm] = useState<number>(0.5);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportCapped, setExportCapped] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pageWidth = parseFloat(pageWidthStr);
  const pageHeight = parseFloat(pageHeightStr);
  const cellSize = parseFloat(cellSizeStr);
  const isValid =
    Number.isFinite(pageWidth) &&
    pageWidth > 0 &&
    Number.isFinite(pageHeight) &&
    pageHeight > 0 &&
    Number.isFinite(cellSize) &&
    cellSize > 0;

  const unitFactor = unit === 'cm' ? 10 : 1;
  const pageWmm = isValid ? pageWidth * unitFactor : 210;
  const pageHmm = isValid ? pageHeight * unitFactor : 297;
  const cellMm = isValid ? cellSize * unitFactor : 20;

  const handleImageUpload = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imageElRef.current = img;
      setImageInfo({
        url,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        file,
      });

      // Sync height once on upload so initial state matches image aspect ratio
      const currentWidth = parseFloat(pageWidthStr);
      if (Number.isFinite(currentWidth) && currentWidth > 0) {
        const ratio = img.naturalHeight / img.naturalWidth;
        setPageHeightStr(Number((currentWidth * ratio).toFixed(2)).toString());
      }
    };
    img.src = url;
  }, [pageWidthStr]);

  const matchAspect = () => {
    if (!imageInfo) return;
    const w = parseFloat(pageWidthStr);
    if (!Number.isFinite(w) || w <= 0) return;
    const ratio = imageInfo.naturalHeight / imageInfo.naturalWidth;
    setPageHeightStr(Number((w * ratio).toFixed(2)).toString());
  };

  const toggleUnit = () => {
    const factor = unit === 'mm' ? 0.1 : 10;
    const nextUnit: Unit = unit === 'mm' ? 'cm' : 'mm';

    const w = parseFloat(pageWidthStr);
    const h = parseFloat(pageHeightStr);
    const c = parseFloat(cellSizeStr);

    if (Number.isFinite(w)) setPageWidthStr(Number((w * factor).toFixed(3)).toString());
    if (Number.isFinite(h)) setPageHeightStr(Number((h * factor).toFixed(3)).toString());
    if (Number.isFinite(c)) setCellSizeStr(Number((c * factor).toFixed(3)).toString());

    setUnit(nextUnit);
  };

  const drawPreview = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const container = canvas.parentElement;
    if (!container) return;

    const dpr = window.devicePixelRatio || 1;
    const cw = Math.max(1, container.clientWidth);
    const ch = Math.max(1, container.clientHeight);

    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!isValid) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      return;
    }

    const imgEl = imageElRef.current;
    const fit =
      imgEl && imgEl.complete && imgEl.naturalWidth > 0
        ? computeCoverFit(pageWmm, pageHmm, imgEl.naturalWidth, imgEl.naturalHeight)
        : { mmPerImgPx: 1, drawWmm: pageWmm, drawHmm: pageHmm, offXmm: 0, offYmm: 0 };

    // Container has exact page aspect ratio, so scale = cw / pageWmm = ch / pageHmm
    const previewScale = cw / pageWmm;

    renderGrid(
      ctx,
      { ...fit, pageWmm, pageHmm, cellMm },
      imgEl && imgEl.complete ? imgEl : null,
      color,
      lineWidthMm,
      previewScale
    );
  }, [isValid, pageWmm, pageHmm, cellMm, color, lineWidthMm]);

  useEffect(() => {
    drawPreview();
  }, [drawPreview, imageInfo]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || !el.parentElement) return;
    const observer = new ResizeObserver(() => drawPreview());
    observer.observe(el.parentElement);
    return () => observer.disconnect();
  }, [drawPreview]);

  const handleExport = async () => {
    if (!imageInfo || !isValid) return;
    setIsExporting(true);
    setExportError(null);
    setExportCapped(false);

    try {
      const exportScale = computeExportScale(
        pageWmm,
        pageHmm,
        imageInfo.naturalWidth,
        imageInfo.naturalHeight
      );
      setExportCapped(exportScale.capped);

      const configForExport: GridConfig = {
        pageWidth,
        pageHeight,
        cellSize,
        unit,
        color,
        lineWidthMm,
      };

      const blob = await generateExportBlob(
        imageInfo.file,
        exportScale,
        color,
        lineWidthMm,
        configForExport
      );

      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `grid-${pageWidth}x${pageHeight}${unit}-cell${cellSize}${unit}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      setExportError('Export failed: ' + (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  const safeAspect = isValid ? `${pageWmm} / ${pageHmm}` : '210 / 297';

  return (
    <div className="min-h-screen bg-cyber-bg text-gray-200 p-4 md:p-8">
      <h1 className="text-4xl text-neon-magenta font-bold mb-8 text-center tracking-tighter">
        Draw Grid Overlay
      </h1>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 bg-cyber-panel p-6 rounded-xl border border-cyber-border space-y-6">
          <div className="border-b border-cyber-border pb-4">
            <h2 className="text-neon-cyan font-bold mb-4">1. Upload Portrait</h2>
            <div
              className="border-2 border-dashed border-cyber-border rounded-lg p-8 text-center cursor-pointer hover:border-neon-magenta transition"
              onClick={() => fileInputRef.current?.click()}
            >
              {imageInfo ? imageInfo.file.name : 'Click to select or drag image'}
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageUpload(f);
                }}
              />
            </div>
            {imageInfo && (
              <p className="text-xs text-gray-400 mt-2">
                {imageInfo.naturalWidth} x {imageInfo.naturalHeight}px
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400">
                Page Width ({unit})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={pageWidthStr}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const v = e.target.value;
                  if (v === '' || DECIMAL_RE.test(v)) setPageWidthStr(v);
                }}
                className="w-full bg-cyber-bg p-2 rounded border border-cyber-border"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400">
                Page Height ({unit})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={pageHeightStr}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const v = e.target.value;
                  if (v === '' || DECIMAL_RE.test(v)) setPageHeightStr(v);
                }}
                className="w-full bg-cyber-bg p-2 rounded border border-cyber-border"
              />
            </div>
          </div>

          <button
            onClick={matchAspect}
            disabled={!imageInfo}
            className="w-full bg-cyber-border p-2 rounded hover:bg-neon-cyan/20 disabled:opacity-50 text-xs"
          >
            Match Image Aspect
          </button>

          <div>
            <label className="block text-xs text-gray-400">
              Cell Size ({unit}) <span className="text-[10px]">(square)</span>
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={cellSizeStr}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const v = e.target.value;
                if (v === '' || DECIMAL_RE.test(v)) setCellSizeStr(v);
              }}
              className="w-full bg-cyber-bg p-2 rounded border border-cyber-border"
            />
          </div>

          <button
            onClick={toggleUnit}
            className="w-full bg-cyber-border p-2 rounded hover:bg-neon-cyan/20"
          >
            Toggle Unit: {unit === 'mm' ? 'cm' : 'mm'}
          </button>

          <div>
            <label className="block text-xs text-gray-400 mb-2">Grid Color</label>
            <div className="flex gap-2">
              {GRID_COLORS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => setColor(c.hex)}
                  className={`w-8 h-8 rounded-full border-2 ${
                    color === c.hex
                      ? 'border-white ring-2 ring-neon-cyan'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400">
              Line width: {lineWidthMm.toFixed(1)} mm
            </label>
            <input
              type="range"
              min={0.5}
              max={5.0}
              step={0.1}
              value={lineWidthMm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setLineWidthMm(Number(e.target.value))
              }
              className="w-full"
            />
          </div>

          <button
            onClick={handleExport}
            disabled={!imageInfo || isExporting || !isValid}
            className="w-full bg-neon-magenta text-white font-bold p-4 rounded hover:bg-magenta-600 disabled:opacity-50"
          >
            {isExporting ? 'Exporting...' : 'Download PNG'}
          </button>

          {!isValid && (
            <p className="text-xs text-yellow-400 text-center">
              Enter valid positive Width, Height and Cell Size.
            </p>
          )}
          {exportCapped && (
            <p className="text-xs text-yellow-400 text-center">
              Export limited to browser canvas size
            </p>
          )}
          {exportError && (
            <p className="text-xs text-red-400 text-center">{exportError}</p>
          )}
        </div>

        <div className="lg:col-span-8 bg-cyber-panel p-4 rounded-xl border border-cyber-border flex items-center justify-center">
          <div
            className="w-full bg-white rounded-lg shadow-2xl overflow-hidden"
            style={{ aspectRatio: safeAspect }}
          >
            <canvas ref={canvasRef} className="w-full h-full block" />
          </div>
        </div>
      </div>
    </div>
  );
}