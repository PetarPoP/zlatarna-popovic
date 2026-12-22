import { useEffect, useRef, useState } from 'react';
import AnimatedText from './AnimatedText.jsx';
import { asset, services } from './content.js';
import { useContent } from './content-context.js';
import { animate } from './math.js';
import { createPhotoEngraver } from './photo-engraver.js';

const loadImage = (url) => new Promise((resolve, reject) => {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = url;
});

export default function PhotoEngraving({ reveals, ask }) {
  const { photoEngraving: content } = useContent();
  const [example, setExample] = useState(0); // null = the visitor's own photo
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState('');
  const canvas = useRef(null);
  const engraver = useRef(null);
  const touched = useRef(false); // from then on the visitor is in charge, not the scroll
  const scrolled = useRef(0);
  const cancel = useRef(() => {});
  const request = useRef(0);
  const drag = useRef(null);
  const own = example === null;

  const burn = () => {
    touched.current = true;
    cancel.current();
    cancel.current = animate(1300, engraver.current.reveal);
  };

  const showExample = async (i, isFirst) => {
    const id = ++request.current;
    try {
      const image = await loadImage(content.examples[i].src);
      if (id !== request.current) return;
      engraver.current.setImage(image);
      if (isFirst) engraver.current.reveal(scrolled.current);
      else burn();
    } catch (reason) {
      console.error('Example did not load:', reason);
    }
  };

  useEffect(() => {
    engraver.current = createPhotoEngraver(canvas.current);
    reveals.current.photo = (t) => {
      scrolled.current = t;
      if (!touched.current) engraver.current.reveal(t);
    };
    showExample(0, true);
    return () => {
      request.current++;
      cancel.current();
    };
  }, []);

  const pickExample = (i) => {
    setExample(i);
    setError('');
    showExample(i);
  };

  const pickPhoto = async (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    const id = ++request.current;
    try {
      const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
      if (id !== request.current) return;
      engraver.current.setImage(image);
      setExample(null);
      setZoom(1);
      setError('');
      burn();
    } catch {
      setError('Ovu sliku ne možemo otvoriti. Probajte s JPG ili PNG fotografijom.');
    }
  };

  const adjust = (change) => {
    cancel.current();
    change();
    engraver.current.reveal(1);
  };

  const onPointerMove = (event) => {
    if (!drag.current) return;
    const [x, y] = drag.current;
    drag.current = [event.clientX, event.clientY];
    adjust(() => engraver.current.move(event.clientX - x, event.clientY - y));
  };

  return (
    <section className="photo dark" id="slika" data-photo-engraving>
      <div className="wide photo-grid">
        <div className="pendant">
          <img src={asset('privjesak.webp')} alt="Zlatni privjesak na lančiću" width="1000" height="1000" loading="lazy" decoding="async" />
          <canvas
            ref={canvas}
            role="img"
            aria-label="Fotografija ugravirana u privjesak"
            onPointerDown={(e) => {
              if (!own) return;
              drag.current = [e.clientX, e.clientY];
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={onPointerMove}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
          />
        </div>

        <div>
          <AnimatedText className="display title" effect="laser">{content.title}</AnimatedText>
          <AnimatedText as="p" className="body" effect="words">{content.text}</AnimatedText>
          <div className="photo-tools">
            <input className="only-read" type="file" id="photo-file" accept="image/*" onChange={pickPhoto} />
            <label className="button" htmlFor="photo-file">Stavi svoju fotografiju</label>
            {own && (
              <div className="photo-zoom">
                <label htmlFor="photo-zoom">Veličina</label>
                <input
                  id="photo-zoom"
                  type="range"
                  min="1"
                  max="3.5"
                  step="0.01"
                  value={zoom}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setZoom(next);
                    adjust(() => engraver.current.setZoom(next));
                  }}
                />
                <span className="quiet">Sliku pomičete povlačenjem po privjesku.</span>
              </div>
            )}
            <p className="error" role="alert">{error}</p>
            <div className="chips">
              {content.examples.map(({ label }, i) => (
                <button key={label} type="button" aria-pressed={example === i} onClick={() => pickExample(i)}>{label}</button>
              ))}
            </div>
            <p className="quiet">Fotografija ostaje na vašem uređaju, stranica je nikamo ne šalje.</p>
            <a className="link" href="#termin" onClick={() => ask(services.engraving, 'Gravura fotografije na privjesku')}>Dogovorite graviranje slike</a>
          </div>
        </div>
      </div>
    </section>
  );
}
