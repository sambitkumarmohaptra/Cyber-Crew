import React, { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader } from '@zxing/browser';
import { Camera, ImagePlus, X } from 'lucide-react';

function safeHttpUrl(value) {
  const raw = value.trim();
  if (/^[a-z][a-z\d+.-]*:/i.test(raw) && !/^https?:\/\//i.test(raw)) return null;
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(candidate);
    return ['http:', 'https:'].includes(parsed.protocol) && parsed.hostname ? parsed.href : null;
  } catch { return null; }
}

export default function QRCodeScanner({ onClose, onDecoded }) {
  const videoRef = useRef(null);
  const controlsRef = useRef(null);
  const readerRef = useRef(new BrowserQRCodeReader());
  const [error, setError] = useState('');
  const [cameraState, setCameraState] = useState('idle');

  const stopCamera = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setCameraState('idle');
  };

  useEffect(() => () => controlsRef.current?.stop(), []);

  const handleDecoded = raw => {
    const url = safeHttpUrl(raw.trim());
    stopCamera();
    if (!url) { setError('This QR code does not contain a valid HTTP or HTTPS link.'); return; }
    onDecoded(url);
  };

  const startCamera = async () => {
    setError('');
    setCameraState('starting');
    try {
      controlsRef.current = await readerRef.current.decodeFromVideoDevice(undefined, videoRef.current, (result, err) => {
        if (result) handleDecoded(result.getText());
      });
      setCameraState('active');
    } catch {
      setCameraState('idle');
      setError('Camera access is unavailable. Allow camera permission or upload a QR image instead.');
    }
  };

  const uploadImage = async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) { setError('Choose an image file containing a QR code.'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('Choose an image smaller than 10 MB.'); return; }
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const decoded = await readerRef.current.decodeFromImageUrl(dataUrl);
      handleDecoded(decoded.getText());
    } catch { setError('No readable QR code was found in that image.'); }
    event.target.value = '';
  };

  return <div className="qr-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) { stopCamera(); onClose(); } }}>
    <section className="qr-modal panel" role="dialog" aria-modal="true" aria-labelledby="qr-title">
      <button className="icon-button qr-close" type="button" onClick={() => { stopCamera(); onClose(); }} aria-label="Close QR scanner"><X size={18}/></button>
      <div className="qr-modal-icon"><Camera size={21}/></div>
      <span className="eyebrow">SAFE QR INSPECTION</span>
      <h2 id="qr-title">Scan a link QR code</h2>
      <p>We decode the QR content locally, then inspect the link as text. SafeBharat will never open the destination.</p>
      <video ref={videoRef} className={`qr-video ${cameraState === 'active' ? 'visible' : ''}`} muted playsInline/>
      {error && <div className="inline-error"><span>{error}</span></div>}
      <div className="qr-actions">
        {cameraState !== 'active' ? <button className="button button-primary" type="button" onClick={startCamera} disabled={cameraState === 'starting'}><Camera size={16}/>{cameraState === 'starting' ? 'Starting camera…' : 'Use camera'}</button> : <button className="button button-outline" type="button" onClick={stopCamera}>Stop camera</button>}
        <label className="button button-outline qr-upload"><ImagePlus size={16}/> Upload QR image<input type="file" accept="image/*" onChange={uploadImage}/></label>
      </div>
      <div className="qr-privacy-note">Decoded links are not visited during analysis.</div>
    </section>
  </div>;
}
