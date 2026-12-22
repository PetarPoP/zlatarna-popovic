import { Fragment } from 'react';

// Splits a sentence into letters (or words) that scene.js moves on scroll.
// Screen readers get the whole sentence. Effects are in text-effects.js.
export default function AnimatedText({ as: Tag = 'h2', effect, className, children }) {
  return (
    <Tag className={className} data-effect={effect}>
      <span className="only-read">{children}</span>
      <span aria-hidden="true">
        {children.split(' ').map((word, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            <span className="word">
              {effect === 'words' ? word : [...word].map((letter, k) => <span className="letter" key={k}>{letter}</span>)}
            </span>
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
