import {
  ArrowLeftOutlined,
  CameraOutlined,
  CheckOutlined,
  DownloadOutlined,
  FilePdfOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { Alert, Button, Segmented, Spin, message } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import CameraCapture from './components/CameraCapture';
import CornerEditor from './components/CornerEditor';
import type { Point, ScanMode, ScanStep } from './types';
import { SCAN_MODES } from './types';
import { enhanceDocumentFromDataUrl } from './utils/documentEnhancement';
import {
  areCornersValid,
  detectDocumentCorners,
  getDefaultCorners,
  loadImageFromDataUrl,
  warpDocument,
} from './utils/documentDetection';
import { loadOpenCv } from './utils/opencvLoader';
import {
  buildDocumentFileName,
  createDocumentPdf,
  revokePdfUrl,
  type GeneratedPdf,
} from './utils/pdfExport';
import './index.less';

const DEFAULT_SCAN_MODE: ScanMode = 'enhanced';

const DocumentScannerPage: React.FC = () => {
  const { formatMessage } = useIntl();
  const t = (id: string) => formatMessage({ id });

  const [step, setStep] = useState<ScanStep>('idle');
  const [opencvReady, setOpencvReady] = useState(false);
  const [opencvLoading, setOpencvLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [corners, setCorners] = useState<Point[]>([]);
  const [warpedImage, setWarpedImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<ScanMode>(DEFAULT_SCAN_MODE);
  const [previewKind, setPreviewKind] = useState<'scan' | 'pdf'>('scan');
  const [pdf, setPdf] = useState<GeneratedPdf | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const cornersRef = useRef<Point[]>([]);
  const enhancementCacheRef = useRef<Partial<Record<ScanMode, string>>>({});
  const pdfRef = useRef<GeneratedPdf | null>(null);

  useEffect(() => {
    cornersRef.current = corners;
  }, [corners]);

  const clearPdf = useCallback(() => {
    revokePdfUrl(pdfRef.current?.url);
    pdfRef.current = null;
    setPdf(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const preloadOpenCv = async () => {
      setOpencvLoading(true);

      try {
        await loadOpenCv();
        if (!cancelled) {
          setOpencvReady(true);
        }
      } catch (error) {
        console.error('OpenCV initialization failed', error);
        if (!cancelled) {
          setOpencvReady(false);
          message.error(t('scanner.opencvFailed'));
        }
      } finally {
        if (!cancelled) {
          setOpencvLoading(false);
        }
      }
    };

    preloadOpenCv();

    return () => {
      cancelled = true;
      revokePdfUrl(pdfRef.current?.url);
    };
  }, []);

  const resetScan = useCallback(() => {
    clearPdf();
    enhancementCacheRef.current = {};
    setStep('idle');
    setCapturedImage(null);
    setCorners([]);
    cornersRef.current = [];
    setWarpedImage(null);
    setResultImage(null);
    setScanMode(DEFAULT_SCAN_MODE);
    setPreviewKind('scan');
    setProcessing(false);
    setPdfBusy(false);
  }, [clearPdf]);

  const applyScanMode = useCallback(
    async (source: string, mode: ScanMode) => {
      const cached = enhancementCacheRef.current[mode];
      if (cached) {
        return cached;
      }

      const cv = await loadOpenCv();
      const enhanced = await enhanceDocumentFromDataUrl(cv, source, mode);
      const nextImage = enhanced || source;
      enhancementCacheRef.current[mode] = nextImage;

      if (!enhanced && mode !== 'original') {
        message.warning(t('scanner.processFailed'));
      }

      return nextImage;
    },
    [t],
  );

  const handleRegisterDocument = () => {
    setStep('camera');
  };

  const handleCapture = async (dataUrl: string) => {
    setProcessing(true);
    setCapturedImage(dataUrl);
    setCorners([]);
    cornersRef.current = [];
    setStep('edit');

    try {
      const image = await loadImageFromDataUrl(dataUrl);
      let nextCorners = getDefaultCorners(image.naturalWidth, image.naturalHeight);

      try {
        const cv = await loadOpenCv();
        setOpencvReady(true);

        try {
          const detected = detectDocumentCorners(cv, image);
          if (detected && detected.length === 4) {
            nextCorners = detected;
          }
        } catch (error) {
          console.error('OpenCV corner detection failed', error);
        }
      } catch (error) {
        console.error('OpenCV initialization failed', error);
        setOpencvReady(false);
        message.error(t('scanner.opencvFailed'));
      }

      cornersRef.current = nextCorners;
      setCorners(nextCorners);
    } catch {
      setStep('idle');
      setCapturedImage(null);
      message.error(t('scanner.processFailed'));
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmCrop = async () => {
    const currentCorners = cornersRef.current;

    if (!capturedImage) {
      message.error(t('scanner.processFailed'));
      return;
    }

    if (currentCorners.length !== 4) {
      message.warning(t('scanner.invalidCorners'));
      return;
    }

    setProcessing(true);

    try {
      const image = await loadImageFromDataUrl(capturedImage);

      if (
        !areCornersValid(currentCorners, image.naturalWidth, image.naturalHeight)
      ) {
        message.warning(t('scanner.invalidCorners'));
        return;
      }

      const cv = await loadOpenCv();
      const warped = warpDocument(cv, image, currentCorners);

      if (!warped) {
        message.error(t('scanner.processFailed'));
        return;
      }

      enhancementCacheRef.current = { original: warped };
      clearPdf();
      setWarpedImage(warped);
      setScanMode(DEFAULT_SCAN_MODE);
      setPreviewKind('scan');

      const enhanced = await applyScanMode(warped, DEFAULT_SCAN_MODE);
      setResultImage(enhanced);
      setStep('result');
    } catch (error) {
      console.error('OpenCV confirm-and-crop failed', error);
      message.error(t('scanner.processFailed'));
    } finally {
      setProcessing(false);
    }
  };

  const handleModeChange = async (mode: ScanMode) => {
    if (!warpedImage || mode === scanMode || processing) {
      return;
    }

    setScanMode(mode);
    setPreviewKind('scan');
    clearPdf();
    setProcessing(true);

    try {
      const nextImage = await applyScanMode(warpedImage, mode);
      setResultImage(nextImage);
    } catch (error) {
      console.error('OpenCV scan-mode enhancement failed', error);
      message.error(t('scanner.processFailed'));
    } finally {
      setProcessing(false);
    }
  };

  const handleCreatePdf = async () => {
    if (!resultImage) {
      message.error(t('scanner.processFailed'));
      return;
    }

    setProcessing(true);
    setPdfBusy(true);

    try {
      clearPdf();
      const generated = await createDocumentPdf(resultImage);
      pdfRef.current = generated;
      setPdf(generated);
      setPreviewKind('pdf');
    } catch (error) {
      console.error('PDF generation failed', error);
      message.error(t('scanner.pdfFailed'));
    } finally {
      setPdfBusy(false);
      setProcessing(false);
    }
  };

  const downloadHref = (href: string, fileName: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = fileName;
    link.click();
  };

  const handleDownloadImage = () => {
    if (!resultImage) {
      return;
    }

    downloadHref(resultImage, buildDocumentFileName('jpg'));
  };

  const handleDownloadPdf = () => {
    if (!pdf) {
      return;
    }

    downloadHref(pdf.url, pdf.fileName);
  };

  const modeOptions = SCAN_MODES.map((mode) => ({
    label: t(`scanner.mode.${mode}`),
    value: mode,
  }));

  return (
    <PageContainer ghost title={t('menu.document-scanner')}>
      <div className="document-scanner-page">
        {opencvLoading && step === 'idle' && (
          <Alert
            type="info"
            showIcon
            className="document-scanner-page__alert"
            message={t('scanner.opencvLoading')}
          />
        )}

        {step === 'idle' && (
          <div className="document-scanner-idle">
            <div className="document-scanner-idle__icon">
              <CameraOutlined />
            </div>
            <p className="document-scanner-idle__text">{t('scanner.description')}</p>
            <Button
              type="primary"
              size="large"
              icon={<CameraOutlined />}
              onClick={handleRegisterDocument}
              loading={opencvLoading}
            >
              {t('scanner.registerDocument')}
            </Button>
          </div>
        )}

        {step === 'camera' && (
          <CameraCapture
            onCapture={handleCapture}
            onCancel={() => setStep('idle')}
          />
        )}

        {step === 'edit' && capturedImage && (
          <div className="document-scanner-edit">
            <p className="document-scanner-edit__hint">{t('scanner.adjustCorners')}</p>

            {!opencvReady && !opencvLoading && (
              <Alert
                type="warning"
                showIcon
                className="document-scanner-page__alert"
                message={t('scanner.opencvFailed')}
              />
            )}

            <div className="document-scanner-edit__editor">
              {processing && corners.length === 0 ? (
                <div className="document-scanner-edit__loading">
                  <Spin size="large" />
                  <p>{t('scanner.detecting')}</p>
                </div>
              ) : (
                <CornerEditor
                  imageSrc={capturedImage}
                  corners={corners}
                  onChange={(nextCorners) => {
                    cornersRef.current = nextCorners;
                    setCorners(nextCorners);
                  }}
                />
              )}
            </div>

            <div className="document-scanner-actions">
              <Button
                icon={<ReloadOutlined />}
                onClick={() => setStep('camera')}
                disabled={processing}
              >
                {t('scanner.retake')}
              </Button>
              <Button
                type="primary"
                icon={<CheckOutlined />}
                onClick={handleConfirmCrop}
                loading={processing}
                disabled={corners.length !== 4}
              >
                {t('scanner.confirm')}
              </Button>
            </div>
          </div>
        )}

        {step === 'result' && resultImage && (
          <div className="document-scanner-result">
            <h3>{t('scanner.result')}</h3>

            <div className="document-scanner-result__modes">
              <span className="document-scanner-result__mode-label">
                {t('scanner.modeLabel')}
              </span>
              <div className="document-scanner-result__mode-scroll">
                <Segmented
                  value={scanMode}
                  options={modeOptions}
                  disabled={processing}
                  onChange={(value) => handleModeChange(value as ScanMode)}
                />
              </div>
            </div>

            <Segmented
              className="document-scanner-result__tabs"
              value={previewKind}
              disabled={processing}
              onChange={(value) => setPreviewKind(value as 'scan' | 'pdf')}
              options={[
                { label: t('scanner.scanPreview'), value: 'scan' },
                { label: t('scanner.pdfPreview'), value: 'pdf', disabled: !pdf },
              ]}
            />

            <div className="document-scanner-result__preview">
              {processing ? (
                <div className="document-scanner-result__loading">
                  <Spin size="large" />
                  <p>
                    {pdfBusy ? t('scanner.creatingPdf') : t('scanner.enhancing')}
                  </p>
                </div>
              ) : previewKind === 'pdf' && pdf ? (
                <iframe
                  className="document-scanner-result__pdf"
                  src={pdf.url}
                  title={t('scanner.pdfPreview')}
                />
              ) : (
                <img src={resultImage} alt={t('scanner.result')} />
              )}
            </div>

            <div className="document-scanner-actions">
              <Button icon={<ArrowLeftOutlined />} onClick={resetScan}>
                {t('scanner.startOver')}
              </Button>
              <Button icon={<DownloadOutlined />} onClick={handleDownloadImage}>
                {t('scanner.download')}
              </Button>
              {pdf ? (
                <Button
                  type="primary"
                  icon={<FilePdfOutlined />}
                  onClick={handleDownloadPdf}
                >
                  {t('scanner.downloadPdf')}
                </Button>
              ) : (
                <Button
                  type="primary"
                  icon={<FilePdfOutlined />}
                  onClick={handleCreatePdf}
                  loading={processing}
                >
                  {t('scanner.createPdf')}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
};

export default DocumentScannerPage;
