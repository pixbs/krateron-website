// The languages of the site: their files in `words`. The first one stands at the root, each other one under its name.
export const LANGUAGES = ['en'];
export const root = (language) => (language === LANGUAGES[0] ? '' : `/${language.toLowerCase()}`);
