function checkFrame({ box, dimensions, fit, position }, target) {
  const [w, h] = box;
  const [iw, ih] = dimensions;
  const [x, y, tw, th] = target;
  if (![w, h, iw, ih].every(v => Number.isFinite(v) && v > 0)) return 'Фото не загрузилось или скрыто.';
  if (['fill', 'contain', 'scale-down'].includes(fit)) return '';
  if (!['cover', 'none'].includes(fit)) return 'Проверь настройки object-fit.';
  const scale = fit === 'cover' ? Math.max(w / iw, h / ih) : 1;
  const positions = position.split(/\s+/);
  const instructions = [];
  for (const [axis, length, full, start, end, css] of [
    ['горизонтали', w, iw * scale, x, x + tw, positions[0]],
    ['вертикали', h, ih * scale, y, y + th, positions[1]],
  ]) {
    if (!/^[-\d.]+%$/.test(css || '')) return 'Используй object-position в процентах по обеим осям и повтори проверку.';
    if (full <= length + 0.01) continue;
    const visible = length / full;
    const offset = (1 - visible) * parseFloat(css) / 100;
    if (start >= offset - 0.002 && end <= offset + visible + 0.002) continue;
    if (end - start > visible + 0.002) {
      instructions.push(`по ${axis} объект крупнее окна: увеличь область фото или поставь object-fit: contain`);
    } else {
      const lower = Math.max(0, (end - visible) / (1 - visible));
      const upper = Math.min(1, start / (1 - visible));
      instructions.push(`по ${axis} поставь object-position около ${((lower + upper) * 50).toFixed(1)}%`);
    }
  }
  return instructions.join('; ');
}
function chooseMobilePhoto(box, candidates, { hero = false } = {}) {
  for (const { id, dimensions, target } of candidates) {
    if (!Array.isArray(target) || target.length !== 4) continue;
    const [x, y, width, height] = target;
    if (!target.every(Number.isFinite) || x < 0 || y < 0 || width <= 0 ||
        height <= 0 || x + width > 1 || y + height > 1) continue;

    const scale = Math.max(box[0] / dimensions[0], box[1] / dimensions[1]);
    const position = [x + width / 2, y + height / 2].map((center, axis) => {
      const visible = box[axis] / (dimensions[axis] * scale);
      if (visible >= 1) return '50%';
      const offset = (center - visible / 2) / (1 - visible);
      return Math.max(0, Math.min(1, offset)) * 100 + '%';
    }).join(' ');
    if (!checkFrame({ box, dimensions, fit: 'cover', position }, target)) {
      return { kind: 'photo', id, position };
    }
  }
  return { kind: hero ? 'needs-photo' : 'placeholder' };
}
async function showMobilePhotos(frames) {
  const narrow = matchMedia('(max-width: 767px)');
  const gallery = frames.filter(frame => frame.selector.startsWith('.s-photos '));
  const photos = await Promise.all(gallery.map(async (frame, index) => {
    const image = document.querySelector(frame.selector);
    if (!image) return null;
    image.loading = 'eager';
    await image.decode().catch(() => {});
    return { image, id: index, target: frame.target, src: image.getAttribute('src'),
      alt: image.alt, dimensions: [image.naturalWidth, image.naturalHeight] };
  }));
  for (const photo of photos.filter(Boolean)) {
    const { image } = photo;
    const figure = image.closest('figure');
    if (!figure) continue;
    const note = document.createElement('div');
    note.className = 'hunter-photo-note';
    note.dataset.hunterSlot = String(photo.id);
    note.textContent = 'Здесь будет фото';
    note.hidden = true;
    image.after(note);
    const caption = figure.querySelector('figcaption');
    const originalCaption = caption?.textContent;
    const position = image.style.objectPosition;
    const fit = image.style.objectFit;
    image.dataset.hunterSlot = String(photo.id);
    const update = () => {
      const choice = narrow.matches
        ? chooseMobilePhoto([1, 1], [photo, ...photos.filter(other => other && other !== photo)])
        : { kind: 'photo', id: photo.id, position };
      const replacement = photos[choice.id] ?? photo;
      image.hidden = choice.kind === 'placeholder';
      note.hidden = !image.hidden;
      image.src = replacement.src;
      image.alt = replacement.alt;
      image.style.objectPosition = choice.position ?? position;
      image.style.objectFit = narrow.matches ? 'cover' : fit;
      image.dataset.hunterPhoto = String(replacement.id);
      if (caption) caption.textContent = image.hidden ? '' :
        replacement === photo ? originalCaption : gallery[replacement.id].name;
    };
    narrow.addEventListener('change', update);
    update();
  }
}
window.hunterMobilePhotos = showMobilePhotos([{"name":"Интерьер Sw Salon","selector":".s-hero__photo img[src=\"assets/hero.webp\"]","mobileSelector":".s-hero__bg img[src=\"assets/hero.webp\"]","original":"..\\sw-salon-15666269794-demo\\фото-с-карт\\01.jpg","target":[0.35,0.35,0.3,0.3]},{"name":"Кабинет салона","selector":".s-photos img[src=\"assets/gallery-1.webp\"]","original":"..\\sw-salon-15666269794-demo\\фото-с-карт\\02.jpg","target":[0.35,0.35,0.3,0.3]},{"name":"Зона ожидания","selector":".s-photos img[src=\"assets/gallery-2.webp\"]","original":"..\\sw-salon-15666269794-demo\\фото-с-карт\\03.jpg","target":[0.35,0.35,0.3,0.3]},{"name":"Деталь интерьера","selector":".s-photos img[src=\"assets/gallery-3.webp\"]","original":"..\\sw-salon-15666269794-demo\\фото-с-карт\\04.jpg","target":[0.35,0.35,0.3,0.3]}]);