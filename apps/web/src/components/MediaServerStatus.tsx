import React from 'react';

interface MediaServerStatusProps {
  online: boolean | null;
  uploadProgress: number | null;
}

// Tells the operator where an upload will go before they make it
export const MediaServerStatus: React.FC<MediaServerStatusProps> = ({ online, uploadProgress }) => (
  <div className="space-y-1">
    <p
      className={`text-[10px] font-semibold flex items-center gap-1.5 ${
        online ? 'text-emerald-400' : online === false ? 'text-amber-400' : 'text-slate-500'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${online ? 'bg-emerald-400' : online === false ? 'bg-amber-400' : 'bg-slate-500'}`} />
      {online
        ? 'Media server connected — uploads play on every screen'
        : online === false
        ? 'Media server offline — uploads are saved in this browser only'
        : 'Checking media server…'}
    </p>
    {uploadProgress !== null && (
      <div className="space-y-0.5">
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full bg-emerald-500 transition-all duration-200" style={{ width: `${Math.round(uploadProgress * 100)}%` }} />
        </div>
        <p className="text-[10px] font-mono text-slate-400">Uploading… {Math.round(uploadProgress * 100)}%</p>
      </div>
    )}
  </div>
);
