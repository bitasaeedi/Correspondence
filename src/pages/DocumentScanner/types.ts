export type Point = {
  x: number;
  y: number;
};

export type ScanStep = 'idle' | 'camera' | 'edit' | 'result';

export type CameraErrorCode =
  | 'permission_denied'
  | 'not_found'
  | 'not_supported'
  | 'unknown';
