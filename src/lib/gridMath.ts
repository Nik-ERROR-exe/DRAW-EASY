import type { ContainFit, ExportScale } from '../types';

export type {
  ContainFit,
  ExportScale,
  ExportScaleResult,
  PageGridMath,
} from '../types';

/**
 * Cover fit: image fills the entire page edge-to-edge (no white borders).
 * If aspect ratios differ, overflow is clipped by canvas bounds.
 */
export function computeCoverFit(
  pageWmm: number,
  pageHmm: number,
  imgNatW: number,
  imgNatH: number
): ContainFit {
  const mmPerImgPx = Math.max(pageWmm / imgNatW, pageHmm / imgNatH);
  const drawWmm = imgNatW * mmPerImgPx;
  const drawHmm = imgNatH * mmPerImgPx;
  const offXmm = (pageWmm - drawWmm) / 2;
  const offYmm = (pageHmm - drawHmm) / 2;
  return { mmPerImgPx, drawWmm, drawHmm, offXmm, offYmm };
}

/**
 * Contain fit (kept for compatibility if needed).
 */
export function computeContainFit(
  pageWmm: number,
  pageHmm: number,
  imgNatW: number = pageWmm,
  imgNatH: number = pageHmm
): ContainFit {
  const mmPerImgPx = Math.min(pageWmm / imgNatW, pageHmm / imgNatH);
  const drawWmm = imgNatW * mmPerImgPx;
  const drawHmm = imgNatH * mmPerImgPx;
  const offXmm = (pageWmm - drawWmm) / 2;
  const offYmm = (pageHmm - drawHmm) / 2;
  return { mmPerImgPx, drawWmm, drawHmm, offXmm, offYmm };
}

export function computeExportScale(
  pageWmm: number,
  pageHmm: number,
  imgNatW: number,
  imgNatH: number
): ExportScale {
  const MAX_SIDE = 16384;
  const MAX_AREA = 200_000_000;

  const pxPerMm_img = Math.max(imgNatW / pageWmm, imgNatH / pageHmm);
  const pxPerMm_300 = 300 / 25.4;
  let pxPerMm = Math.max(pxPerMm_300, pxPerMm_img);
  let capped = false;

  const sideFactor = Math.min(
    MAX_SIDE / (pageWmm * pxPerMm),
    MAX_SIDE / (pageHmm * pxPerMm),
    1
  );
  if (sideFactor < 1) {
    pxPerMm *= sideFactor;
    capped = true;
  }

  const areaPx = pageWmm * pxPerMm * (pageHmm * pxPerMm);
  if (areaPx > MAX_AREA) {
    pxPerMm *= Math.sqrt(MAX_AREA / areaPx);
    capped = true;
  }

  return {
    pxPerMm,
    exportWpx: Math.max(1, Math.round(pageWmm * pxPerMm)),
    exportHpx: Math.max(1, Math.round(pageHmm * pxPerMm)),
    capped,
  };
}