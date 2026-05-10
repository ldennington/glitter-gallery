export type Persona = {
  key: string;
  name: string;
  email: string;
  plan: "free" | "premium" | "enterprise";
  country: string;
};

export const PERSONAS: Persona[] = [
  {
    key: "aatxe",
    name: "Aatxe",
    email: "aatxe@glittergallery.test",
    plan: "free",
    country: "US",
  },
  {
    key: "basilisk",
    name: "Basilisk",
    email: "basilisk@glittergallery.test",
    plan: "premium",
    country: "US",
  },
  {
    key: "centaur",
    name: "Centaur",
    email: "centaur@glittergallery.test",
    plan: "premium",
    country: "CA",
  },
  {
    key: "dragon",
    name: "Dragon",
    email: "dragon@glittergallery.test",
    plan: "enterprise",
    country: "UK",
  },
  {
    key: "elf",
    name: "Elf",
    email: "elf@glittergallery.test",
    plan: "free",
    country: "CA",
  },
];

export const DEFAULT_PERSONA_KEY = PERSONAS[0].key;

export function getPersonaByKey(key: string | null | undefined): Persona {
  return PERSONAS.find((p) => p.key === key) ?? PERSONAS[0];
}
