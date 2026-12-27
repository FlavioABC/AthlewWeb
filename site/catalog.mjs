export const contact = { whatsappNumber: "51973683167" };

// Las claves de color son identificadores internos del catálogo.
export const colors = {
  RJ: { name: "Rojo", swatch: "#b72d3c" },
  NE: { name: "Negro", swatch: "#242229" },
  CE: { name: "Celeste", swatch: "#9dcbe2" },
  LI: { name: "Lila", swatch: "#ac7fc4" },
  BL: { name: "Blanco", swatch: "#f4f2f2" },
  RV: { name: "Rojo vino", swatch: "#803b4d" },
  BU: { name: "Burdeos", swatch: "#581f36" },
  RO: { name: "Rosado", swatch: "#e5a1b4" },
  RN: { name: "Rosa nude", swatch: "#c9938e" },
  FU: { name: "Fucsia", swatch: "#c93882" },
  LV: { name: "Lavanda", swatch: "#c2b2e3" },
  AA: { name: "Azul acero", swatch: "#547b99" },
  AM: { name: "Azul marino", swatch: "#233954" },
  AZI: { name: "Azulino", swatch: "#335f9f" },
  CA: { name: "Celeste acero", swatch: "#7ea8bd" },
  VA: { name: "Verde agua", swatch: "#82c6b9" },
  VS: { name: "Verde salvia", swatch: "#94a584" },
  CM: { name: "Camote", swatch: "#2D0C20" },
  ME: { name: "Melón", swatch: "#eea388" },
  AV: { name: "Amarillo vainilla", swatch: "#edd79d" },
  PP: { name: "Plomo plata", swatch: "#a9aab2" },
};

const finishes = {
  delicada: "Delicada",
  elaborada: "Elaborada",
  exclusiva: "Exclusiva",
  "insertos-pedreria": "Diseño propio de pedrería",
  "vestido-aurora": "150–200 piedras",
  "vestido-aura": "250 piedras",
  "vestido-elara": "300 piedras",
  "vestido-vela": "350 piedras",
  "vestido-brilliance": "400 piedras",
  "vestido-eclat": "500 piedras",
  "vestido-crown": "600 piedras",
  "vestido-elan": "700 piedras",
  "vestido-divina": "1000 piedras",
  "vestido-elite": "Swarovski original",
  "guante-essential-glow": "Con pedrería",
};

export const designs = {
  "piedras-cuello": { name: "Piedras Cuello", code: "PCU", images: [] },
  ...Object.fromEntries(Object.entries(finishes).map(([id, name]) => [id, { name, images: [] }])),
};

export const placeholders = {
  polo: "assets/polo.svg",
  bvd: "assets/bvd.svg",
  pantalon: "assets/pantalon.svg",
  casaca: "assets/casaca.svg",
  vestido: "assets/vestido.svg",
  guante: "assets/guante.svg",
  conjunto: "assets/conjunto.svg",
};

const garmentSizes = ["6", "8", "10", "12", "14", "16", "S", "M", "L", "XL"];
const gloveSizes = ["Niña", "Adulta"];
const garmentColors = Object.keys(colors);

function catalogGroup(category, type, placeholder, models, sizes = garmentSizes, colorIds = garmentColors) {
  return models.map(({ id, name, description, styles = [undefined], stones, design }) => ({
    id, name, category, type, description, placeholder,
    images: [],
    published: true,
    variants: colorIds.flatMap(color =>
      sizes.flatMap(size =>
        styles.map(style => ({
          color, size,
          ...(style ? { style } : {}),
          ...(design ? { stones: true, design } : {}),
          ...(stones === false ? { stones: false } : {}),
        }))
      )
    ),
  }));
}

const poles = catalogGroup("Polos", "Polo", "polo", [
  { id: "polo-alma-core", name: "Alma Core", description: "Básico" },
  { id: "polo-bella-glace", name: "Bella Glacé", description: "Mangas de tul" },
  { id: "polo-bia-lace", name: "Bia Lace", description: "Mangas de encaje" },
  { id: "polo-clio-glace", name: "Clío Glacé", description: "Espalda de tul" },
  { id: "polo-cora-lace", name: "Cora Lace", description: "Espalda de encaje" },
  { id: "polo-danae-glace", name: "Dánae Glacé", description: "Mangas y espalda de tul" },
  { id: "polo-dione-lace", name: "Dione Lace", description: "Mangas y espalda de encaje" },
  { id: "polo-eos-glace", name: "Eos Glacé", description: "Completamente de tul" },
  { id: "polo-electra-lace", name: "Electra Lace", description: "Completamente de encaje" },
  { id: "polo-fauna-glace", name: "Fauna Glacé", description: "Ranglán de tul" },
  { id: "polo-freya-lace", name: "Freya Lace", description: "Ranglán de encaje" },
  { id: "polo-gaia-glace", name: "Gaia Glacé", description: "Doble espalda de tul" },
  { id: "polo-gauri-lace", name: "Gauri Lace", description: "Doble espalda de encaje" },
  { id: "polo-hera-allure", name: "Hera Allure", description: "Tiritas en la espalda" },
  { id: "polo-ilaria-glace", name: "Ilaria Glacé", description: "Corte V de tul" },
  { id: "polo-isis-lace", name: "Isis Lace", description: "Corte V de encaje" },
]);

const tanks = catalogGroup("BVDs", "BVD", "bvd", [
  { id: "bvd-allure", name: "Allure", description: "Básico con ribete", styles: ["Corto", "Largo"] },
  { id: "bvd-balance", name: "Balance", description: "Doble tela", styles: ["Corto", "Largo"] },
  { id: "bvd-confidence", name: "Confidence", description: "Cuello alto sin mangas" },
  { id: "bvd-dynamic", name: "Dynamic", description: "Top corto de doble tiras" },
  { id: "bvd-ethereal", name: "Ethereal", description: "Corte olímpico" },
]);

const trousers = catalogGroup("Leggings", "Legging", "pantalon", [
  { id: "legging-aria-pure", name: "Aria Pure", description: "Pretina clásica. Sin piedras", stones: false },
  { id: "legging-aria-glow", name: "Aria Glow", description: "Pretina clásica. Pedrería delicada", design: "delicada" },
  { id: "legging-aria-radiance", name: "Aria Radiance", description: "Pretina clásica. Pedrería elaborada", design: "elaborada" },
  { id: "legging-aria-couture", name: "Aria Couture", description: "Pretina clásica. Pedrería exclusiva", design: "exclusiva" },
  { id: "legging-cross-pure", name: "Cross Pure", description: "Pretina cruzada. Sin piedras", stones: false },
  { id: "legging-cross-glow", name: "Cross Glow", description: "Pretina cruzada. Pedrería delicada", design: "delicada" },
  { id: "legging-cross-radiance", name: "Cross Radiance", description: "Pretina cruzada. Pedrería elaborada", design: "elaborada" },
  { id: "legging-cross-couture", name: "Cross Couture", description: "Pretina cruzada. Pedrería exclusiva", design: "exclusiva" },
  { id: "legging-essence", name: "Essence", description: "Insertos con diseño propio de pedrería", design: "insertos-pedreria" },
  { id: "legging-frame", name: "Frame", description: "Franja gruesa lateral" },
]);

const dresses = catalogGroup("Vestidos", "Vestido", "vestido", [
  ["vestido-aurora", "Aurora"],
  ["vestido-aura", "Aura"],
  ["vestido-elara", "Elara"],
  ["vestido-vela", "Vela"],
  ["vestido-brilliance", "Brilliance"],
  ["vestido-eclat", "Éclat"],
  ["vestido-crown", "Crown"],
  ["vestido-elan", "Élan"],
  ["vestido-divina", "Divina"],
  ["vestido-elite", "Élite"],
].map(([id, name]) => ({ id, name, description: finishes[id], design: id })));

const gloves = catalogGroup("Guantes", "Guante", "guante", [
  { id: "guante-essential", name: "Essential", description: "Guante negro de lana, sin pedrería", stones: false },
  { id: "guante-essential-glow", name: "Essential Glow", description: "Guante negro de lana, con pedrería", design: "guante-essential-glow" },
], gloveSizes, ["NE"]);

export const products = [...poles, ...tanks, ...trousers, ...dresses, ...gloves];
