import { useState, useCallback } from 'react';

export interface DocumentState {
  content: string;
  activeStyles: Record<string, boolean>;
  fontSize: string;
  fontFamily: string;
  lineHeight: '1.15' | '1.5' | '2';
  textColor: string;
  highlightColor: string;
  marginSize: 'standard' | 'compact' | 'wide';
  orientation: 'portrait' | 'landscape';
  pageBgColor: 'white' | 'sepia' | 'ivory';
  watermark: 'none' | 'draft' | 'urgent' | 'confidential';
  isWordLayout: boolean;
  showColorPicker: boolean;
  showHighlightPicker: boolean;
}

export const useDocumentEditor = (initialContent: string = '') => {
  const [state, setState] = useState<DocumentState>({
    content: initialContent,
    activeStyles: {
      bold: false,
      italic: false,
      underline: false,
      strikethrough: false,
      insertOrderedList: false,
      insertUnorderedList: false,
    },
    fontSize: '3',
    fontFamily: 'georgia',
    lineHeight: '1.5',
    textColor: '#1f2937',
    highlightColor: 'transparent',
    marginSize: 'standard',
    orientation: 'portrait',
    pageBgColor: 'white',
    watermark: 'none',
    isWordLayout: true,
    showColorPicker: false,
    showHighlightPicker: false,
  });

  const updateContent = useCallback((content: string) => {
    setState((prev) => ({ ...prev, content }));
  }, []);

  const updateStyle = useCallback((key: keyof DocumentState, value: any) => {
    setState((prev) => ({ ...prev, [key]: value }));
  }, []);

  const updateActiveStyles = useCallback((styles: Record<string, boolean>) => {
    setState((prev) => ({ ...prev, activeStyles: styles }));
  }, []);

  const toggleFullscreen = useCallback(() => {
    setState((prev) => ({ ...prev, isWordLayout: !prev.isWordLayout }));
  }, []);

  const clearDocument = useCallback(() => {
    setState((prev) => ({ ...prev, content: '' }));
  }, []);

  return {
    ...state,
    updateContent,
    updateStyle,
    updateActiveStyles,
    toggleFullscreen,
    clearDocument,
  };
};
