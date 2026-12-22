/* הופך את ההקלטה לקובץ MP3 במכשיר עצמו, ברקע, בלי לשלוח אותה לשום מקום */
importScripts('vendor/lame.js');
var enc = null, out = [];
onmessage = function (e) {
  var d = e.data;
  if (d.start) { enc = new lamejs.Mp3Encoder(1, d.start, 64); out = []; return; }
  if (d.pcm) {
    for (var i = 0; i < d.pcm.length; i += 1152 * 40) { var b = enc.encodeBuffer(d.pcm.subarray(i, i + 1152 * 40)); if (b.length) out.push(new Uint8Array(b)); }
    postMessage({ done: d.n }); return;
  }
  if (d.end) { var f = enc.flush(); if (f.length) out.push(new Uint8Array(f)); postMessage({ blob: new Blob(out, { type: 'audio/mpeg' }) }); out = []; }
};
