import React, { useState } from 'react';
import { useIntl } from '@umijs/max';
import styles from './TableModal.module.less';

interface TableModalProps {
  isVisible: boolean;
  onClose: () => void;
  onInsert: (rows: number, cols: number) => void;
  isRtl?: boolean;
}

export const TableModal: React.FC<TableModalProps> = ({
  isVisible,
  onClose,
  onInsert,
  isRtl = false,
}) => {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const { formatMessage } = useIntl();

  if (!isVisible) return null;

  const handleInsert = () => {
    if (rows > 0 && cols > 0) {
      onInsert(rows, cols);
      onClose();
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.modalContent}
        onClick={(e) => e.stopPropagation()}
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className={styles.header}>
          {formatMessage({ id: 'officialLetter.insert.tableSettings' })}
        </div>

        <div className={styles.body}>
          <div className={styles.formGroup}>
            <label>{formatMessage({ id: 'officialLetter.insert.rowsCount' })}</label>
            <input
              type="number"
              min="1"
              max="20"
              value={rows}
              onChange={(e) => setRows(Math.max(1, parseInt(e.target.value) || 1))}
              className={styles.input}
            />
          </div>

          <div className={styles.formGroup}>
            <label>{formatMessage({ id: 'officialLetter.insert.colsCount' })}</label>
            <input
              type="number"
              min="1"
              max="10"
              value={cols}
              onChange={(e) => setCols(Math.max(1, parseInt(e.target.value) || 1))}
              className={styles.input}
            />
          </div>
        </div>

        <div className={styles.footer}>
          <button className={styles.btnCancel} onClick={onClose}>
            {formatMessage({ id: 'officialLetter.insert.cancel' })}
          </button>
          <button className={styles.btnInsert} onClick={handleInsert}>
            {formatMessage({ id: 'officialLetter.insert.insertBtn' })}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TableModal;
