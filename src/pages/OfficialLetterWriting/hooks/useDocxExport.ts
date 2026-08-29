import { useCallback } from 'react';

interface ExportOptions {
  marginSize: 'standard' | 'compact' | 'wide';
  orientation: 'portrait' | 'landscape';
  pageBgColor: 'white' | 'sepia' | 'ivory';
  locale: string;
}

export const useDocxExport = () => {
  const getMarginValue = useCallback((marginSize: string): string => {
    switch (marginSize) {
      case 'compact':
        return '1.5cm';
      case 'wide':
        return '3.5cm';
      default:
        return '2.5cm';
    }
  }, []);

  const exportAsWord = useCallback(
    (content: string, filename: string, options: ExportOptions) => {
      const margin = getMarginValue(options.marginSize);
      const isRtl = options.locale.startsWith('ar');

      const htmlContent = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" 
              xmlns:w="urn:schemas-microsoft-com:office:word" 
              xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8">
          <title>${filename}</title>
          <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>100</w:Zoom>
              <w:DoNotOptimizeForBrowser/>
            </w:WordDocument>
          </xml>
          <![endif]-->
          <style>
            @page {
              size: A4 ${options.orientation};
              margin: ${margin};
            }
            body {
              font-family: 'Calibri', 'Segoe UI', Arial, sans-serif;
              direction: ${isRtl ? 'rtl' : 'ltr'};
              text-align: ${isRtl ? 'right' : 'left'};
              line-height: 1.5;
              font-size: 12pt;
              color: #1f2937;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 18px 0;
            }
            table, th, td {
              border: 1px solid #cbd5e1;
            }
            th, td {
              padding: 10px;
              text-align: ${isRtl ? 'right' : 'left'};
            }
            th {
              background-color: #f1f5f9;
              font-weight: bold;
            }
            p {
              margin: 0 0 12px 0;
            }
            h1, h2, h3, h4, h5, h6 {
              margin: 12px 0;
              page-break-after: avoid;
            }
            .signature-block {
              margin-top: 40px;
              border-top: 1px dashed #cbd5e1;
              padding-top: 16px;
              page-break-inside: avoid;
            }
          </style>
        </head>
        <body>
          ${content}
        </body>
        </html>
      `;

      const blob = new Blob(['﻿' + htmlContent], {
        type: 'application/msword;charset=utf-8',
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename.endsWith('.doc') ? filename : `${filename}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    [getMarginValue],
  );

  return { exportAsWord };
};
