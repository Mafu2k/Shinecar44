import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import * as common from "@zxcvbn-ts/language-common";
import * as polish from "@zxcvbn-ts/language-pl";

export const MIN_PASSWORD_LENGTH = 12;
export const MIN_PASSWORD_SCORE = 3;

const zxcvbn = new ZxcvbnFactory({
  dictionary: { ...common.dictionary, ...polish.dictionary },
  graphs: common.adjacencyGraphs,
  translations: polish.translations,
  useLevenshteinDistance: true,
});

export function validateStrongPassword(pw: string, userInputs: string[]): true | string {
  if (typeof pw !== "string" || pw.length < MIN_PASSWORD_LENGTH) {
    return `Hasło musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków.`;
  }
  const inputs = userInputs.flatMap((input) => [input, ...input.split(/[^\p{L}\p{N}]+/u)]);
  const result = zxcvbn.check(pw, inputs.filter((input) => input.length >= 3));
  if (result.score >= MIN_PASSWORD_SCORE) return true;

  const hint = result.feedback.warning ?? result.feedback.suggestions[0];
  return [
    "Hasło jest za łatwe do odgadnięcia. Użyj kilku niepowiązanych słów albo dłuższego zdania.",
    hint,
  ]
    .filter(Boolean)
    .join(" ");
}
