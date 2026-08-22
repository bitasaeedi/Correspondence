import { jsPDF } from 'jspdf';
import { loadImageFromDataUrl } from './documentDetection';

const MAX_PAGE_SIDE_MM = 420;
const MIN_PAGE_SIDE_MM = 80;
const TARGET_DPI = 160;

export type GeneratedPdf = {
  blob: Blob;
  url: string;
  fileName: string;
};

export const buildDocumentFileName = (extension: 'pdf' | 'jpg') => {
  const stamp = new Date().toISOString().slice(0, 10);
  return `document-${stamp}.${extension}`;
};

const clampPageSize = (widthMm: number, heightMm: number) => {
  const longest = Math.max(widthMm, heightMm);
  const shortest = Math.min(widthMm, heightMm);
  let scale = 1;

  if (longest > MAX_PAGE_SIDE_MM) {
    scale = MAX_PAGE_SIDE_MM / longest;
  } else if (shortest < MIN_PAGE_SIDE_MM) {
    scale = MIN_PAGE_SIDE_MM / shortest;
  }

  return {
    widthMm: Math.max(MIN_PAGE_SIDE_MM, widthMm * scale),
    heightMm: Math.max(MIN_PAGE_SIDE_MM, heightMm * scale),
  };
};

export const createDocumentPdf = async (
  imageDataUrl: string,
): Promise<GeneratedPdf> => {
  const image = await loadImageFromDataUrl(imageDataUrl);
  const pixelWidth = image.naturalWidth;
  const pixelHeight = image.naturalHeight;

  if (!pixelWidth || !pixelHeight) {
    throw new Error('invalid_pdf_image');
  }

  const rawWidthMm = (pixelWidth / TARGET_DPI) * 25.4;
  const rawHeightMm = (pixelHeight / TARGET_DPI) * 25.4;
  const { widthMm, heightMm } = clampPageSize(rawWidthMm, rawHeightMm);
  const landscape = widthMm > heightMm;

  const pdf = new jsPDF({
    orientation: landscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [widthMm, heightMm],
    compress: true,
  });

  pdf.addImage(imageDataUrl, 'JPEG', 0, 0, widthMm, heightMm, undefined, 'MEDIUM');

  const blob = pdf.output('blob');
  const url = URL.createObjectURL(blob);

  return {
    blob,
    url,
    fileName: buildDocumentFileName('pdf'),
  };
};

export const revokePdfUrl = (url: string | null | undefined) => {
  if (url) {
    URL.revokeObjectURL(url);
  }
};
