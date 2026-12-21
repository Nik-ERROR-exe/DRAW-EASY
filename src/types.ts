export type Unit = 'mm' | 'cm';
export type GridColorName = 'Red' | 'Cyan' | 'Yellow' | 'Green' | 'Orange';

export interface GridConfig {
  pageWidth: number;
  pageHeight: number;
  cellSize: number;
  unit: Unit;
  color: string;
  lineWidthMm: number;
}

export interface ImageInfo {
  url: string;
  naturalWidth: number;
  naturalHeight: number;
  file: File;
}

export interface ContainFit {
  mmPerImgPx: number;
  drawWmm: number;
  drawHmm: number;
  offXmm: number;
  offYmm: number;
}

export interface PageGridMath {
  pageWmm: number;
  pageHmm: number;
  cellMm: number;
}

export interface GridLines {
  xs: number[];
  ys: number[];
}

export interface ExportScale {
  pxPerMm: number;
  exportWpx: number;
  exportHpx: number;
  capped: boolean;
}

export type ExportScaleResult = ExportScale;
