import {
  ArrowLeftOutlined,
  CameraOutlined,
  CheckOutlined,
  DownloadOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { Alert, Button, Spin, message } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import CameraCapture from './components/CameraCapture';
import CornerEditor from './components/CornerEditor';
import type { Point, ScanStep } from './types';
import {
  areCornersValid,
  detectDocumentCorners,
  getDefaultCorners,
  loadImageFromDataUrl,
  warpDocument,
} from './utils/documentDetection';
import { loadOpenCv } from './utils/opencvLoader';
import './index.less';

const DocumentScannerPage: React.FC = () => {
  const { formatMessage } = useIntl();
  const t = (id: string) => formatMessage({ id });

  const [step, setStep] = useState<ScanStep>('idle');
  const [opencvReady, setOpencvReady] = useState(false);
  const [opencvLoading, setOpencvLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [corners, setCorners] = useState<Point[]>([]);
  const [resultImage, setResultImage] = useState<string | null>(null);

  const cornersRef = useRef<Point[]>([]);

  useEffect(() => {
    cornersRef.current = corners;
  }, [corners]);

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
    };
  }, []);

  const resetScan = useCallback(() => {
    setStep('idle');
    setCapturedImage(null);
    setCorners([]);
    cornersRef.current = [];
    setResultImage(null);
    setProcessing(false);
  }, []);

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

      setResultImage(warped);
      setStep('result');
    } catch (error) {
      console.error('OpenCV confirm-and-crop failed', error);
      message.error(t('scanner.processFailed'));
    } finally {
      setProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!resultImage) {
      return;
    }

    const link = document.createElement('a');
    link.href = resultImage;
    link.download = `document-${Date.now()}.jpg`;
    link.click();
  };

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
            <div className="document-scanner-result__preview">
              <img src={resultImage} alt={t('scanner.result')} />
            </div>

            <div className="document-scanner-actions">
              <Button icon={<ArrowLeftOutlined />} onClick={resetScan}>
                {t('scanner.startOver')}
              </Button>
              <Button
                type="primary"
                icon={<DownloadOutlined />}
                onClick={handleDownload}
              >
                {t('scanner.download')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
};

export default DocumentScannerPage;
