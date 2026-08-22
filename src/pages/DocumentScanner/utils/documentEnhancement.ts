import type { ScanMode } from '../types';
import { loadImageFromDataUrl, rasterizeImage } from './documentDetection';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Cv = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CvMat = any;

const ENHANCE_MAX_SIDE = 2200;

const safeDelete = (mat: CvMat | null | undefined) => {
  if (mat && typeof mat.delete === 'function') {
    try {
      mat.delete();
    } catch {
      // Already released.
    }
  }
};

const matToJpegDataUrl = (cv: Cv, mat: CvMat): string => {
  const canvas = document.createElement('canvas');
  cv.imshow(canvas, mat);
  return canvas.toDataURL('image/jpeg', 0.92);
};

const toRgb = (cv: Cv, src: CvMat, dst: CvMat) => {
  if (src.channels() === 4) {
    cv.cvtColor(src, dst, cv.COLOR_RGBA2RGB);
    return;
  }

  if (src.channels() === 1) {
    cv.cvtColor(src, dst, cv.COLOR_GRAY2RGB);
    return;
  }

  src.copyTo(dst);
};

const toGray = (cv: Cv, src: CvMat, dst: CvMat) => {
  if (src.channels() === 1) {
    src.copyTo(dst);
    return;
  }

  cv.cvtColor(
    src,
    dst,
    src.channels() === 4 ? cv.COLOR_RGBA2GRAY : cv.COLOR_RGB2GRAY,
  );
};

const applyClahe = (cv: Cv, gray: CvMat, output: CvMat, clipLimit = 2.0) => {
  let clahe: CvMat | null = null;

  try {
    const tileSize = new cv.Size(8, 8);
    clahe =
      typeof cv.createCLAHE === 'function'
        ? cv.createCLAHE(clipLimit, tileSize)
        : new cv.CLAHE(clipLimit, tileSize);
    clahe.apply(gray, output);
  } catch (error) {
    console.error('OpenCV CLAHE failed', error);
    gray.copyTo(output);
  } finally {
    safeDelete(clahe);
  }
};

const unsharp = (cv: Cv, src: CvMat, dst: CvMat, amount = 1.35, sigma = 1.2) => {
  const blurred = new cv.Mat();

  try {
    cv.GaussianBlur(src, blurred, new cv.Size(0, 0), sigma);
    cv.addWeighted(src, amount, blurred, 1 - amount, 0, dst);
  } finally {
    safeDelete(blurred);
  }
};

const flattenShadows = (cv: Cv, gray: CvMat, output: CvMat) => {
  const blurred = new cv.Mat();
  const grayF = new cv.Mat();
  const blurF = new cv.Mat();
  const divided = new cv.Mat();

  try {
    const ksize = Math.max(
      31,
      Math.round(Math.min(gray.cols, gray.rows) * 0.08) | 1,
    );
    cv.GaussianBlur(gray, blurred, new cv.Size(ksize, ksize), 0);
    gray.convertTo(grayF, cv.CV_32F, 1, 1);
    blurred.convertTo(blurF, cv.CV_32F, 1, 1);
    cv.divide(grayF, blurF, divided);
    divided.convertTo(output, cv.CV_8U, 220, 0);
  } finally {
    safeDelete(blurred);
    safeDelete(grayF);
    safeDelete(blurF);
    safeDelete(divided);
  }
};

const maybeDownscale = (cv: Cv, src: CvMat): CvMat => {
  const longest = Math.max(src.cols, src.rows);
  if (longest <= ENHANCE_MAX_SIDE) {
    return src;
  }

  const scale = ENHANCE_MAX_SIDE / longest;
  const resized = new cv.Mat();
  cv.resize(
    src,
    resized,
    new cv.Size(
      Math.max(1, Math.round(src.cols * scale)),
      Math.max(1, Math.round(src.rows * scale)),
    ),
    0,
    0,
    cv.INTER_AREA,
  );
  return resized;
};

const enhanceColor = (cv: Cv, src: CvMat, dst: CvMat) => {
  const rgb = new cv.Mat();
  const lab = new cv.Mat();
  const channels = new cv.MatVector();
  const lEnhanced = new cv.Mat();
  const merged = new cv.Mat();
  const contrast = new cv.Mat();

  try {
    toRgb(cv, src, rgb);
    cv.cvtColor(rgb, lab, cv.COLOR_RGB2Lab);
    cv.split(lab, channels);
    const lightness = channels.get(0);
    applyClahe(cv, lightness, lEnhanced, 2.2);
    lEnhanced.copyTo(lightness);
    cv.merge(channels, merged);
    cv.cvtColor(merged, contrast, cv.COLOR_Lab2RGB);
    cv.convertScaleAbs(contrast, contrast, 1.08, 6);
    unsharp(cv, contrast, dst, 1.22, 1.0);
    safeDelete(lightness);
  } finally {
    safeDelete(rgb);
    safeDelete(lab);
    safeDelete(channels);
    safeDelete(lEnhanced);
    safeDelete(merged);
    safeDelete(contrast);
  }
};

const enhanceGrayscale = (cv: Cv, src: CvMat, dst: CvMat) => {
  const gray = new cv.Mat();
  const denoised = new cv.Mat();
  const contrasted = new cv.Mat();

  try {
    toGray(cv, src, gray);
    cv.GaussianBlur(gray, denoised, new cv.Size(3, 3), 0);
    applyClahe(cv, denoised, contrasted, 2.4);
    cv.convertScaleAbs(contrasted, contrasted, 1.06, 4);
    unsharp(cv, contrasted, dst, 1.28, 0.9);
  } finally {
    safeDelete(gray);
    safeDelete(denoised);
    safeDelete(contrasted);
  }
};

const enhanceBlackWhite = (cv: Cv, src: CvMat, dst: CvMat) => {
  const gray = new cv.Mat();
  const flattened = new cv.Mat();
  const blurred = new cv.Mat();
  const binary = new cv.Mat();

  try {
    toGray(cv, src, gray);
    flattenShadows(cv, gray, flattened);
    cv.GaussianBlur(flattened, blurred, new cv.Size(5, 5), 0);
    cv.adaptiveThreshold(
      blurred,
      binary,
      255,
      cv.ADAPTIVE_THRESH_GAUSSIAN_C,
      cv.THRESH_BINARY,
      25,
      12,
    );
    cv.medianBlur(binary, dst, 3);
  } finally {
    safeDelete(gray);
    safeDelete(flattened);
    safeDelete(blurred);
    safeDelete(binary);
  }
};

const enhanceMagic = (cv: Cv, src: CvMat, dst: CvMat) => {
  const rgb = new cv.Mat();
  const lab = new cv.Mat();
  const channels = new cv.MatVector();
  const flattened = new cv.Mat();
  const contrasted = new cv.Mat();
  const merged = new cv.Mat();
  const color = new cv.Mat();
  const denoised = new cv.Mat();

  try {
    toRgb(cv, src, rgb);
    const pixelCount = rgb.cols * rgb.rows;
    if (pixelCount > 1_200_000) {
      cv.GaussianBlur(rgb, denoised, new cv.Size(3, 3), 0);
    } else {
      cv.bilateralFilter(rgb, denoised, 5, 40, 40);
    }

    cv.cvtColor(denoised, lab, cv.COLOR_RGB2Lab);
    cv.split(lab, channels);
    const lightness = channels.get(0);
    flattenShadows(cv, lightness, flattened);
    applyClahe(cv, flattened, contrasted, 2.6);
    contrasted.copyTo(lightness);
    cv.merge(channels, merged);
    cv.cvtColor(merged, color, cv.COLOR_Lab2RGB);
    cv.convertScaleAbs(color, color, 1.1, 10);
    unsharp(cv, color, dst, 1.3, 1.0);
    safeDelete(lightness);
  } finally {
    safeDelete(rgb);
    safeDelete(lab);
    safeDelete(channels);
    safeDelete(flattened);
    safeDelete(contrasted);
    safeDelete(merged);
    safeDelete(color);
    safeDelete(denoised);
  }
};

export const enhanceDocument = (
  cv: Cv,
  warpedImage: HTMLImageElement | HTMLCanvasElement,
  mode: ScanMode,
): string | null => {
  let src: CvMat | null = null;
  let working: CvMat | null = null;
  let output: CvMat | null = null;

  try {
    const canvas = rasterizeImage(warpedImage);
    src = cv.imread(canvas);

    if (!src || src.empty()) {
      return null;
    }

    if (mode === 'original') {
      return matToJpegDataUrl(cv, src);
    }

    working = maybeDownscale(cv, src);
    output = new cv.Mat();

    switch (mode) {
      case 'color':
        enhanceColor(cv, working, output);
        break;
      case 'grayscale':
        enhanceGrayscale(cv, working, output);
        break;
      case 'blackWhite':
        enhanceBlackWhite(cv, working, output);
        break;
      case 'enhanced':
        enhanceMagic(cv, working, output);
        break;
      default:
        working.copyTo(output);
    }

    if (!output || output.empty()) {
      return null;
    }

    return matToJpegDataUrl(cv, output);
  } catch (error) {
    console.error(`OpenCV document enhancement failed for mode ${mode}`, error);
    return null;
  } finally {
    if (working && working !== src) {
      safeDelete(working);
    }
    safeDelete(src);
    safeDelete(output);
  }
};

export const enhanceDocumentFromDataUrl = async (
  cv: Cv,
  warpedDataUrl: string,
  mode: ScanMode,
): Promise<string | null> => {
  if (mode === 'original') {
    return warpedDataUrl;
  }

  const image = await loadImageFromDataUrl(warpedDataUrl);
  return enhanceDocument(cv, image, mode);
};
