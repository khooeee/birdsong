import { useMemo } from "react";
import qrcode from "qrcode-generator";
import "./pairingQrCode.css";

/** Blank modules around the code; scanners need four. */
const QUIET_ZONE = 4;

/**
 * The pairing link as a QR code. The iPhone Camera opens `birdsong://` links in the app with the pair form filled in.
 * Always dark on white, even in a dark theme, since some scanners can't read an inverted code.
 */
export function PairingQrCode({ link }: { link: string }) {
  const { size, path } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(link);
    qr.make();
    const count = qr.getModuleCount();
    let d = "";
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) d += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
      }
    }
    return { size: count + QUIET_ZONE * 2, path: d };
  }, [link]);

  return (
    <svg
      className="pairing-qr-code"
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Pairing QR code"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
