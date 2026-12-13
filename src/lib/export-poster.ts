/**
 * Copies essential computed SVG styles inline so standalone exported SVG/PNG
 * preserves Tailwind fill/stroke/font classes outside the page stylesheet.
 */
function inlineSvgStyles(source: Element, target: Element) {
  const computed = window.getComputedStyle(source);
  const targetEl = target as SVGElement;

  const props = [
    "fill",
    "fill-opacity",
    "stroke",
    "stroke-width",
    "stroke-dasharray",
    "stroke-opacity",
    "opacity",
    "font-family",
    "font-size",
    "font-weight",
    "letter-spacing",
    "text-anchor",
  ];

  for (const prop of props) {
    const val = computed.getPropertyValue(prop);
    if (val && val !== "none" && val !== "normal" && val !== "0px") {
      targetEl.style.setProperty(prop, val);
    } else if ((prop === "fill" || prop === "stroke") && val === "none") {
      targetEl.style.setProperty(prop, "none");
    }
  }

  const srcChildren = source.children;
  const tgtChildren = target.children;
  for (let i = 0; i < srcChildren.length && i < tgtChildren.length; i++) {
    inlineSvgStyles(srcChildren[i], tgtChildren[i]);
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

export function exportSvgPoster(
  svgElement: SVGSVGElement | null,
  title: string,
  subtitle: string,
  filenameBase: string,
  format: "svg" | "png"
) {
  if (!svgElement) return;

  const viewBox = svgElement.getAttribute("viewBox") || "0 0 720 520";
  const parts = viewBox.trim().split(/[\s,]+/).map(Number);
  const vbX = Number.isFinite(parts[0]) ? parts[0] : 0;
  const vbY = Number.isFinite(parts[1]) ? parts[1] : 0;
  const vbW = Number.isFinite(parts[2]) && parts[2] > 0 ? parts[2] : 720;
  const vbH = Number.isFinite(parts[3]) && parts[3] > 0 ? parts[3] : 520;

  const padX = 48;
  const headerH = 92;
  const footerH = 44;
  const posterW = Math.round(vbW + padX * 2);
  const posterH = Math.round(vbH + headerH + footerH);

  // Clone and inline all computed styles so Tailwind classes work standalone
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  inlineSvgStyles(svgElement, clone);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("x", String(padX));
  clone.setAttribute("y", String(headerH));
  clone.setAttribute("width", String(vbW));
  clone.setAttribute("height", String(vbH));
  clone.setAttribute("viewBox", `${vbX} ${vbY} ${vbW} ${vbH}`);
  clone.removeAttribute("class");

  const serializer = new XMLSerializer();
  const serializedInnerSvg = serializer.serializeToString(clone);

  const posterSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${posterW}" height="${posterH}" viewBox="0 0 ${posterW} ${posterH}">
  <rect x="0" y="0" width="${posterW}" height="${posterH}" fill="#FAF9F6" />
  <rect x="16" y="16" width="${posterW - 32}" height="${posterH - 32}" rx="20" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2" />
  <text x="${padX}" y="52" font-family="Georgia, serif" font-size="22" font-weight="600" fill="#111827">${escapeXml(title)}</text>
  <text x="${padX}" y="74" font-family="system-ui, -apple-system, sans-serif" font-size="12" fill="#475569">${escapeXml(subtitle)}</text>
  <line x1="${padX}" y1="${headerH - 6}" x2="${posterW - padX}" y2="${headerH - 6}" stroke="#E2E8F0" stroke-width="1" />
  ${serializedInnerSvg}
  <line x1="${padX}" y1="${posterH - footerH}" x2="${posterW - padX}" y2="${posterH - footerH}" stroke="#E2E8F0" stroke-width="1" />
  <text x="${padX}" y="${posterH - 18}" font-family="ui-monospace, monospace" font-size="10" fill="#64748B">Folio 46 · Цитогенетический атлас человека (GRCh38 / hg38) · Ensembl &amp; ClinVar</text>
</svg>`;

  const safeName = filenameBase.replace(/[^a-zA-Z0-9_-]+/g, "_").toLowerCase();

  if (format === "svg") {
    const blob = new Blob([posterSvg], { type: "image/svg+xml;charset=utf-8" });
    triggerDownload(blob, `${safeName}.svg`);
    return;
  }

  // Render strictly serialized SVG via UTF-8 data URI to high-DPI 2x Canvas -> PNG
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(posterSvg)}`;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = posterW * scale;
    canvas.height = posterH * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(scale, scale);
    ctx.fillStyle = "#FAF9F6";
    ctx.fillRect(0, 0, posterW, posterH);
    ctx.drawImage(img, 0, 0, posterW, posterH);

    canvas.toBlob((pngBlob) => {
      if (pngBlob) {
        triggerDownload(pngBlob, `${safeName}.png`);
      } else {
        // Fallback via dataURL
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = `${safeName}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    }, "image/png");
  };
  img.onerror = () => {
    // Graceful fallback: download crisp SVG if browser blocks canvas rasterization
    const blob = new Blob([posterSvg], { type: "image/svg+xml;charset=utf-8" });
    triggerDownload(blob, `${safeName}.svg`);
  };
  img.src = dataUrl;
}
