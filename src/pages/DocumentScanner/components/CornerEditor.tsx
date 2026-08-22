import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Point } from '../types';

type CornerEditorProps = {
  imageSrc: string;
  corners: Point[];
  onChange: (corners: Point[]) => void;
};

type DisplayMetrics = {
  offsetX: number;
  offsetY: number;
  scale: number;
  displayWidth: number;
  displayHeight: number;
};

const HANDLE_RADIUS = 18;

const CornerEditor: React.FC<CornerEditorProps> = ({
  imageSrc,
  corners,
  onChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const draggingIndexRef = useRef<number | null>(null);

  const [metrics, setMetrics] = useState<DisplayMetrics | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const updateMetrics = useCallback(() => {
    const container = containerRef.current;
    const image = imageRef.current;

    if (!container || !image || !image.naturalWidth || !image.naturalHeight) {
      return;
    }

    setContainerSize({
      width: container.clientWidth,
      height: container.clientHeight,
    });

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    const imageRatio = image.naturalWidth / image.naturalHeight;
    const containerRatio = containerWidth / containerHeight;

    let displayWidth = containerWidth;
    let displayHeight = containerHeight;

    if (imageRatio > containerRatio) {
      displayHeight = containerWidth / imageRatio;
    } else {
      displayWidth = containerHeight * imageRatio;
    }

    const offsetX = (containerWidth - displayWidth) / 2;
    const offsetY = (containerHeight - displayHeight) / 2;
    const scale = displayWidth / image.naturalWidth;

    setMetrics({
      offsetX,
      offsetY,
      scale,
      displayWidth,
      displayHeight,
    });
  }, []);

  useEffect(() => {
    updateMetrics();

    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    const resizeObserver = new ResizeObserver(() => {
      updateMetrics();
    });

    resizeObserver.observe(container);
    window.addEventListener('resize', updateMetrics);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateMetrics);
    };
  }, [updateMetrics, imageSrc]);

  const toDisplayPoint = useCallback(
    (point: Point) => {
      if (!metrics) {
        return { x: 0, y: 0 };
      }

      return {
        x: metrics.offsetX + point.x * metrics.scale,
        y: metrics.offsetY + point.y * metrics.scale,
      };
    },
    [metrics],
  );

  const toImagePoint = useCallback(
    (clientX: number, clientY: number): Point | null => {
      const container = containerRef.current;
      const image = imageRef.current;

      if (!container || !image || !metrics) {
        return null;
      }

      const rect = container.getBoundingClientRect();
      const localX = clientX - rect.left - metrics.offsetX;
      const localY = clientY - rect.top - metrics.offsetY;

      const x = localX / metrics.scale;
      const y = localY / metrics.scale;

      return {
        x: Math.min(Math.max(x, 0), image.naturalWidth),
        y: Math.min(Math.max(y, 0), image.naturalHeight),
      };
    },
    [metrics],
  );

  const handlePointerDown = (index: number) => (event: React.PointerEvent) => {
    event.preventDefault();
    draggingIndexRef.current = index;
    setActiveIndex(index);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    const index = draggingIndexRef.current;
    if (index === null) {
      return;
    }

    const nextPoint = toImagePoint(event.clientX, event.clientY);
    if (!nextPoint) {
      return;
    }

    const nextCorners = corners.map((corner, cornerIndex) =>
      cornerIndex === index ? nextPoint : corner,
    );
    onChange(nextCorners);
  };

  const handlePointerUp = (event: React.PointerEvent) => {
    if (draggingIndexRef.current !== null) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    draggingIndexRef.current = null;
    setActiveIndex(null);
  };

  const polygonPoints = corners
    .map((corner) => {
      const display = toDisplayPoint(corner);
      return `${display.x},${display.y}`;
    })
    .join(' ');

  return (
    <div
      ref={containerRef}
      className="document-scanner-editor"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <img
        ref={imageRef}
        src={imageSrc}
        alt=""
        className="document-scanner-editor__image"
        onLoad={updateMetrics}
        draggable={false}
      />

      {metrics && containerSize.width > 0 && containerSize.height > 0 && (
        <svg
          className="document-scanner-editor__overlay"
          viewBox={`0 0 ${containerSize.width} ${containerSize.height}`}
          width={containerSize.width}
          height={containerSize.height}
        >
          <polygon
            className="document-scanner-editor__polygon"
            points={polygonPoints}
          />

          {corners.map((corner, index) => {
            const display = toDisplayPoint(corner);
            const isActive = activeIndex === index;

            return (
              <circle
                key={index}
                className={`document-scanner-editor__handle${
                  isActive ? ' document-scanner-editor__handle--active' : ''
                }`}
                cx={display.x}
                cy={display.y}
                r={HANDLE_RADIUS}
                onPointerDown={handlePointerDown(index)}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
};

export default CornerEditor;
