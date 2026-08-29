import React, { useCallback, useRef } from 'react';
import { PageContainer } from '@ant-design/pro-components';
import { useIntl, getLocale } from '@umijs/max';
import { message } from 'antd';
import Ribbon from './components/Ribbon';
import EditorCanvas from './components/EditorCanvas';
import TableModal from './components/TableModal';
import { useDocumentEditor } from './hooks/useDocumentEditor';
import { useDocxExport } from './hooks/useDocxExport';
import { useDocxImport } from './hooks/useDocxImport';
import { formatDateToday, generateReferenceNumber } from './utils/formatting';
import styles from './index.module.less';

const OfficialLetterWriting: React.FC = () => {
  const { formatMessage } = useIntl();
  const locale = getLocale();
  const isRtl = locale.startsWith('ar');
  const editorRef = useRef<HTMLDivElement>(null);

  const documentState = useDocumentEditor();
  const { exportAsWord } = useDocxExport();
  const { importDocx } = useDocxImport();

  const [activeTab, setActiveTab] = React.useState<'home' | 'insert' | 'layout' | 'review' | 'file'>('home');
  const [showTableModal, setShowTableModal] = React.useState(false);

  // Handle editor commands
  const handleCommand = useCallback((command: string, arg: string = '') => {
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand(command, false, arg);
    updateActiveStyles();
  }, []);

  const updateActiveStyles = () => {
    documentState.updateActiveStyles({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikethrough: document.queryCommandState('strikeThrough'),
      insertOrderedList: document.queryCommandState('insertOrderedList'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList'),
    });
  };

  // Insert Table
  const insertTable = useCallback((rows: number, cols: number) => {
    let tableHtml = '<table style="width: 100%; border-collapse: collapse; margin: 16px 0;"><thead><tr style="background-color: #f1f5f9;">';

    for (let c = 1; c <= cols; c++) {
      tableHtml += `<th style="border: 1px solid #cbd5e1; padding: 8px; font-weight: bold;">Column ${c}</th>`;
    }
    tableHtml += '</tr></thead><tbody>';

    for (let r = 1; r <= rows; r++) {
      tableHtml += '<tr>';
      for (let c = 1; c <= cols; c++) {
        tableHtml += `<td style="border: 1px solid #cbd5e1; padding: 8px;">Cell ${r}-${c}</td>`;
      }
      tableHtml += '</tr>';
    }

    tableHtml += '</tbody></table>';
    handleCommand('insertHTML', tableHtml);
  }, [handleCommand]);

  // Insert Official Header
  const insertOfficialHeader = useCallback(() => {
    const todayDate = formatDateToday(locale);
    const refNumber = generateReferenceNumber();

    const headerHtml = `
      <div style="border-bottom: 2px double #1f2937; padding-bottom: 16px; margin-bottom: 24px;">
        <table style="width: 100%; border-collapse: collapse; border: none !important;">
          <tr style="border: none !important;">
            <td style="width: 30%; border: none !important; font-size: 11px; vertical-align: top; text-align: ${isRtl ? 'right' : 'left'};">
              <div><strong>${formatMessage({ id: 'officialLetter.defaults.refNumber' })}</strong> ${refNumber}</div>
              <div><strong>${formatMessage({ id: 'officialLetter.defaults.date' })}</strong> ${todayDate}</div>
              <div><strong>${formatMessage({ id: 'officialLetter.defaults.attachments' })}</strong> ${formatMessage({ id: 'officialLetter.defaults.noAttachments' })}</div>
            </td>
            <td style="width: 40%; border: none !important; text-align: center; vertical-align: top;">
              <h2 style="font-size: 16px; font-weight: bold; margin: 0; color: #1f2937;">${formatMessage({ id: 'officialLetter.defaults.systemTitle' })}</h2>
              <h3 style="font-size: 12px; font-weight: bold; margin: 4px 0 0 0; color: #64748b;">${formatMessage({ id: 'officialLetter.defaults.platformTitle' })}</h3>
            </td>
            <td style="width: 30%; border: none !important; text-align: ${isRtl ? 'left' : 'right'}; vertical-align: top; font-size: 10px; color: #94a3b8;">
              ${formatMessage({ id: 'officialLetter.defaults.approvedDocument' })}
            </td>
          </tr>
        </table>
      </div>
      <p><strong>${formatMessage({ id: 'officialLetter.defaults.greeting' })}</strong></p>
      <p>${formatMessage({ id: 'officialLetter.defaults.bodyText' })}</p>
    `;
    handleCommand('insertHTML', headerHtml);
  }, [locale, isRtl, handleCommand, formatMessage]);

  // Insert Signature Block
  const insertSignatureBlock = useCallback(() => {
    const signatureHtml = `
      <div style="margin-top: 40px; border-top: 1px dashed #cbd5e1; padding-top: 16px;">
        <table style="width: 100%; border-collapse: collapse; border: none !important;">
          <tr style="border: none !important;">
            <td style="width: 50%; border: none !important; font-size: 11px; color: #64748b; text-align: ${isRtl ? 'right' : 'left'};">
              <strong>${formatMessage({ id: 'officialLetter.signature.authorTitle' })}</strong><br/>
              ${formatMessage({ id: 'officialLetter.signature.authorPlaceholder' })}<br/>
              <small>${formatMessage({ id: 'officialLetter.signature.authorStatus' })}</small>
            </td>
            <td style="width: 50%; border: none !important; font-size: 11px; color: #64748b; text-align: ${isRtl ? 'left' : 'right'};">
              <strong>${formatMessage({ id: 'officialLetter.signature.approverTitle' })}</strong><br/>
              ${formatMessage({ id: 'officialLetter.signature.approverPlaceholder' })}<br/>
              <small>${formatMessage({ id: 'officialLetter.signature.approverStatus' })}</small>
            </td>
          </tr>
        </table>
      </div>
    `;
    handleCommand('insertHTML', signatureHtml);
  }, [isRtl, handleCommand, formatMessage]);

  // Insert Divider
  const insertDivider = useCallback(() => {
    handleCommand('insertHorizontalRule');
  }, [handleCommand]);

  // Insert Today's Date
  const insertDate = useCallback(() => {
    const todayDate = formatDateToday(locale);
    handleCommand('insertHTML', `<span><strong>${todayDate}</strong></span>`);
  }, [locale, handleCommand]);

  // Print
  const handlePrint = useCallback(() => {
    const editor = document.querySelector('[contenteditable="true"]') as HTMLDivElement;
    if (!editor) return;

    const printContent = editor.innerHTML;
    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      message.warning(formatMessage({ id: 'officialLetter.alerts.popupBlockWarning' }));
      return;
    }

    const margin = 
      documentState.marginSize === 'compact' ? '1.5cm' :
      documentState.marginSize === 'wide' ? '3.5cm' :
      '2.5cm';

    printWindow.document.write(`
      <html>
        <head>
          <title>${formatMessage({ id: 'officialLetter.header.title' })}</title>
          <style>
            @page { 
              size: A4 ${documentState.orientation}; 
              margin: ${margin};
            }
            body {
              font-family: Georgia, serif;
              direction: ${isRtl ? 'rtl' : 'ltr'};
              text-align: ${isRtl ? 'right' : 'left'};
              line-height: ${documentState.lineHeight};
              font-size: 12pt;
              color: #1f2937;
            }
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: ${isRtl ? 'right' : 'left'}; }
            th { background-color: #f1f5f9; }
            h1, h2, h3, h4, h5, h6 { page-break-after: avoid; }
            .signature-block { page-break-inside: avoid; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          ${printContent}
        </body>
      </html>
    `);
    printWindow.document.close();
  }, [documentState, isRtl, formatMessage]);

  // Copy Text
  const handleCopyText = useCallback(() => {
    const editor = document.querySelector('[contenteditable="true"]') as HTMLDivElement;
    if (!editor) return;

    const plainText = editor.innerText || '';
    navigator.clipboard.writeText(plainText);
    message.success(formatMessage({ id: 'officialLetter.alerts.copySuccess' }));
  }, [formatMessage]);

  // Export as Word
  const handleExport = useCallback(() => {
    const editor = document.querySelector('[contenteditable="true"]') as HTMLDivElement;
    if (!editor) return;

    const filename = `official_letter_${Date.now()}`;
    exportAsWord(editor.innerHTML, filename, {
      marginSize: documentState.marginSize,
      orientation: documentState.orientation,
      pageBgColor: documentState.pageBgColor,
      locale,
    });
  }, [documentState, locale, exportAsWord]);

  // Import Word Document
  const handleImportDocument = useCallback(
    (file: File) => {
      importDocx(
        file,
        (html) => {
          documentState.updateContent(html);
          message.success(formatMessage({ id: 'officialLetter.file.uploadDocx' }));
          setActiveTab('home');
        },
        (error) => {
          message.error(formatMessage({ id: 'officialLetter.alerts.importError' }));
          console.error(error);
        },
      );
    },
    [importDocx, documentState, formatMessage],
  );

  // Clear Document
  const handleClear = useCallback(() => {
    if (window.confirm(formatMessage({ id: 'officialLetter.alerts.clearConfirm' }))) {
      documentState.clearDocument();
    }
  }, [documentState, formatMessage]);

  return (
    <PageContainer ghost className={styles.container}>
      <div className={styles.editorContainer}>
        {/* Ribbon */}
        <Ribbon
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onCommand={handleCommand}
          activeStyles={documentState.activeStyles}
          fontSize={documentState.fontSize}
          onFontSizeChange={(size) => documentState.updateStyle('fontSize', size)}
          fontFamily={documentState.fontFamily}
          onFontFamilyChange={(font) => documentState.updateStyle('fontFamily', font)}
          lineHeight={documentState.lineHeight}
          onLineHeightChange={(height) => documentState.updateStyle('lineHeight', height)}
          textColor={documentState.textColor}
          onTextColorChange={(color) => documentState.updateStyle('textColor', color)}
          highlightColor={documentState.highlightColor}
          onHighlightColorChange={(color) => documentState.updateStyle('highlightColor', color)}
          marginSize={documentState.marginSize}
          onMarginChange={(size) => documentState.updateStyle('marginSize', size)}
          orientation={documentState.orientation}
          onOrientationChange={(orientation) => documentState.updateStyle('orientation', orientation)}
          pageBgColor={documentState.pageBgColor}
          onPageBgColorChange={(color) => documentState.updateStyle('pageBgColor', color)}
          watermark={documentState.watermark}
          onWatermarkChange={(watermark) => documentState.updateStyle('watermark', watermark)}
          content={documentState.content}
          onTableClick={() => setShowTableModal(true)}
          onInsertHeader={insertOfficialHeader}
          onInsertSignature={insertSignatureBlock}
          onInsertDivider={insertDivider}
          onInsertDate={insertDate}
          onPrint={handlePrint}
          onCopyText={handleCopyText}
          onUpload={handleImportDocument}
          onExport={handleExport}
          onClear={handleClear}
          isWordLayout={documentState.isWordLayout}
          onToggleFullscreen={documentState.toggleFullscreen}
          isRtl={isRtl}
        />

        {/* Editor Canvas - Content Area */}
        <div className={styles.editorContent} style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
          <EditorCanvas
            content={documentState.content}
            onContentChange={(html) => documentState.updateContent(html)}
            onStyleUpdate={documentState.updateActiveStyles}
            isWordLayout={documentState.isWordLayout}
            marginSize={documentState.marginSize}
            orientation={documentState.orientation}
            pageBgColor={documentState.pageBgColor}
            watermark={documentState.watermark}
            fontFamily={documentState.fontFamily}
            lineHeight={documentState.lineHeight}
            isRtl={isRtl}
          />
        </div>

        {/* Table Modal */}
        <TableModal
          isVisible={showTableModal}
          onClose={() => setShowTableModal(false)}
          onInsert={insertTable}
          isRtl={isRtl}
        />
      </div>
    </PageContainer>
  );
};

export default OfficialLetterWriting;
