import { useId, useState } from "react";
import { useCopiedFlash } from "../copy/useCopiedFlash";
import { PairingQrCode } from "./PairingQrCode";
import "./pairingLink.css";

/** Shows one pairing link for the phone apps, to copy or show as a QR code. */
export function PairingLinkButtons({ link }: { link: string }) {
  const [linkCopied, copyLink] = useCopiedFlash();
  const [pasteHint, setPasteHint] = useState(false);
  /** Hidden until asked for: the code holds the mobile token, like the link. */
  const [showQr, setShowQr] = useState(false);
  const inputId = useId();

  return (
    <div className="settings-field">
      <label htmlFor={inputId}>Pairing link</label>
      <div className="pairing-link-box">
        <input id={inputId} type="text" readOnly value={link} onFocus={(e) => e.target.select()} />
        <button
          type="button"
          className="btn pairing-link-copy"
          onClick={() => {
            copyLink(link);
            setPasteHint(true);
          }}
        >
          {linkCopied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="settings-note">
        <button type="button" className="btn" onClick={() => setShowQr((shown) => !shown)}>
          {showQr ? "Hide QR Code" : "Show QR Code"}
        </button>
        {pasteHint && " Paste the link into the iOS or Android app."}
        {showQr && (
          <>
            <PairingQrCode link={link} />
            Scan it with your phone's camera, then tap Connect in Birdsong. It holds the token, so hide it before
            sharing your screen.
          </>
        )}
      </div>
    </div>
  );
}
