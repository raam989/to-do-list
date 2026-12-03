// Shrinks a photo before saving: longer side at most 1280 px, JPEG, quality 0.8.
// The original large image is not stored.
// Uses <img> + canvas because <img> handles EXIF rotation reliably in all current browsers.

const MAX_SIDE = 1280;
const QUALITY = 0.8;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image could not be decoded"));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Image could not be encoded"))),
      "image/jpeg",
      QUALITY
    );
  });
}

export async function resizeImage(file) {
  const { img, url } = await loadImage(file);
  try {
    // naturalWidth/naturalHeight already reflect the EXIF rotation.
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await canvasToBlob(canvas);
    // Frees the canvas memory quickly on iOS.
    canvas.width = 0;
    canvas.height = 0;
    return { blob, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
