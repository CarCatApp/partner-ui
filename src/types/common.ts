export type Lang = "az" | "en" | "ru";

/** Text the API or the panel keeps in several languages. */
export type LocalizedText = Partial<Record<Lang, string | null>>;

/** Looks a text of the panel up by its key. */
export type Translate = (key: string) => string;
