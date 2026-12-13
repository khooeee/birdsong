/** Settings language names → ISO 639 codes for Inworld STT; unmapped names are left to auto-detect. */
const CODES: Record<string, string> = {
  Arabic: "ar",
  Chinese: "zh",
  Czech: "cs",
  Danish: "da",
  Dutch: "nl",
  English: "en",
  Finnish: "fi",
  French: "fr",
  German: "de",
  Greek: "el",
  Hindi: "hi",
  Hungarian: "hu",
  Indonesian: "id",
  Italian: "it",
  Japanese: "ja",
  Korean: "ko",
  Macedonian: "mk",
  Malay: "ms",
  Persian: "fa",
  Polish: "pl",
  Portuguese: "pt",
  Romanian: "ro",
  Russian: "ru",
  Spanish: "es",
  Swedish: "sv",
  Thai: "th",
  Turkish: "tr",
  Vietnamese: "vi",
};

/** The STT language hint for a settings language name, or undefined to let STT detect it. */
export function sttLanguage(name: string): string | undefined {
  return CODES[name];
}
