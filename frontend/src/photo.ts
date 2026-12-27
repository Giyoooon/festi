export const MAX_PHOTOS = 3;
const LONG = 2000;

/** 보내기 전에 긴 변을 2000px 로 줄이고 JPEG 로 바꾼다. 다시 그리므로 위치 같은 사진 정보(EXIF)도 빠진다 */
export async function shrink(file: File): Promise<string> {
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { throw new Error('열 수 없는 사진입니다. JPG 나 PNG 사진으로 다시 해 주세요'); }
  const k = Math.min(1, LONG / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
