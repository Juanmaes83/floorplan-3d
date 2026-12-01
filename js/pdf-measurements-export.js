(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FloorPlanPdfMeasurementExport = api;
})(globalThis, function () {
  'use strict';

  // PDF 1.4 wrapper for the locally rasterized marked page. The source PDF is stored independently.
  function fromJpeg(jpeg, pixels, size) {
    const encoder = new TextEncoder();
    const parts = [], offsets = [0];
    let written = 0;
    function append(value) {
      const bytes = typeof value === 'string' ? encoder.encode(value) : value;
      parts.push(bytes);
      written += bytes.byteLength;
    }
    function object(id, ...body) {
      offsets[id] = written;
      append(id + ' 0 obj\n');
      body.forEach(append);
      append('\nendobj\n');
    }
    const [w, h] = size.map(v => Math.round(v * 1000) / 1000);
    append('%PDF-1.4\n');
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    object(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h
      + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    object(4, '<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode'
      + ' /Width ' + pixels[0] + ' /Height ' + pixels[1] + ' /Length ' + jpeg.byteLength + ' >>\nstream\n', jpeg, '\nendstream');
    const content = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /Im0 Do Q\n';
    object(5, '<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream');
    const xref = written;
    append('xref\n0 6\n0000000000 65535 f \n');
    for (const pos of offsets.slice(1)) append(String(pos).padStart(10, '0') + ' 00000 n \n');
    append('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, {type: 'application/pdf'});
  }
  return {fromJpeg};
});
