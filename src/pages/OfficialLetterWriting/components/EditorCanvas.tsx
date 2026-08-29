import React, { useRef, useEffect } from 'react';
import styles from './EditorCanvas.module.less';

interface EditorCanvasProps {
  content: string;
  onContentChange: (html: string) => void;
  onStyleUpdate: (activeStyles: Record<string, boolean>) => void;
  isWordLayout: boolean;
  marginSize: 'standard' | 'compact' | 'wide';
  orientation: 'portrait' | 'landscape';
  pageBgColor: 'white' | 'sepia' | 'ivory';
  watermark: 'none' | 'draft' | 'urgent' | 'confidential';
  fontFamily: string;
  lineHeight: '1.15' | '1.5' | '2';
  isRtl: boolean;
}

export const EditorCanvas: React.FC<EditorCanvasProps> = ({
  content,
  onContentChange,
  onStyleUpdate,
  isWordLayout,
  marginSize,
  orientation,
  pageBgColor,
  watermark,
  fontFamily,
  lineHeight,
  isRtl,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = content || '';
    }
  }, [content]);

  const handleInput = () => {
    if (editorRef.current) {
      onContentChange(editorRef.current.innerHTML);
    }
  };

  const handleBlur = () => {
    if (editorRef.current) {
      const currentHtml = editorRef.current.innerHTML;
      const cleaned = currentHtml
        .replace(/<p><br\s*\/?><\/p>/g, '')
        .trim();
      if (cleaned !== currentHtml) {
        editorRef.current.innerHTML = cleaned;
        onContentChange(cleaned);
      }
    }
  };

  const updateActiveStyles = () => {
    if (editorRef.current) {
      onStyleUpdate({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikethrough: document.queryCommandState('strikeThrough'),
        insertOrderedList: document.queryCommandState('insertOrderedList'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList'),
      });
    }
  };

  const getMarginClass = (): string => {
    switch (marginSize) {
      case 'compact':
        return styles.marginCompact;
      case 'wide':
        return styles.marginWide;
      default:
        return styles.marginStandard;
    }
  };

  const getBgColorClass = (): string => {
    switch (pageBgColor) {
      case 'sepia':
        return styles.bgSepia;
      case 'ivory':
        return styles.bgIvory;
      default:
        return styles.bgWhite;
    }
  };

  const watermarkText = () => {
    switch (watermark) {
      case 'draft':
        return 'DRAFT';
      case 'urgent':
        return 'URGENT';
      case 'confidential':
        return 'CONFIDENTIAL';
      default:
        return '';
    }
  };

  return (
    <div className={`${styles.container} ${isWordLayout ? styles.wordLayout : styles.normalLayout}`}>
      <div
        className={`${styles.paper} ${getBgColorClass()} ${getMarginClass()} ${
          orientation === 'landscape' ? styles.landscape : styles.portrait
        }`}
      >
        {watermark !== 'none' && (
          <div className={styles.watermark}>
            <div className={styles.watermarkText}>{watermarkText()}</div>
          </div>
        )}

        <div
          ref={editorRef}
          contentEditable
          className={`${styles.editor} ${styles[fontFamily] || styles.georgia}`}
          onInput={handleInput}
          onBlur={handleBlur}
          onKeyUp={updateActiveStyles}
          onMouseUp={updateActiveStyles}
          style={{
            direction: isRtl ? 'rtl' : 'ltr',
            lineHeight: lineHeight,
          }}
          suppressContentEditableWarning
        />
      </div>
    </div>
  );
};

export default EditorCanvas;
