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
