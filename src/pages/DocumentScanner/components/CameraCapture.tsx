import { CameraOutlined, CloseOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Alert, Button, Spin } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraErrorCode } from '../types';

type CameraCaptureProps = {
  onCapture: (dataUrl: string) => void;
  onCancel: () => void;
};

const getCameraErrorCode = (error: unknown): CameraErrorCode => {
  if (!(error instanceof DOMException)) {
    return 'unknown';
  }

  if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
    return 'permission_denied';
  }

  if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
    return 'not_found';
  }

  if (error.name === 'NotSupportedError' || error.name === 'SecurityError') {
    return 'not_supported';
  }

  return 'unknown';
};

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onCancel }) => {
  const { formatMessage } = useIntl();
  const t = (id: string) => formatMessage({ id });

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [loading, setLoading] = useState(true);
  const [capturing, setCapturing] = useState(false);
  const [errorCode, setErrorCode] = useState<CameraErrorCode | null>(null);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setErrorCode('not_supported');
          setLoading(false);
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setErrorCode(null);
      } catch (error) {
        if (!cancelled) {
          setErrorCode(getCameraErrorCode(error));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [stopStream]);

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight || capturing) {
      return;
    }

    setCapturing(true);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext('2d');
      if (!context) {
        return;
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

      if (dataUrl && dataUrl.startsWith('data:image')) {
        stopStream();
        onCapture(dataUrl);
      }
    } finally {
      setCapturing(false);
    }
  };

  const errorMessageId = errorCode
    ? {
        permission_denied: 'scanner.cameraDenied',
        not_found: 'scanner.cameraUnavailable',
        not_supported: 'scanner.cameraUnsupported',
        unknown: 'scanner.cameraError',
      }[errorCode]
    : null;

  return (
    <div className="document-scanner-camera">
      <div className="document-scanner-camera__viewport">
        {loading && (
          <div className="document-scanner-camera__overlay">
            <Spin size="large" />
            <p>{t('scanner.cameraLoading')}</p>
          </div>
        )}

        {errorCode && (
          <div className="document-scanner-camera__overlay">
            <Alert
              type="warning"
              showIcon
              message={errorMessageId ? t(errorMessageId) : t('scanner.cameraError')}
            />
          </div>
        )}

        <video
          ref={videoRef}
          className="document-scanner-camera__video"
          playsInline
          muted
          autoPlay
        />
      </div>

      <p className="document-scanner-camera__hint">{t('scanner.hint')}</p>

      <div className="document-scanner-actions">
        <Button icon={<CloseOutlined />} onClick={onCancel} disabled={capturing}>
          {t('scanner.cancel')}
        </Button>
        <Button
          type="primary"
          icon={<CameraOutlined />}
          onClick={handleCapture}
          loading={capturing}
          disabled={loading || !!errorCode}
        >
          {t('scanner.capture')}
        </Button>
      </div>
    </div>
  );
};

export default CameraCapture;
