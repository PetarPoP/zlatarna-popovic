import { createContext, useContext } from 'react';

/** Everything the CMS can change, in the shape of `defaults` in content.js. */
export const ContentContext = createContext(null);
export const useContent = () => useContext(ContentContext);
