import React, { useRef, useEffect } from 'react';

interface CameraLiveLayerProps {
  stream: MediaStream | null;
  className?: string;
  style?: React.CSSProperties;
}

export const CameraLiveLayer: React.FC<CameraLiveLayerProps> = ({ stream, className, style }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      if (stream) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch((err) => {
          console.warn('Autoplay video error:', err);
        });
      } else {
        videoRef.current.srcObject = null;
      }
    }
  }, [stream]);

  if (!stream) return null;

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className={className || 'absolute inset-0 w-full h-full object-cover pointer-events-none'}
      style={style}
    />
  );
};
