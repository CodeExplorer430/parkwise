import QRCode from "qrcode";
import { encodeCode128B } from "@/lib/barcode";
import type { SlipDocument } from "@/lib/escpos";
import { playPrintFeed } from "@/lib/sound";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderBarcodeSvgString(value: string, height = 42): string {
  const encoded = encodeCode128B(value);
  const rects = encoded.bars
    .map((b) => `<rect x="${b.x}" y="2" width="${b.width}" height="${height - 4}" fill="#000"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${encoded.totalWidth} ${height}" width="100%" height="${height}" preserveAspectRatio="xMidYMid meet"><rect x="0" y="0" width="${encoded.totalWidth}" height="${height}" fill="#fff"/>${rects}</svg>`;
}

export function buildIsolatedSlipHtml(doc: SlipDocument, qrDataUrl: string | null): string {
  const isThermal = doc.paperFormat !== "a4";
  const pageRule =
    doc.paperFormat === "58mm"
      ? "@page { size: 58mm auto; margin: 0; }"
      : doc.paperFormat === "80mm"
        ? "@page { size: 80mm auto; margin: 0; }"
        : "@page { size: A4 portrait; margin: 14mm; }";
  const bodyWidth =
    doc.paperFormat === "58mm" ? "54mm" : doc.paperFormat === "80mm" ? "74mm" : "150mm";
  const fontSize = doc.paperFormat === "58mm" ? "10px" : doc.paperFormat === "80mm" ? "11.5px" : "13px";
  const qrSize = doc.paperFormat === "58mm" ? 108 : doc.paperFormat === "80mm" ? 128 : 144;

  const rowsHtml = doc.rows
    .map(
      (r) => `
      <div class="row ${r.bold ? "bold" : ""}">
        <span class="lbl">${escapeHtml(r.label)}</span>
        <span class="val">${escapeHtml(r.value)}</span>
      </div>`
    )
    .join("");

  const highlightHtml = doc.highlight
    ? `<div class="sep"></div>
       <div class="row total">
         <span>${escapeHtml(doc.highlight.label)}</span>
         <span>${escapeHtml(doc.highlight.value)}</span>
       </div>`
    : "";

  const qrHtml = qrDataUrl
    ? `<div class="center qr-wrap"><img src="${qrDataUrl}" width="${qrSize}" height="${qrSize}" alt="QR Code"/></div>`
    : "";

  const barcodeHtml = doc.barcodeValue
    ? `<div class="center bc-wrap">
         ${renderBarcodeSvgString(doc.barcodeValue, isThermal ? 36 : 44)}
         <div class="mono small">${escapeHtml(doc.barcodeValue)}</div>
       </div>`
    : "";

  const signaturesHtml = (doc.signatureLines ?? [])
    .map(
      (sig) => `<div class="sig"><div class="sig-line"></div><div class="small">${escapeHtml(sig)}</div></div>`
    )
    .join("");

  const footerHtml = (doc.footerLines ?? [])
    .map((line) => `<div class="center small muted">${escapeHtml(line)}</div>`)
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(doc.title)} — ${escapeHtml(doc.docNumber)}</title>
<style>
  ${pageRule}
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #ffffff; color: #000000; }
  body {
    width: ${bodyWidth};
    margin: ${isThermal ? "0 auto" : "0 auto"};
    padding: ${isThermal ? "3mm 2.5mm 6mm" : "8mm"};
    font-family: ${isThermal ? '"JetBrains Mono", "Courier New", monospace' : '"IBM Plex Sans", Arial, sans-serif'};
    font-size: ${fontSize};
    line-height: 1.4;
  }
  .slip {
    border: ${isThermal ? "none" : "1px solid #cbd5e1"};
    border-radius: ${isThermal ? "0" : "8px"};
    padding: ${isThermal ? "0" : "6mm"};
  }
  .center { text-align: center; }
  .mono { font-family: "JetBrains Mono", "Courier New", monospace; }
  .org { font-weight: 800; font-size: 1.05em; letter-spacing: 0.02em; }
  .sub { font-size: 0.85em; color: #333; margin-top: 1px; }
  .doc-title { font-weight: 700; margin-top: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
  .doc-num { font-family: "JetBrains Mono", "Courier New", monospace; font-weight: 800; font-size: 1.15em; margin-top: 2px; }
  .badge { display: inline-block; border: 1px solid #000; padding: 1px 6px; font-size: 0.8em; font-weight: 700; margin-top: 4px; }
  .sep { border-top: 1px dashed #000; margin: 7px 0; }
  .row { display: flex; justify-content: space-between; gap: 8px; margin: 2.5px 0; }
  .lbl { color: #333; }
  .val { text-align: right; font-family: "JetBrains Mono", "Courier New", monospace; }
  .bold .val, .bold .lbl { font-weight: 700; color: #000; }
  .total { font-weight: 800; font-size: 1.18em; }
  .qr-wrap { margin: 8px 0 4px; }
  .qr-wrap img { display: inline-block; }
  .bc-wrap { margin: 6px 0; }
  .small { font-size: 0.82em; }
  .muted { color: #333; }
  .sig { margin-top: 14px; text-align: center; }
  .sig-line { border-top: 1px solid #000; width: 78%; margin: 0 auto 3px; }
  .tear { margin-top: 10px; border-top: 1px dotted #666; padding-top: 4px; font-size: 0.75em; text-align: center; color: #444; }
</style>
</head>
<body>
  <div class="slip">
    <div class="center">
      <div class="org">BESTLINK COLLEGE OF THE PHILIPPINES</div>
      <div class="sub">Millionaire's Village Campus • Novaliches, QC</div>
      <div class="doc-title">${escapeHtml(doc.title)}</div>
      <div class="doc-num">${escapeHtml(doc.docNumber)}</div>
      ${doc.badgeText ? `<div class="badge">${escapeHtml(doc.badgeText)}</div>` : ""}
    </div>
    ${qrHtml}
    <div class="sep"></div>
    ${rowsHtml}
    ${highlightHtml}
    ${barcodeHtml ? `<div class="sep"></div>${barcodeHtml}` : ""}
    ${signaturesHtml}
    ${footerHtml ? `<div class="sep"></div>${footerHtml}` : ""}
    ${isThermal ? '<div class="tear">--- CUT / TEAR HERE (ParkWise POS) ---</div>' : ""}
  </div>
</body>
</html>`;
}

/**
 * Prints ONLY the standalone formatted slip inside a hidden iframe — zero modal backdrop,
 * zero close buttons, zero behind-modal dashboard bleed-through.
 */
export async function printSlipIsolated(doc: SlipDocument): Promise<void> {
  let qrDataUrl: string | null = null;
  if (doc.qrPayload) {
    qrDataUrl = await QRCode.toDataURL(doc.qrPayload, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 280,
      color: { dark: "#000000", light: "#FFFFFF" },
    });
  }

  const html = buildIsolatedSlipHtml(doc, qrDataUrl);
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  const docRef = iframe.contentDocument;
  if (!win || !docRef) {
    iframe.remove();
    throw new Error("Could not create isolated print frame.");
  }

  docRef.open();
  docRef.write(html);
  docRef.close();

  await new Promise<void>((resolve) => {
    const imgs = Array.from(docRef.images);
    if (imgs.length === 0 || imgs.every((img) => img.complete)) {
      window.setTimeout(resolve, 60);
      return;
    }
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        window.setTimeout(resolve, 60);
      }
    };
    imgs.forEach((img) => {
      img.onload = finish;
      img.onerror = finish;
    });
    window.setTimeout(finish, 800);
  });

  playPrintFeed();
  win.focus();
  win.print();

  const cleanup = () => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  };
  win.addEventListener("afterprint", cleanup, { once: true });
  window.setTimeout(cleanup, 60_000);
}
