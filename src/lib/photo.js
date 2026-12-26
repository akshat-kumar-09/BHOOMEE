/* Photo helpers shared by the Jane chat and the first mission. */

// Downscales on-device before upload. Uses createImageBitmap when available
// so iPad HEIC photos (the default Camera format) still go through.
export function resizeImage(file, maxDim = 1280, quality = 0.82) {
  return decodeToBitmap(file).then((bitmap) => {
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, w, h);
    if (typeof bitmap.close === "function") bitmap.close();
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    return { dataUrl, base64: dataUrl.split(",")[1], mediaType: "image/jpeg", kind: "image" };
  });
}

function decodeToBitmap(file) {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file).catch(() => decodeViaImageElement(file));
  }
  return decodeViaImageElement(file);
}

function decodeViaImageElement(file) {
  const url = URL.createObjectURL(file);
  return loadImage(url).finally(() => URL.revokeObjectURL(url));
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't read that photo"));
    img.src = src;
  });
}

// The photo with its name and stamp printed on a strip underneath. The
// words are part of the picture because some apps drop the text that
// travels with a shared photo.
export async function reportImage(dataUrl, title, line) {
  const img = await loadImage(dataUrl);
  await document.fonts?.ready;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const pad = Math.round(w * 0.045);
  const strip = Math.round(w * 0.17);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h + strip;
  const g = canvas.getContext("2d");
  g.fillStyle = "#F3ECDD";
  g.fillRect(0, 0, w, h + strip);
  g.drawImage(img, 0, 0);

  const write = (text, weight, family, size, color, y) => {
    let px = size;
    do { g.font = `${weight} ${px}px ${family}`; px -= 1; } while (g.measureText(text).width > w - pad * 2 && px > 8);
    g.fillStyle = color;
    g.fillText(text, pad, y);
  };
  write(title, 600, "Fraunces, Georgia, serif", Math.round(w * 0.058), "#1C1710", h + strip * 0.46);
  write(line, 500, "Outfit, system-ui, sans-serif", Math.round(w * 0.032), "#5A5848", h + strip * 0.78);

  const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9));
  return blob ? new File([blob], "bhoomee-report.jpg", { type: "image/jpeg" }) : null;
}
