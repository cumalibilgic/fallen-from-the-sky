/** Groups the 450+ class labels of the Meteoritical Bulletin into kinds a visitor can tell apart. */
export const KINDS = [
  "ordinary", "enstatite", "carbonaceous", "vesta", "achondrite",
  "martian", "lunar", "iron", "stonyIron", "unknown",
];

const RULES = [
  [/^Martian/i, "martian"],
  [/^Lunar/i, "lunar"],
  [/^(Relict )?iron/i, "iron"],
  [/^(Pallasite|Mesosiderite)/i, "stonyIron"],
  [/^(Howardite|Eucrite|Diogenite)/i, "vesta"],
  [/^(Ureilite|Aubrite|Acapulcoite|Lodranite|Winonaite|Brachinite|Angrite|Achondrite|Enst achon)/i, "achondrite"],
  [/^(EH|EL|E\d|E$|E-)/, "enstatite"],
  [/^(CI|CM|CO|CV|CK|CR|CH|CB|C\d|C$|C-)/, "carbonaceous"],
  [/^(H|L|LL|OC|Relict (OC|H|L))(?![a-z])/, "ordinary"],
];

export function classify(label) {
  for (const [pattern, kind] of RULES) if (pattern.test(label.trim())) return kind;
  return "unknown";
}
