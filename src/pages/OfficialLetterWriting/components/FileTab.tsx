import React, { useRef } from 'react';
import { useIntl } from '@umijs/max';
import styles from './Ribbon.module.less';

interface FileTabProps {
  onUpload: (file: File) => void;
  onExport: () => void;
  onClear: () => void;
  isRtl?: boolean;
}

export const FileTab: React.FC<FileTabProps> = ({
  onUpload,
  onExport,
  onClear,
  isRtl = false,
}) => {
  const { formatMessage } = useIntl();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatKey = (key: string) => `officialLetter.file.${key}`;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className={styles.tabContent}>
      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.doc"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={() => fileInputRef.current?.click()}
          title={formatMessage({ id: formatKey('uploadTooltip') })}
          style={{ background: '#2b579a', color: 'white' }}
        >
          ↑
        </button>
      </div>

      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={onExport}
          title={formatMessage({ id: formatKey('saveTooltip') })}
          style={{ background: '#059669', color: 'white' }}
        >
          💾
        </button>
      </div>

      <div className={styles.group}>
        <button
          className={styles.iconButton}
          onClick={onClear}
          title={formatMessage({ id: formatKey('clearTooltip') })}
          style={{ background: '#dc2626', color: 'white' }}
        >
          🗑
        </button>
      </div>
    </div>
  );
};

export default FileTab;
