import React from 'react';
import { useIntl } from '@umijs/max';
import styles from './Ribbon.module.less';

interface LayoutTabProps {
  marginSize: 'standard' | 'compact' | 'wide';
  onMarginChange: (size: 'standard' | 'compact' | 'wide') => void;
  orientation: 'portrait' | 'landscape';
  onOrientationChange: (orientation: 'portrait' | 'landscape') => void;
  pageBgColor: 'white' | 'sepia' | 'ivory';
  onPageBgColorChange: (color: 'white' | 'sepia' | 'ivory') => void;
  watermark: 'none' | 'draft' | 'urgent' | 'confidential';
  onWatermarkChange: (watermark: 'none' | 'draft' | 'urgent' | 'confidential') => void;
  isRtl?: boolean;
}

export const LayoutTab: React.FC<LayoutTabProps> = ({
  marginSize,
  onMarginChange,
  orientation,
  onOrientationChange,
  pageBgColor,
  onPageBgColorChange,
  watermark,
  onWatermarkChange,
  isRtl = false,
}) => {
  const { formatMessage } = useIntl();

  const formatKey = (key: string) => `officialLetter.layout.${key}`;

  return (
    <div className={styles.tabContent}>
      {/* Margins */}
      <div className={styles.group}>
        <button
          className={`${styles.iconButton} ${marginSize === 'compact' ? styles.active : ''}`}
          onClick={() => onMarginChange('compact')}
          title={formatMessage({ id: formatKey('marginCompact') })}
        >
          ◅◽▶
        </button>
        <button
          className={`${styles.iconButton} ${marginSize === 'standard' ? styles.active : ''}`}
          onClick={() => onMarginChange('standard')}
          title={formatMessage({ id: formatKey('marginStandard') })}
        >
          ◀◽▶
        </button>
        <button
          className={`${styles.iconButton} ${marginSize === 'wide' ? styles.active : ''}`}
          onClick={() => onMarginChange('wide')}
          title={formatMessage({ id: formatKey('marginWide') })}
        >
          ◁◽▷
        </button>
      </div>

      {/* Orientation */}
      <div className={styles.group}>
        <button
          className={`${styles.iconButton} ${orientation === 'portrait' ? styles.active : ''}`}
          onClick={() => onOrientationChange('portrait')}
          title={formatMessage({ id: formatKey('portrait') })}
        >
          ⊟
        </button>
        <button
          className={`${styles.iconButton} ${orientation === 'landscape' ? styles.active : ''}`}
          onClick={() => onOrientationChange('landscape')}
          title={formatMessage({ id: formatKey('landscape') })}
        >
          ⊞
        </button>
      </div>

      {/* Paper Color */}
      <div className={styles.group}>
        <button
          className={`${styles.iconButton} ${pageBgColor === 'white' ? styles.active : ''}`}
          onClick={() => onPageBgColorChange('white')}
          style={{ backgroundColor: 'white', color: '#1f2937' }}
          title={formatMessage({ id: formatKey('colorWhite') })}
        >
          ■
        </button>
        <button
          className={`${styles.iconButton} ${pageBgColor === 'sepia' ? styles.active : ''}`}
          onClick={() => onPageBgColorChange('sepia')}
          style={{ backgroundColor: '#fcf8f2' }}
          title={formatMessage({ id: formatKey('colorSepia') })}
        >
          ■
        </button>
        <button
          className={`${styles.iconButton} ${pageBgColor === 'ivory' ? styles.active : ''}`}
          onClick={() => onPageBgColorChange('ivory')}
          style={{ backgroundColor: '#fafaf0' }}
          title={formatMessage({ id: formatKey('colorIvory') })}
        >
          ■
        </button>
      </div>

      {/* Watermark */}
      <div className={styles.group}>
        <select
          value={watermark}
          onChange={(e) => onWatermarkChange(e.target.value as any)}
          className={styles.dropdown}
          title={formatMessage({ id: formatKey('watermarkTooltip') })}
        >
          <option value="none">{formatMessage({ id: formatKey('watermarkNone') })}</option>
          <option value="draft">{formatMessage({ id: formatKey('watermarkDraft') })}</option>
          <option value="urgent">{formatMessage({ id: formatKey('watermarkUrgent') })}</option>
          <option value="confidential">{formatMessage({ id: formatKey('watermarkConfidential') })}</option>
        </select>
      </div>
    </div>
  );
};

export default LayoutTab;
