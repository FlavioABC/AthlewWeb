import { colors, contact, designs } from "./catalog.mjs";

const money = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const options = (rows, key) => [...new Set(rows.map(row => row[key]))];

export function publicPrice(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? `S/ ${money.format(value)}`
    : "";
}

export function publicVariants(product) {
  return product.variants.filter(row => row.status !== "inactive");
}

export function orderable(row) {
  return row.status !== "unavailable";
}

export function orderVariants(product) {
  return publicVariants(product).filter(orderable);
}

export function matches(variant, selection) {
  return Object.entries(selection).every(([key, value]) => variant[key] === value);
}

export function orderDetails(product, selection, quantity) {
  if (!product?.published || !Number.isSafeInteger(quantity) || quantity < 1) return null;
  const variants = orderVariants(product).filter(row =>
    ["color", "size", "style", "stones", "design"].every(key => row[key] === selection[key])
  );
  if (variants.length !== 1) return null;
  const [row] = variants;
  const color = colors[row.color]?.name;
  const design = designs[row.design]?.name;

  if ((row.color && !color) || (row.stones === true && !design) || (row.stones !== true && row.design)) {
    return null;
  }

  const price = publicPrice(row.price);
  return [
    ["Producto", product.name],
    ...(color ? [["Color", color]] : []),
    ...(row.size ? [["Talla", row.size]] : []),
    ...(row.style ? [["Opción", row.style]] : []),
    ...(typeof row.stones === "boolean"
      ? [["Personalización", row.stones ? "Con piedras" : "Sin piedras"]] : []),
    ...(design ? [["Diseño de piedras", design]] : []),
    ["Cantidad", quantity],
    ...(row.sku ? [["SKU", row.sku]] : []),
    ...(price ? [["Precio unitario", price]] : []),
  ];
}

export function whatsappURL(details) {
  const base = `https://wa.me/${contact.whatsappNumber}`;
  if (!details) return base;
  const lines = details.map(([label, value]) => `${label}: ${value}`);
  const price = details.some(([label]) => label === "Precio unitario");
  const question = price
    ? "¿Podrían confirmarme la disponibilidad y los detalles para realizar la compra?"
    : "¿Podrían confirmarme la disponibilidad, el precio y los detalles para realizar la compra?";
  const message = [
    "¡Hola, Athlew!",
    "Estoy interesado/a en realizar un pedido.",
    lines.join("\n"),
    question,
    "¡Gracias!",
  ].join("\n\n");
  return `${base}?text=${encodeURIComponent(message)}`;
}
