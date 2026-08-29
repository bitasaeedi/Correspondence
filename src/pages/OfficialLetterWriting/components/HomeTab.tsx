import React, { useState } from 'react';
import { useIntl } from '@umijs/max';
import styles from './Ribbon.module.less';

interface HomeTabProps {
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
  isRtl?: boolean;
}

const fontSizeOptions = [
  { value: '1', label: 'Small (10pt)' },
  { value: '2', label: 'Compact (11pt)' },
  { value: '3', label: 'Normal (12pt)' },
  { value: '4', label: 'Subheading (14pt)' },
  { value: '5', label: 'Medium Title (18pt)' },
  { value: '6', label: 'Main Heading (24pt)' },
];

const fontFamilyOptions = [
  { value: 'georgia', label: 'Georgia' },
  { value: 'arial', label: 'Arial' },
  { value: 'times', label: 'Times New Roman' },
  { value: 'courier', label: 'Courier New' },
  { value: 'calibri', label: 'Calibri (Body)' },
];

const fontColors = ['#000000', '#1e293b', '#2b579a', '#107c41', '#b91c1c', '#ea580c', '#8b5cf6', '#475569', '#ec4899', '#0d9488'];
const highlightColors = ['transparent', '#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#fed7aa', '#ddd6fe', '#c5f2f2', '#fecdd3', '#e2e8f0'];

export const HomeTab: React.FC<HomeTabProps> = ({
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
  isRtl = false,
}) => {
  const { formatMessage } = useIntl();
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);

  const formatKey = (key: string) => `officialLetter.home.${key}`;

  return (
    <div className={styles.tabContent}>
      {/* Undo/Redo */}
      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={() => onCommand('undo')}
          title={formatMessage({ id: formatKey('undo') })}
        >
          ↶
        </button>
        <button
          className={styles.iconButton}
          onClick={() => onCommand('redo')}
          title={formatMessage({ id: formatKey('redo') })}
        >
          ↷
        </button>
      </div>

      {/* Font Selection */}
      <div className={styles.group}>
        <select
          value={fontFamily}
          onChange={(e) => onFontFamilyChange(e.target.value)}
          className={styles.dropdown}
          title={formatMessage({ id: formatKey('fontFamily') })}
        >
          {fontFamilyOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={fontSize}
          onChange={(e) => {
            onFontSizeChange(e.target.value);
            onCommand('fontSize', e.target.value);
          }}
          className={styles.dropdown}
          title={formatMessage({ id: formatKey('fontSize') })}
        >
          {fontSizeOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Text Formatting */}
      <div className={styles.group}>
        <button
          className={`${styles.iconButton} ${activeStyles.bold ? styles.active : ''}`}
          onClick={() => onCommand('bold')}
          title={formatMessage({ id: formatKey('bold') })}
        >
          <strong>B</strong>
        </button>
        <button
          className={`${styles.iconButton} ${activeStyles.italic ? styles.active : ''}`}
          onClick={() => onCommand('italic')}
          title={formatMessage({ id: formatKey('italic') })}
        >
          <em>I</em>
        </button>
        <button
          className={`${styles.iconButton} ${activeStyles.underline ? styles.active : ''}`}
          onClick={() => onCommand('underline')}
          title={formatMessage({ id: formatKey('underline') })}
        >
          <u>U</u>
        </button>
        <button
          className={`${styles.iconButton} ${activeStyles.strikethrough ? styles.active : ''}`}
          onClick={() => onCommand('strikeThrough')}
          title={formatMessage({ id: formatKey('strikethrough') })}
        >
          <s>S</s>
        </button>
      </div>

      {/* Alignment */}
      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={() => onCommand('justifyRight')}
          title={formatMessage({ id: formatKey('alignRight') })}
        >
          ⇤
        </button>
        <button
          className={styles.iconButton}
          onClick={() => onCommand('justifyCenter')}
          title={formatMessage({ id: formatKey('alignCenter') })}
        >
          ≡
        </button>
        <button
          className={styles.iconButton}
          onClick={() => onCommand('justifyLeft')}
          title={formatMessage({ id: formatKey('alignLeft') })}
        >
          ⇥
        </button>
        <button
          className={styles.iconButton}
          onClick={() => onCommand('justifyFull')}
          title={formatMessage({ id: formatKey('alignJustify') })}
        >
          ∷
        </button>
      </div>

      {/* Lists */}
      <div className={styles.group}>
        <button
          className={`${styles.iconButton} ${activeStyles.insertUnorderedList ? styles.active : ''}`}
          onClick={() => onCommand('insertUnorderedList')}
          title={formatMessage({ id: formatKey('bulletList') })}
        >
          •
        </button>
        <button
          className={`${styles.iconButton} ${activeStyles.insertOrderedList ? styles.active : ''}`}
          onClick={() => onCommand('insertOrderedList')}
          title={formatMessage({ id: formatKey('orderedList') })}
        >
          1.
        </button>

        <select
          value={lineHeight}
          onChange={(e) => onLineHeightChange(e.target.value as '1.15' | '1.5' | '2')}
          className={styles.dropdown}
          title={formatMessage({ id: formatKey('lineHeight') })}
        >
          <option value="1.15">1.15</option>
          <option value="1.5">1.5</option>
          <option value="2">2.0</option>
        </select>
      </div>

      {/* Colors */}
      <div className={styles.group}>
        <div className={styles.colorPickerContainer}>
          <button
            className={styles.colorButton}
            onClick={() => {
              setShowColorPicker(!showColorPicker);
              setShowHighlightPicker(false);
            }}
            style={{ backgroundColor: textColor }}
            title={formatMessage({ id: formatKey('fontColor') })}
          />
          {showColorPicker && (
            <div className={styles.colorGrid}>
              {fontColors.map((color) => (
                <button
                  key={color}
                  className={styles.colorOption}
                  style={{ backgroundColor: color }}
                  onClick={() => {
                    onTextColorChange(color);
                    onCommand('foreColor', color);
                    setShowColorPicker(false);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className={styles.colorPickerContainer}>
          <button
            className={styles.colorButton}
            onClick={() => {
              setShowHighlightPicker(!showHighlightPicker);
              setShowColorPicker(false);
            }}
            style={{ backgroundColor: highlightColor || '#fef08a' }}
            title={formatMessage({ id: formatKey('highlight') })}
          />
          {showHighlightPicker && (
            <div className={styles.colorGrid}>
              {highlightColors.map((color) => (
                <button
                  key={color}
                  className={styles.colorOption}
                  style={{ backgroundColor: color || '#fff' }}
                  onClick={() => {
                    onHighlightColorChange(color);
                    onCommand('hiliteColor', color);
                    setShowHighlightPicker(false);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Clear Formatting */}
      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={() => onCommand('removeFormat')}
          title={formatMessage({ id: formatKey('clearFormatting') })}
        >
          ✕
        </button>
      </div>
    </div>
  );
};

export default HomeTab;
