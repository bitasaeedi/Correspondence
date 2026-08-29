import { useCallback } from 'react';

export const useDocxImport = () => {
  const importDocx = useCallback(
    (file: File, onSuccess: (html: string) => void, onError: (error: string) => void) => {
      if (!file) {
        onError('No file selected');
        return;
      }

      const reader = new FileReader();

      reader.onload = async (event) => {
        try {
          const arrayBuffer = event.target?.result as ArrayBuffer;
          if (!arrayBuffer) {
            onError('Failed to read file');
            return;
          }

          // Try to extract text from docx (basic implementation)
          // For more complex parsing, mammoth or similar library would be needed
          const text = await extractTextFromDocx(arrayBuffer);

          if (text) {
            // Convert plain text to HTML paragraphs
            const html = text
              .split('\n')
              .filter((line) => line.trim())
              .map((line) => `<p>${line}</p>`)
              .join('');

            onSuccess(html);
          } else {
            onError('Could not extract text from document');
          }
        } catch (err) {
          onError(`Import failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
        }
      };

      reader.onerror = () => {
        onError('Failed to read file');
      };

      reader.readAsArrayBuffer(file);
    },
    [],
  );

  return { importDocx };
};

// Basic text extraction from DOCX (ZIP-based format)
async function extractTextFromDocx(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    // Create a decoder for UTF-8
    const view = new Uint8Array(arrayBuffer);
    const decoder = new TextDecoder('utf-8');

    // DOCX files are ZIP archives. Look for document.xml content
    // This is a simplified approach - for production, use mammoth.js or docx library
    let xmlContent = '';

    // Try to find document.xml by searching for known XML patterns
    const str = decoder.decode(view);

    // Extract text nodes from XML structure
    const textMatches = str.match(/<w:t[^>]*>([^<]*)<\/w:t>/g) || [];
    const text = textMatches
      .map((match) => match.replace(/<[^>]*>/g, ''))
      .join(' ')
      .trim();

    return text || decoder.decode(view).substring(0, 500);
  } catch (error) {
    throw new Error('Failed to parse document');
  }
}
