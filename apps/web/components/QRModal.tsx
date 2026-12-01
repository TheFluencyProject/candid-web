"use client";

import { useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";

// The centred desktop QR (plan desktop-qr-popup-restyle-2026-11-30): desktop-qr-card's "control" arm, and the lesson
// page's old hero (not in the test). Dark card: the app icon, the title in white, the code in white on a dark tile that
// sits on the site's hard 3D lip; X top-right. Rises in over a lightly blurred backdrop; closes on the X or a backdrop
// click. Desktop only (CSS); DownloadQRInterceptor only shows a QR at ≥ 1024 px anyway.
export default function QRModal({ url, title, onClose }: {
  // null = closed. Each open mounts fresh, so the entrance plays every time.
  url: string | null;
  title: string;
  onClose: () => void;
}) {
  const open = url !== null;

  // Page scroll locked while open, as ResponsiveOverlay does.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!url) return null;

  return (
    <div className="qrm-root" onClick={onClose}>
      <div className="qrm-bd" />
      <div className="qrm" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="qrm-x" aria-label="Close" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
        <div className="qrm-hd">
          <div className="qrm-icon" aria-hidden="true" />
          <h2 className="qrm-title">{title}</h2>
        </div>
        <div className="qrm-tile">
          {/* White squares on the dark tile; the tile's padding is the quiet zone. */}
          <QRCodeSVG value={url} size={168} fgColor="#FFFFFF" bgColor="transparent" level="M" />
        </div>
      </div>
    </div>
  );
}
