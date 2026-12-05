import i18n, { type Locale, type TranslationKey } from "../src/lib/i18n";

const locale: Locale = "en-US";
const key: TranslationKey = "app.title";

i18n.t("common", key);
i18n.t("common", "app.welcome", { name: "Vattir" });
void locale;

// @ts-expect-error Translation keys must exist in the default locale schema.
i18n.t("common", "app.notDefined");

// @ts-expect-error Interpolation values are required when the message contains placeholders.
i18n.t("common", "app.welcome");

// @ts-expect-error Interpolation values must be strings or numbers.
i18n.t("common", "app.welcome", { name: true });
