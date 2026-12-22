// A stop motion film: one JSON file with every picture inside. Only the pictures around
// the current moment are unpacked, so that a phone does not run out of memory.
export class Frames {
  constructor(count, size, onReady) {
    this.count = count;
    this.size = size;
    this.onReady = onReady;
    this.open = new Map();
    this.busy = new Set();
    this.packed = null;
    this.started = false;
  }

  // poster = first picture on its own, visible while the rest is loading
  async load(url, poster) {
    if (this.started) return;
    this.started = true;
    if (poster) this.#unpack(0, fetch(poster).then((r) => r.blob()));
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      this.packed = await response.json();
      this.onReady();
    } catch (error) {
      console.error('Animation did not load:', error);
    }
  }

  async #unpack(i, source) {
    this.busy.add(i);
    try {
      const picture = await createImageBitmap(await source, { resizeWidth: this.size, resizeHeight: this.size, resizeQuality: 'high' });
      this.open.set(i, picture);
      this.onReady();
    } catch (error) {
      console.error('Frame', i, error);
    } finally {
      this.busy.delete(i);
    }
  }

  #want(i) {
    if (!this.packed || i < 0 || i >= this.count || this.open.has(i) || this.busy.has(i) || this.busy.size > 7) return;
    const text = atob(this.packed[i]);
    const bytes = new Uint8Array(text.length);
    for (let k = 0; k < text.length; k++) bytes[k] = text.charCodeAt(k);
    this.#unpack(i, new Blob([bytes], { type: 'image/webp' }));
  }

  // Closest picture that is ready. direction = 1 or -1, where the scroll is going
  get(i, direction, keep) {
    this.#want(i);
    for (let k = 1; k < 15; k++) {
      this.#want(i + k * direction);
      if (k < 4) this.#want(i - k * direction);
    }
    const byDistance = [...this.open.keys()].sort((a, b) => Math.abs(a - i) - Math.abs(b - i));
    if (byDistance.length > keep) this.#close(byDistance.pop());
    return this.open.get(byDistance[0]);
  }

  #close(i) {
    this.open.get(i).close();
    this.open.delete(i);
  }

  clear() {
    [...this.open.keys()].forEach((i) => this.#close(i));
  }
}
