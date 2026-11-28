import { positions } from './copy.mjs';

export async function downloadAura(cards, copy, lang) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const serif = lang === 'ko' ? '"Malgun Gothic", "Apple SD Gothic Neo", sans-serif' : 'Georgia, serif';
  const backdrop = ctx.createRadialGradient(540, 330, 45, 540, 500, 1000);
  backdrop.addColorStop(0, '#402c19');
  backdrop.addColorStop(1, '#131310');
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const foil = ctx.createLinearGradient(80, 40, 990, 1290);
  foil.addColorStop(0, '#9b734a');
  foil.addColorStop(.5, '#f1d293');
  foil.addColorStop(1, '#99673c');
  ctx.strokeStyle = foil;
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, 1012, 1282);
  ctx.strokeRect(52, 52, 976, 1246);

  function label(text, x, y, size, color, width = 920) {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = size + 'px ' + serif;
    ctx.fillText(text, x, y, width);
  }
  label('✦   F A T E C A R D   2 0 2 7   ✦', 540, 172, 28, '#deb67c');
  label(lang === 'ko' ? '데스티니 아우라' : 'Destiny Aura', 540, 326, 105, '#f2e7ce');
  label(copy.readingTitle, 540, 403, 30, '#e0c396');

  cards.forEach((card, index) => {
    const x = 94 + 300 * index;
    ctx.fillStyle = '#e9d9b3';
    ctx.fillRect(x, 535, 292, 390);
    ctx.strokeStyle = '#856034';
    ctx.strokeRect(x + 12, 547, 268, 366);
    label(card.roman, x + 146, 600, 29, '#704a26');
    ctx.save();
    ctx.translate(x + 36, 615);
    ctx.scale(220 / 120, 220 / 120);
    ctx.strokeStyle = '#654525';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(60, 62, 44, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(card.path));
    ctx.restore();
    label(card.name[lang], x + 146, 882, 32, '#2b2014', 250);
    label(copy[positions[index]], x + 146, 984, 29, '#ead5a7', 270);
  });
  label('quietstack-labs.github.io/fatecard-2027/', 540, 1208, 29, '#e0c396');
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG encoding failed');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fatecard-2027-destiny-aura.png';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
