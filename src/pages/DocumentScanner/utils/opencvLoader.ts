type OpenCvRuntime = Record<string, unknown> & {
  Mat?: unknown;
  imread?: unknown;
  warpPerspective?: unknown;
  getPerspectiveTransform?: unknown;
  onRuntimeInitialized?: () => void;
};

let cvPromise: Promise<OpenCvRuntime> | null = null;

const isRealPromise = (value: unknown): value is Promise<unknown> =>
  Object.prototype.toString.call(value) === '[object Promise]';

const isOpenCvReady = (cv: unknown): cv is OpenCvRuntime => {
  const candidate = cv as OpenCvRuntime | null | undefined;

  return Boolean(
    candidate &&
      typeof candidate.Mat === 'function' &&
      typeof candidate.imread === 'function' &&
      typeof candidate.warpPerspective === 'function' &&
      typeof candidate.getPerspectiveTransform === 'function',
  );
};

const unwrapExport = (value: unknown): unknown => {
  if (!value || typeof value !== 'object' || isRealPromise(value)) {
    return value;
  }

  if (isOpenCvReady(value)) {
    return value;
  }

  const record = value as {
    default?: unknown;
    then?: unknown;
    [Symbol.toStringTag]?: string;
  };
  const isEsModuleNamespace =
    record[Symbol.toStringTag] === 'Module' ||
    (typeof record.then === 'function' && record.default !== undefined);

  if (isEsModuleNamespace) {
    return record.default;
  }

  return value;
};

const readOpenCvExport = async (): Promise<unknown> => {
  try {
    // Prefer CJS require so the bundler does not await the ESM namespace.
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires, global-require
    return require('@techstark/opencv-js');
  } catch (error) {
    console.warn(
      'OpenCV CJS require failed, falling back to dynamic import',
      error,
    );
    const imported = await import('@techstark/opencv-js');
    return imported;
  }
};

const waitForRuntime = (cv: OpenCvRuntime): Promise<OpenCvRuntime> =>
  new Promise((resolve, reject) => {
    if (isOpenCvReady(cv)) {
      resolve(cv);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      window.clearInterval(pollId);
      reject(new Error('OpenCV runtime initialization timed out'));
    }, 60000);

    const previousHandler = cv.onRuntimeInitialized;
    const settle = () => {
      if (!isOpenCvReady(cv)) {
        return;
      }

      window.clearTimeout(timeoutId);
      window.clearInterval(pollId);
      resolve(cv);
    };

    cv.onRuntimeInitialized = () => {
      if (typeof previousHandler === 'function') {
        previousHandler();
      }
      settle();
    };

    const pollId = window.setInterval(settle, 50);
  });

const resolveOpenCv = async (): Promise<OpenCvRuntime> => {
  let exported = unwrapExport(await readOpenCvExport());

  if (isRealPromise(exported)) {
    exported = unwrapExport(await exported);
  }

  if (!exported || typeof exported !== 'object') {
    throw new Error('OpenCV export is invalid');
  }

  if (!isOpenCvReady(exported)) {
    exported = await waitForRuntime(exported as OpenCvRuntime);
  }

  if (!isOpenCvReady(exported)) {
    throw new Error('OpenCV runtime is not ready');
  }

  return exported;
};

export const loadOpenCv = (): Promise<OpenCvRuntime> => {
  if (!cvPromise) {
    cvPromise = resolveOpenCv().catch((error) => {
      cvPromise = null;
      console.error('Failed to initialize OpenCV.js', error);
      throw error;
    });
  }

  return cvPromise;
};
