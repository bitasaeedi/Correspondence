import React from 'react';
import { useIntl } from '@umijs/max';
import styles from './Ribbon.module.less';
import HomeTab from './HomeTab';
import InsertTab from './InsertTab';
import LayoutTab from './LayoutTab';
import ReviewTab from './ReviewTab';
import FileTab from './FileTab';

type TabType = 'home' | 'insert' | 'layout' | 'review' | 'file';

interface RibbonProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  onCommand: (command: string, arg?: string) => void;
  activeStyles: Record<string, boolean>;
  fontSize: string;
  onFontSizeChange: (size: string) => void;
  fontFamily: string;
  onFontFamilyChange: (font: string) => void;
  lineHeight: '1.15' | '1.5' | '2';
  onLineHeightChange: (height: '1.15' | '1.5' | '2') => void;
  textColor: string;
  onTextColorChange: (color: string) => void;
  highlightColor: string;
  onHighlightColorChange: (color: string) => void;
  marginSize: 'standard' | 'compact' | 'wide';
  onMarginChange: (size: 'standard' | 'compact' | 'wide') => void;
  orientation: 'portrait' | 'landscape';
  onOrientationChange: (orientation: 'portrait' | 'landscape') => void;
  pageBgColor: 'white' | 'sepia' | 'ivory';
  onPageBgColorChange: (color: 'white' | 'sepia' | 'ivory') => void;
  watermark: 'none' | 'draft' | 'urgent' | 'confidential';
  onWatermarkChange: (watermark: 'none' | 'draft' | 'urgent' | 'confidential') => void;
  content: string;
  onTableClick: () => void;
  onInsertHeader: () => void;
  onInsertSignature: () => void;
  onInsertDivider: () => void;
  onInsertDate: () => void;
  onPrint: () => void;
  onCopyText: () => void;
  onUpload: (file: File) => void;
  onExport: () => void;
  onClear: () => void;
  isWordLayout: boolean;
  onToggleFullscreen: () => void;
  isRtl?: boolean;
}

export const Ribbon: React.FC<RibbonProps> = ({
  activeTab,
  onTabChange,
  onCommand,
  activeStyles,
  fontSize,
  onFontSizeChange,
  fontFamily,
  onFontFamilyChange,
  lineHeight,
  onLineHeightChange,
  textColor,
  onTextColorChange,
  highlightColor,
  onHighlightColorChange,
  marginSize,
  onMarginChange,
  orientation,
  onOrientationChange,
  pageBgColor,
  onPageBgColorChange,
  watermark,
  onWatermarkChange,
  content,
  onTableClick,
  onInsertHeader,
  onInsertSignature,
  onInsertDivider,
  onInsertDate,
  onPrint,
  onCopyText,
  onUpload,
  onExport,
  onClear,
  isWordLayout,
  onToggleFullscreen,
  isRtl = false,
}) => {
  const { formatMessage } = useIntl();

  const tabs = [
    { id: 'home', label: formatMessage({ id: 'officialLetter.tabs.home' }) },
    { id: 'insert', label: formatMessage({ id: 'officialLetter.tabs.insert' }) },
    { id: 'layout', label: formatMessage({ id: 'officialLetter.tabs.layout' }) },
    { id: 'review', label: formatMessage({ id: 'officialLetter.tabs.review' }) },
    { id: 'file', label: formatMessage({ id: 'officialLetter.tabs.file' }) },
  ];

  return (
    <>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <div className={styles.title}>{formatMessage({ id: 'officialLetter.header.title' })}</div>
        </div>
        <div className={styles.actions}>
          <button className={styles.exportButton} onClick={onExport}>
            📥 {formatMessage({ id: 'officialLetter.header.exportWord' })}
          </button>
          <button className={styles.fullscreenButton} onClick={onToggleFullscreen}>
            {isWordLayout ? '⛔' : '⛔'}
          </button>
        </div>
      </div>

      {/* Ribbon Tabs */}
      <div className={styles.ribbon}>
        <div className={styles.tabs}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`${styles.tab} ${activeTab === tab.id ? styles.active : ''}`}
              onClick={() => onTabChange(tab.id as TabType)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'home' && (
          <HomeTab
            onCommand={onCommand}
            activeStyles={activeStyles}
            fontSize={fontSize}
            onFontSizeChange={onFontSizeChange}
            fontFamily={fontFamily}
            onFontFamilyChange={onFontFamilyChange}
            lineHeight={lineHeight}
            onLineHeightChange={onLineHeightChange}
            textColor={textColor}
            onTextColorChange={onTextColorChange}
            highlightColor={highlightColor}
            onHighlightColorChange={onHighlightColorChange}
            isRtl={isRtl}
          />
        )}

        {activeTab === 'insert' && (
          <InsertTab
            onTableClick={onTableClick}
            onInsertHeader={onInsertHeader}
            onInsertSignature={onInsertSignature}
            onInsertDivider={onInsertDivider}
            onInsertDate={onInsertDate}
            isRtl={isRtl}
          />
        )}

        {activeTab === 'layout' && (
          <LayoutTab
            marginSize={marginSize}
            onMarginChange={onMarginChange}
            orientation={orientation}
            onOrientationChange={onOrientationChange}
            pageBgColor={pageBgColor}
            onPageBgColorChange={onPageBgColorChange}
            watermark={watermark}
            onWatermarkChange={onWatermarkChange}
            isRtl={isRtl}
          />
        )}

        {activeTab === 'review' && (
          <ReviewTab content={content} onPrint={onPrint} onCopyText={onCopyText} isRtl={isRtl} />
        )}

        {activeTab === 'file' && (
          <FileTab onUpload={onUpload} onExport={onExport} onClear={onClear} isRtl={isRtl} />
        )}
      </div>
    </>
  );
};

export default Ribbon;
