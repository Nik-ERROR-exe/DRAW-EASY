/**
 * Pure functions for grid coordinate math.
 * All units are in millimeters internally.
 */
import type { ContainFit, ExportScale } from '../types';

// Re-export shared types so callers (e.g. exportPng.ts) can import them
// from either './gridMath' or '../types'.
export type {
  ContainFit,
  ExportScale,
  ExportScaleResult,
  PageGridMath,
} from '../types';

/**
 * Compute contain-fit dimensions in millimeters.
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

/**
 * Computes export scale based on 300 DPI or native resolution,
 * constrained by browser canvas limits.
 */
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

  // Enforce side limit
  const sideFactor = Math.min(
    MAX_SIDE / (pageWmm * pxPerMm),
    MAX_SIDE / (pageHmm * pxPerMm),
    1
  );
  if (sideFactor < 1) {
    pxPerMm *= sideFactor;
    capped = true;
  }

  // Enforce area limit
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