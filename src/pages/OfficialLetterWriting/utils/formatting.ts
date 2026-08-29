/**
 * Utility functions for text formatting and document operations
 */

export const getWordCount = (html: string): number => {
  const text = html.replace(/<[^>]*>/g, '').trim();
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
};

export const getCharacterCount = (html: string): number => {
  return html.replace(/<[^>]*>/g, '').length;
};

export const getReadingTimeMinutes = (wordCount: number): number => {
  const avgWordsPerMinute = 150;
  return Math.ceil(wordCount / avgWordsPerMinute);
};

export const formatDateToday = (locale: string): string => {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  };

  if (locale.startsWith('ar')) {
    return now.toLocaleDateString('ar-SA', options);
  } else if (locale === 'fa-IR') {
    return now.toLocaleDateString('fa-IR', options);
  }
  return now.toLocaleDateString('en-US', options);
};

export const cleanHtmlContent = (html: string): string => {
  // Remove empty paragraphs and excessive whitespace
  return html
    .replace(/<p><br\s*\/?><\/p>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

export const generateReferenceNumber = (): string => {
  const randomNum = Math.floor(Math.random() * 900 + 100);
  const year = new Date().getFullYear();
  return `${randomNum}/${year}`;
};
