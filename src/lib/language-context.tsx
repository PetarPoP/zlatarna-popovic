import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createContext, type ReactNode, useContext, useState } from "react";
import { readCookie } from "@/server/auth";
import { type Language, type Translations, translations } from "./translations";

const LANGUAGE_COOKIE = "language";

function toLanguage(value: string | undefined | null): Language {
  return value === "en" ? "en" : "hr";
}

/** The saved language: from the request cookie on the server, from document.cookie in the browser. */
export const readLanguage = createIsomorphicFn()
  .server(() => toLanguage(readCookie(getRequest(), LANGUAGE_COOKIE)))
  .client(() =>
    toLanguage(
      document.cookie
        .split("; ")
        .find((part) => part.startsWith(`${LANGUAGE_COOKIE}=`))
        ?.split("=")[1],
    ),
  );

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

export const LanguageProvider = ({
  initialLanguage,
  children,
}: {
  initialLanguage: Language;
  children: ReactNode;
}) => {
  const [language, setLanguageState] = useState<Language>(initialLanguage);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not in all browsers yet
    document.cookie = `${LANGUAGE_COOKIE}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.documentElement.lang = lang;
  };

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t: translations[language] }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
