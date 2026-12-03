import React, { useState, useEffect } from "react";
import { Image as ImageIcon, Loader2, Camera, AlertCircle } from "lucide-react";
import { extractDrivePhotoUrl } from "../sheetsApi";

// Extract file ID from Google Drive URL
export const extractFileId = (url: string | undefined): string | null => {
  if (!url) return null;
  const dRegex = /\/file\/d\/([a-zA-Z0-9_-]+)/;
  const dMatch = url.match(dRegex);
  if (dMatch) return dMatch[1];

  const lh3Regex = /\/d\/([a-zA-Z0-9_-]{28,45})/;
  const lhMatch = url.match(lh3Regex);
  if (lhMatch) return lhMatch[1];

  const idRegex = /[?&]id=([a-zA-Z0-9_-]+)/;
  const idMatch = url.match(idRegex);
  if (idMatch) return idMatch[1];

  const clean = url.trim();
  if (clean.length >= 28 && clean.length <= 45 && !clean.includes("/") && !clean.includes(".") && !clean.includes("=")) {
    return clean;
  }

  return null;
};

interface MaterialPhotoProps {
  photoFormula: string | undefined;
  accessToken: string;
  className?: string;
  onClick?: () => void;
  title?: string;
}

export const MaterialPhoto: React.FC<MaterialPhotoProps> = ({
  photoFormula,
  accessToken,
  className = "w-full h-full object-cover",
  onClick,
  title,
}) => {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const parsed = extractDrivePhotoUrl(photoFormula);
    const fileId = parsed ? (extractFileId(parsed.rawSrc) || extractFileId(parsed.viewLink)) : null;

    if (!fileId) {
      setImgSrc(null);
      setLoading(false);
      setError(false);
      return;
    }

    const loadImage = async () => {
      setLoading(true);
      setError(false);
      
      // Phase 1: Try fetching the file's dynamic thumbnailLink or webContentLink metadata
      // This is extremely robust, resolves CORS and loads beautifully without headers in the image element
      try {
        const metaUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?fields=thumbnailLink,webContentLink,mimeType`;
        const r = await fetch(metaUrl, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        
        if (r.ok) {
          const meta = await r.json();
          // Replace lower resolution =s220 with =s800 for pristine modern look!
          if (meta.thumbnailLink) {
            const highRes = meta.thumbnailLink.replace(/=s\d+$/, "=s850");
            if (active) {
              setImgSrc(highRes);
              setLoading(false);
              return;
            }
          }
        }
      } catch (metaErr) {
        console.warn("Could not retrieve thumbnailLink metadata for fileId", fileId, metaErr);
      }

      // Phase 2: Fallback to authenticated block download as blob
      try {
        const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        
        if (!response.ok) {
          throw new Error(`Drive API responded with state ${response.status}`);
        }
        
        const blob = await response.blob();
        if (active) {
          const objectUrl = URL.createObjectURL(blob);
          setImgSrc(objectUrl);
          setLoading(false);
        }
      } catch (err) {
        console.warn(`Authenticated blob fetch failed for fileId ${fileId}, using public fallback proxy:`, err);
        
        // Phase 3: Final Fallback to Public Google LH3 Proxy
        if (active) {
          setImgSrc(`https://lh3.googleusercontent.com/d/${fileId}`);
          setLoading(false);
        }
      }
    };

    loadImage();

    return () => {
      active = false;
      if (imgSrc && imgSrc.startsWith("blob:")) {
        URL.revokeObjectURL(imgSrc);
      }
    };
  }, [photoFormula, accessToken]);

  if (!photoFormula) {
    return (
      <div className="flex items-center justify-center bg-slate-900 w-full h-full text-slate-500 rounded-lg">
        <Camera className="w-5 h-5 opacity-40" />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden flex items-center justify-center bg-slate-950 rounded-lg">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 z-10">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
        </div>
      )}
      
      {imgSrc && !error ? (
        <img
          src={imgSrc}
          alt={title || "Foto do Material"}
          className={`${className} transition-opacity duration-300 ${loading ? 'opacity-0' : 'opacity-100'} cursor-zoom-in`}
          referrerPolicy="no-referrer"
          onClick={onClick}
          onError={() => {
            setError(true);
          }}
        />
      ) : (
        !loading && (
          <div className="flex flex-col items-center justify-center bg-slate-900/40 w-full h-full p-1 text-center">
            <AlertCircle className="w-4 h-4 text-slate-500 mb-0.5" />
            <span className="text-[8px] text-slate-500 leading-tight">Sincronizando</span>
          </div>
        )
      )}
    </div>
  );
};
