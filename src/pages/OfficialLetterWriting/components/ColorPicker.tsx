import React from 'react';
import styles from './ColorPicker.module.less';

interface ColorPickerProps {
  colors: string[];
  activeColor?: string;
  onColorSelect: (color: string) => void;
  title?: string;
  includeNone?: boolean;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({
  colors,
  activeColor,
  onColorSelect,
  title,
  includeNone = false,
}) => {
  return (
    <div className={styles.colorPicker}>
      {title && <div className={styles.title}>{title}</div>}
      <div className={styles.grid}>
        {includeNone && (
          <button
            className={`${styles.colorButton} ${activeColor === 'transparent' ? styles.active : ''}`}
            onClick={() => onColorSelect('transparent')}
            title="None"
            style={{ backgroundColor: '#ffffff' }}
          >
            ✕
          </button>
        )}
        {colors.map((color) => (
          <button
            key={color}
            className={`${styles.colorButton} ${activeColor === color ? styles.active : ''}`}
            onClick={() => onColorSelect(color)}
            title={color}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </div>
  );
};

export default ColorPicker;
