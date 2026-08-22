import type { Point } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Cv = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CvMat = any;

const DETECTION_MAX_SIDE = 960;
const MIN_DOCUMENT_AREA_RATIO = 0.06;
const MAX_DOCUMENT_AREA_RATIO = 0.985;
const MIN_ACCEPTABLE_SCORE = 0.35;

const safeDelete = (mat: CvMat | null | undefined) => {
  if (mat && typeof mat.delete === 'function') {
    try {
      mat.delete();
    } catch {
      // Already released.
    }
  }
};

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

const scalePoints = (points: Point[], scale: number): Point[] =>
  points.map((point) => ({
    x: point.x * scale,
    y: point.y * scale,
  }));

export const getDefaultCorners = (width: number, height: number): Point[] => {
  const marginX = width * 0.08;
  const marginY = height * 0.08;

  return [
    { x: marginX, y: marginY },
    { x: width - marginX, y: marginY },
    { x: width - marginX, y: height - marginY },
    { x: marginX, y: height - marginY },
  ];
};

export const orderCorners = (points: Point[]): Point[] => {
  if (points.length !== 4) {
    return points;
  }

  const remaining = [...points];
  const topLeft = remaining.reduce((best, point) =>
    point.x + point.y < best.x + best.y ? point : best,
  );
  remaining.splice(remaining.indexOf(topLeft), 1);

  const bottomRight = remaining.reduce((best, point) =>
    point.x + point.y > best.x + best.y ? point : best,
  );
  remaining.splice(remaining.indexOf(bottomRight), 1);

  const topRight = remaining.reduce((best, point) =>
    point.x - point.y > best.x - best.y ? point : best,
  );
  remaining.splice(remaining.indexOf(topRight), 1);

  return [topLeft, topRight, bottomRight, remaining[0]];
};

const polygonArea = (points: Point[]): number => {
  let area = 0;

  for (let i = 0; i < points.length; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    area += current.x * next.y - next.x * current.y;
  }

  return Math.abs(area) / 2;
};

const isConvexQuad = (points: Point[]): boolean => {
  if (points.length !== 4) {
    return false;
  }

  let sign = 0;

  for (let i = 0; i < 4; i += 1) {
    const p = points[i];
    const q = points[(i + 1) % 4];
    const r = points[(i + 2) % 4];
    const cross = (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);

    if (Math.abs(cross) < 1e-6) {
      return false;
    }

    const nextSign = cross > 0 ? 1 : -1;
    if (sign === 0) {
      sign = nextSign;
    } else if (sign !== nextSign) {
      return false;
    }
  }

  return true;
};

const hasFinitePoints = (points: Point[]): boolean =>
  points.every(
    (point) => Number.isFinite(point.x) && Number.isFinite(point.y),
  );

export const areCornersValid = (
  corners: Point[],
  imageWidth: number,
  imageHeight: number,
): boolean => {
  if (corners.length !== 4 || !hasFinitePoints(corners)) {
    return false;
  }

  const ordered = orderCorners(corners);
  if (!isConvexQuad(ordered)) {
    return false;
  }

  const minSide = Math.min(
    distance(ordered[0], ordered[1]),
    distance(ordered[1], ordered[2]),
    distance(ordered[2], ordered[3]),
    distance(ordered[3], ordered[0]),
  );

  if (minSide < 12) {
    return false;
  }

  const area = polygonArea(ordered);
  const imageArea = imageWidth * imageHeight;
  return area > imageArea * 0.01 && area < imageArea * 0.999;
};

const clampCornersToImage = (
  corners: Point[],
  width: number,
  height: number,
): Point[] =>
  corners.map((corner) => ({
    x: Math.min(Math.max(corner.x, 0), width - 1),
    y: Math.min(Math.max(corner.y, 0), height - 1),
  }));

const matToPoints = (cv: Cv, mat: CvMat): Point[] => {
  const count = mat.rows;
  const points: Point[] = [];
  const useIntegers = mat.type() === cv.CV_32SC2 || mat.type() === cv.CV_32S;
  const data = useIntegers ? mat.data32S : mat.data32F;

  for (let i = 0; i < count; i += 1) {
    points.push({
      x: data[i * 2],
      y: data[i * 2 + 1],
    });
  }

  return points;
};

const createPointMat = (cv: Cv, points: Point[]): CvMat => {
  const mat = new cv.Mat(4, 1, cv.CV_32FC2);

  for (let i = 0; i < 4; i += 1) {
    mat.data32F[i * 2] = points[i].x;
    mat.data32F[i * 2 + 1] = points[i].y;
  }

  return mat;
};

const scoreQuad = (
  points: Point[],
  imageWidth: number,
  imageHeight: number,
): number => {
  if (!isConvexQuad(points) || !hasFinitePoints(points)) {
    return -1;
  }

  const area = polygonArea(points);
  const imageArea = imageWidth * imageHeight;
  const areaRatio = area / imageArea;

  if (
    areaRatio < MIN_DOCUMENT_AREA_RATIO ||
    areaRatio > MAX_DOCUMENT_AREA_RATIO
  ) {
    return -1;
  }

  const sides = [
    distance(points[0], points[1]),
    distance(points[1], points[2]),
    distance(points[2], points[3]),
    distance(points[3], points[0]),
  ];

  if (sides.some((side) => side < Math.min(imageWidth, imageHeight) * 0.08)) {
    return -1;
  }

  const width = Math.max(sides[0], sides[2]);
  const height = Math.max(sides[1], sides[3]);
  const aspect = width / Math.max(height, 1);

  if (aspect < 0.35 || aspect > 3.2) {
    return -1;
  }

  const angleScores = [0, 1, 2, 3].map((index) => {
    const prev = points[(index + 3) % 4];
    const current = points[index];
    const next = points[(index + 1) % 4];
    const ax = prev.x - current.x;
    const ay = prev.y - current.y;
    const bx = next.x - current.x;
    const by = next.y - current.y;
    const mag = Math.hypot(ax, ay) * Math.hypot(bx, by);
    const cosine = mag === 0 ? 1 : (ax * bx + ay * by) / mag;
    return 1 - Math.min(1, Math.abs(cosine));
  });

  const rectangularity =
    angleScores.reduce((sum, value) => sum + value, 0) / angleScores.length;

  const oppositeDiff =
    1 -
    Math.min(1, Math.abs(sides[0] - sides[2]) / Math.max(sides[0], sides[2])) *
      0.5 -
    Math.min(1, Math.abs(sides[1] - sides[3]) / Math.max(sides[1], sides[3])) *
      0.5;

  const preferredArea = 1 - Math.abs(areaRatio - 0.62);

  return rectangularity * 0.45 + preferredArea * 0.35 + oppositeDiff * 0.2;
};

const considerCandidate = (
  points: Point[],
  imageWidth: number,
  imageHeight: number,
  best: { score: number; corners: Point[] } | null,
): { score: number; corners: Point[] } | null => {
  const ordered = orderCorners(points);
  const score = scoreQuad(ordered, imageWidth, imageHeight);

  if (score < 0) {
    return best;
  }

  if (!best || score > best.score) {
    return { score, corners: ordered };
  }

  return best;
};

const approximateQuad = (
  cv: Cv,
  contour: CvMat,
  imageWidth: number,
  imageHeight: number,
  best: { score: number; corners: Point[] } | null,
): { score: number; corners: Point[] } | null => {
  let nextBest = best;
  const peri = cv.arcLength(contour, true);
  const epsilons = [0.01, 0.015, 0.02, 0.03, 0.04, 0.06, 0.08];

  const sources: CvMat[] = [contour];
  const hull = new cv.Mat();

  try {
    cv.convexHull(contour, hull, false, true);
    sources.push(hull);

    sources.forEach((source) => {
      epsilons.forEach((epsilon) => {
        const approx = new cv.Mat();

        try {
          cv.approxPolyDP(source, approx, epsilon * peri, true);

          if (approx.rows === 4) {
            const points = matToPoints(cv, approx);
            nextBest = considerCandidate(
              points,
              imageWidth,
              imageHeight,
              nextBest,
            );
          }
        } finally {
          safeDelete(approx);
        }
      });
    });

    try {
      const rotated = cv.minAreaRect(contour);
      if (typeof cv.boxPoints === 'function') {
        const boxMat = cv.boxPoints(rotated);
        try {
          const box = matToPoints(cv, boxMat);
          if (box.length === 4) {
            nextBest = considerCandidate(
              box,
              imageWidth,
              imageHeight,
              nextBest,
            );
          }
        } finally {
          safeDelete(boxMat);
        }
      }
    } catch (error) {
      console.error('OpenCV minAreaRect fallback failed', error);
    }
  } finally {
    safeDelete(hull);
  }

  return nextBest;
};

const findBestQuadFromBinary = (
  cv: Cv,
  binary: CvMat,
  imageWidth: number,
  imageHeight: number,
  currentBest: { score: number; corners: Point[] } | null,
): { score: number; corners: Point[] } | null => {
  let best = currentBest;
  const modes = [cv.RETR_EXTERNAL, cv.RETR_LIST];

  modes.forEach((mode) => {
    const contours = new cv.MatVector();
    const hierarchy = new cv.Mat();

    const input = binary.clone();

    try {
      cv.findContours(
        input,
        contours,
        hierarchy,
        mode,
        cv.CHAIN_APPROX_SIMPLE,
      );

      const imageArea = imageWidth * imageHeight;

      for (let i = 0; i < contours.size(); i += 1) {
        const contour = contours.get(i);

        try {
          const area = cv.contourArea(contour);
          if (
            area < imageArea * MIN_DOCUMENT_AREA_RATIO ||
            area > imageArea * MAX_DOCUMENT_AREA_RATIO
          ) {
            continue;
          }

          best = approximateQuad(cv, contour, imageWidth, imageHeight, best);
        } finally {
          safeDelete(contour);
        }
      }
    } finally {
      safeDelete(input);
      safeDelete(contours);
      safeDelete(hierarchy);
    }
  });

  return best;
};

const toGray = (cv: Cv, src: CvMat, gray: CvMat) => {
  const conversion =
    src.channels() === 4 ? cv.COLOR_RGBA2GRAY : cv.COLOR_RGB2GRAY;
  cv.cvtColor(src, gray, conversion);
};

const applyClahe = (cv: Cv, gray: CvMat, output: CvMat) => {
  let clahe: CvMat | null = null;

  try {
    const tileSize = new cv.Size(8, 8);
    clahe =
      typeof cv.createCLAHE === 'function'
        ? cv.createCLAHE(2.0, tileSize)
        : new cv.CLAHE(2.0, tileSize);
    clahe.apply(gray, output);
  } catch {
    gray.copyTo(output);
  } finally {
    safeDelete(clahe);
  }
};

const dilateInPlace = (cv: Cv, src: CvMat, kernelSize: number) => {
  const kernel = cv.Mat.ones(kernelSize, kernelSize, cv.CV_8U);
  const dilated = new cv.Mat();

  try {
    cv.dilate(src, dilated, kernel);
    dilated.copyTo(src);
  } finally {
    safeDelete(kernel);
    safeDelete(dilated);
  }
};

type PreprocessStrategy = (cv: Cv, src: CvMat, output: CvMat) => void;

const buildStrategies = (): PreprocessStrategy[] => [
  (cv, src, output) => {
    const gray = new cv.Mat();
    const blurred = new cv.Mat();

    try {
      toGray(cv, src, gray);
      cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0);
      cv.Canny(blurred, output, 50, 150);
      dilateInPlace(cv, output, 3);
    } finally {
      safeDelete(gray);
      safeDelete(blurred);
    }
  },
  (cv, src, output) => {
    const gray = new cv.Mat();
    const enhanced = new cv.Mat();
    const blurred = new cv.Mat();

    try {
      toGray(cv, src, gray);
      applyClahe(cv, gray, enhanced);
      cv.GaussianBlur(enhanced, blurred, new cv.Size(5, 5), 0);
      cv.Canny(blurred, output, 30, 100);
      dilateInPlace(cv, output, 5);
    } finally {
      safeDelete(gray);
      safeDelete(enhanced);
      safeDelete(blurred);
    }
  },
  (cv, src, output) => {
    const gray = new cv.Mat();
    const blurred = new cv.Mat();

    try {
      toGray(cv, src, gray);
      cv.medianBlur(gray, blurred, 5);
      cv.adaptiveThreshold(
        blurred,
        output,
        255,
        cv.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv.THRESH_BINARY,
        21,
        8,
      );
      cv.bitwise_not(output, output);
      const kernel = cv.Mat.ones(5, 5, cv.CV_8U);
      const closed = new cv.Mat();
      try {
        cv.morphologyEx(output, closed, cv.MORPH_CLOSE, kernel);
        closed.copyTo(output);
      } finally {
        safeDelete(kernel);
        safeDelete(closed);
      }
      dilateInPlace(cv, output, 3);
    } finally {
      safeDelete(gray);
      safeDelete(blurred);
    }
  },
  (cv, src, output) => {
    const gray = new cv.Mat();
    const blurred = new cv.Mat();

    try {
      toGray(cv, src, gray);
      cv.GaussianBlur(gray, blurred, new cv.Size(7, 7), 0);
      cv.adaptiveThreshold(
        blurred,
        output,
        255,
        cv.ADAPTIVE_THRESH_MEAN_C,
        cv.THRESH_BINARY_INV,
        31,
        10,
      );
    } finally {
      safeDelete(gray);
      safeDelete(blurred);
    }
  },
  (cv, src, output) => {
    const gray = new cv.Mat();
    const blurred = new cv.Mat();

    try {
      toGray(cv, src, gray);
      cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0);
      cv.threshold(blurred, output, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
      cv.bitwise_not(output, output);
    } finally {
      safeDelete(gray);
      safeDelete(blurred);
    }
  },
  (cv, src, output) => {
    const gray = new cv.Mat();
    const enhanced = new cv.Mat();
    const kernel = cv.Mat.ones(3, 3, cv.CV_8U);

    try {
      toGray(cv, src, gray);
      applyClahe(cv, gray, enhanced);
      cv.morphologyEx(enhanced, output, cv.MORPH_GRADIENT, kernel);
      cv.threshold(output, output, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
      dilateInPlace(cv, output, 3);
    } finally {
      safeDelete(gray);
      safeDelete(enhanced);
      safeDelete(kernel);
    }
  },
  (cv, src, output) => {
    const gray = new cv.Mat();
    const blurred = new cv.Mat();

    try {
      toGray(cv, src, gray);
      cv.bilateralFilter(gray, blurred, 9, 75, 75);
      cv.Canny(blurred, output, 40, 120);
      dilateInPlace(cv, output, 3);
    } finally {
      safeDelete(gray);
      safeDelete(blurred);
    }
  },
];

export const rasterizeImage = (
  imageSource: HTMLImageElement | HTMLCanvasElement,
): HTMLCanvasElement => {
  if (imageSource instanceof HTMLCanvasElement) {
    return imageSource;
  }

  const canvas = document.createElement('canvas');
  canvas.width = imageSource.naturalWidth || imageSource.width;
  canvas.height = imageSource.naturalHeight || imageSource.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });

  if (!context) {
    throw new Error('canvas_unavailable');
  }

  context.drawImage(imageSource, 0, 0, canvas.width, canvas.height);
  return canvas;
};

export const detectDocumentCorners = (
  cv: Cv,
  imageSource: HTMLImageElement | HTMLCanvasElement,
): Point[] | null => {
  let src: CvMat | null = null;
  let working: CvMat | null = null;
  let binary: CvMat | null = null;

  try {
    const canvas = rasterizeImage(imageSource);
    src = cv.imread(canvas);

    if (!src || src.empty()) {
      return null;
    }

    const sourceWidth = src.cols;
    const sourceHeight = src.rows;
    const longestSide = Math.max(sourceWidth, sourceHeight);
    const scale =
      longestSide > DETECTION_MAX_SIDE ? DETECTION_MAX_SIDE / longestSide : 1;

    working = src;
    if (scale !== 1) {
      working = new cv.Mat();
      cv.resize(
        src,
        working,
        new cv.Size(
          Math.max(1, Math.round(sourceWidth * scale)),
          Math.max(1, Math.round(sourceHeight * scale)),
        ),
        0,
        0,
        cv.INTER_AREA,
      );
    }

    const strategies = buildStrategies();
    let best: { score: number; corners: Point[] } | null = null;
    binary = new cv.Mat();

    for (let i = 0; i < strategies.length; i += 1) {
      try {
        strategies[i](cv, working, binary);
        best = findBestQuadFromBinary(
          cv,
          binary,
          working.cols,
          working.rows,
          best,
        );

        if (best && best.score >= 0.72) {
          break;
        }
      } catch (error) {
        console.error(
          `OpenCV document detection strategy ${i} failed`,
          error,
        );
      }
    }

    if (!best || best.score < MIN_ACCEPTABLE_SCORE) {
      return null;
    }

    const scaled = scalePoints(best.corners, 1 / scale);
    return clampCornersToImage(scaled, sourceWidth, sourceHeight);
  } catch (error) {
    console.error('OpenCV document corner detection failed', error);
    return null;
  } finally {
    if (working && working !== src) {
      safeDelete(working);
    }
    safeDelete(src);
    safeDelete(binary);
  }
};

const matToJpegDataUrl = (cv: Cv, mat: CvMat): string => {
  const canvas = document.createElement('canvas');
  cv.imshow(canvas, mat);
  return canvas.toDataURL('image/jpeg', 0.92);
};

export const warpDocument = (
  cv: Cv,
  imageSource: HTMLImageElement | HTMLCanvasElement,
  corners: Point[],
): string | null => {
  if (corners.length !== 4) {
    return null;
  }

  let src: CvMat | null = null;
  let srcTri: CvMat | null = null;
  let dstTri: CvMat | null = null;
  let transform: CvMat | null = null;
  let dst: CvMat | null = null;

  try {
    const canvas = rasterizeImage(imageSource);
    src = cv.imread(canvas);

    if (!src || src.empty()) {
      return null;
    }

    if (!areCornersValid(corners, src.cols, src.rows)) {
      return null;
    }

    const ordered = clampCornersToImage(
      orderCorners(corners),
      src.cols,
      src.rows,
    );

    const maxWidth = Math.max(
      distance(ordered[0], ordered[1]),
      distance(ordered[3], ordered[2]),
    );
    const maxHeight = Math.max(
      distance(ordered[0], ordered[3]),
      distance(ordered[1], ordered[2]),
    );

    const longest = Math.max(maxWidth, maxHeight);
    const outputScale = longest > 2500 ? 2500 / longest : 1;
    const width = Math.max(32, Math.round(maxWidth * outputScale));
    const height = Math.max(32, Math.round(maxHeight * outputScale));

    srcTri = createPointMat(cv, ordered);
    dstTri = createPointMat(cv, [
      { x: 0, y: 0 },
      { x: width - 1, y: 0 },
      { x: width - 1, y: height - 1 },
      { x: 0, y: height - 1 },
    ]);

    transform = cv.getPerspectiveTransform(srcTri, dstTri);
    dst = new cv.Mat();
    cv.warpPerspective(
      src,
      dst,
      transform,
      new cv.Size(width, height),
      cv.INTER_LINEAR,
      cv.BORDER_REPLICATE,
    );

    if (!dst || dst.empty() || dst.cols < 2 || dst.rows < 2) {
      return null;
    }

    return matToJpegDataUrl(cv, dst);
  } catch (error) {
    console.error('OpenCV perspective warp failed', error);
    return null;
  } finally {
    safeDelete(src);
    safeDelete(srcTri);
    safeDelete(dstTri);
    safeDelete(transform);
    safeDelete(dst);
  }
};

export const loadImageFromDataUrl = (
  dataUrl: string,
): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) {
        reject(new Error('invalid_image'));
        return;
      }

      resolve(image);
    };
    image.onerror = () => reject(new Error('invalid_image'));
    image.src = dataUrl;
  });
