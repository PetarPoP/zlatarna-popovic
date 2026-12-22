import { useEffect, useRef, useState } from 'react';
import AnimatedText from './AnimatedText.jsx';
import { asset, services } from './content.js';
import { useContent } from './content-context.js';
import { animate, whenSeen } from './math.js';
import { createPhotoEngraver } from './photo-engraver.js';

const loadImage = (url) => new Promise((resolve, reject) => {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = url;
});

export default function PhotoEngraving({ ask }) {
  const { photoEngraving: content } = useContent();
  const [example, setExample] = useState(0);
  const canvas = useRef(null);
  const engraver = useRef(null);
  const cancel = useRef(() => {});
  const request = useRef(0); // only the last picked picture is burned

  const showExample = async (i) => {
    const id = ++request.current;
    try {
      const [image] = await Promise.all([loadImage(content.examples[i].src), whenSeen(canvas.current, 0.6)]);
      if (id !== request.current) return;
      cancel.current();
      engraver.current.setImage(image);
      cancel.current = animate(1500, engraver.current.reveal);
    } catch (reason) {
      console.error('Example did not load:', reason);
    }
  };

  useEffect(() => {
    engraver.current = createPhotoEngraver(canvas.current);
    showExample(0);
    return () => {
      request.current++;
      cancel.current();
    };
  }, []);

  const pickExample = (i) => {
    setExample(i);
    showExample(i);
  };

  return (
    <section className="photo dark" id="slika">
      <div className="wide photo-grid">
        <div className="pendant">
          <img src={asset('privjesak.webp')} alt="Zlatni privjesak na lančiću" width="1000" height="1000" loading="lazy" decoding="async" />
          <canvas ref={canvas} role="img" aria-label="Fotografija ugravirana u privjesak" />
        </div>

        <div>
          <AnimatedText className="display title" effect="laser">{content.title}</AnimatedText>
          <AnimatedText as="p" className="body" effect="words">{content.text}</AnimatedText>
          <div className="photo-tools">
            <a className="button" href="#termin" onClick={() => ask(services.engraving, 'Gravura fotografije na privjesku')}>Dogovorite graviranje slike</a>
            <div className="chips">
              {content.examples.map(({ label }, i) => (
                <button key={label} type="button" aria-pressed={example === i} onClick={() => pickExample(i)}>{label}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
