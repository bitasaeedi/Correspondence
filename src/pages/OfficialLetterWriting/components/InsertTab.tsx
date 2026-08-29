import React from 'react';
import { useIntl } from '@umijs/max';
import styles from './Ribbon.module.less';

interface InsertTabProps {
  onTableClick: () => void;
  onInsertHeader: () => void;
  onInsertSignature: () => void;
  onInsertDivider: () => void;
  onInsertDate: () => void;
  isRtl?: boolean;
}

export const InsertTab: React.FC<InsertTabProps> = ({
  onTableClick,
  onInsertHeader,
  onInsertSignature,
  onInsertDivider,
  onInsertDate,
  isRtl = false,
}) => {
  const { formatMessage } = useIntl();

  const formatKey = (key: string) => `officialLetter.insert.${key}`;

  return (
    <div className={styles.tabContent}>
      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={onTableClick}
          title={formatMessage({ id: formatKey('insertTable') })}
        >
          ⊞
        </button>
      </div>

      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={onInsertHeader}
          style={{ background: '#4f46e5', color: 'white' }}
          title={formatMessage({ id: formatKey('officialHeaderTooltip') })}
        >
          ✱
        </button>
      </div>

      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={onInsertSignature}
          title={formatMessage({ id: formatKey('signatureBlockTooltip') })}
        >
          ✍
        </button>
      </div>

      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={onInsertDivider}
          title={formatMessage({ id: formatKey('insertDividerTooltip') })}
        >
          ─
        </button>
      </div>

      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={onInsertDate}
          title={formatMessage({ id: formatKey('insertDateTooltip') })}
        >
          📅
        </button>
      </div>
    </div>
  );
};

export default InsertTab;
