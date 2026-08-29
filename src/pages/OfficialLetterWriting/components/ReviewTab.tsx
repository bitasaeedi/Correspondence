import React from 'react';
import { useIntl } from '@umijs/max';
import styles from './Ribbon.module.less';
import { getWordCount, getCharacterCount, getReadingTimeMinutes } from '../utils/formatting';

interface ReviewTabProps {
  content: string;
  onPrint: () => void;
  onCopyText: () => void;
  isRtl?: boolean;
}

export const ReviewTab: React.FC<ReviewTabProps> = ({
  content,
  onPrint,
  onCopyText,
  isRtl = false,
}) => {
  const { formatMessage } = useIntl();

  const formatKey = (key: string) => `officialLetter.review.${key}`;

  const wordCount = getWordCount(content);
  const charCount = getCharacterCount(content);
  const readingTime = getReadingTimeMinutes(wordCount);

  return (
    <div className={styles.tabContent}>
      <div className={styles.group}>
        <div style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap' }}>
          {formatMessage({ id: formatKey('words') })} <strong>{wordCount}</strong>
        </div>
      </div>

      <div className={styles.group}>
        <div style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap' }}>
          {formatMessage({ id: formatKey('characters') })} <strong>{charCount}</strong>
        </div>
      </div>

      <div className={styles.group}>
        <div style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap' }}>
          {formatMessage({ id: formatKey('readingTime') })} <strong>{readingTime}</strong>{' '}
          {formatMessage({ id: formatKey('minutes') })}
        </div>
      </div>

      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={onPrint}
          title={formatMessage({ id: formatKey('printTooltip') })}
        >
          🖨
        </button>
      </div>

      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={onCopyText}
          title={formatMessage({ id: formatKey('copyTooltip') })}
        >
          📋
        </button>
      </div>
    </div>
  );
};

export default ReviewTab;
