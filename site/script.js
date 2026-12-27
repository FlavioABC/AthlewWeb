import { products, colors, designs, placeholders } from "./catalog.mjs";
import {
  matches, options, orderable, orderDetails, publicPrice, publicVariants, whatsappURL,
} from "./order.mjs";

const byId = id => document.getElementById(id);
const node = (tag, className, content) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
};
const unique = values => [...new Set(values.filter(value => value !== undefined))];
const normalize = value => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es").trim();
const yesNo = value => value === true ? "Con piedras" : "Sin piedras";
const unknownPrice = "Consultar precio por WhatsApp";
const localImage = /^(?:assets\/[a-z\d_-]+(?:\/[a-z\d_-]+)*\.(?:svg|avif|webp|png|jpe?g))$/i;

const navToggle = byId("nav-toggle");
const nav = byId("nav-menu");
const compactNav = window.matchMedia("(max-width: 760px)");
function setMenu(open) {
  nav.hidden = compactNav.matches && !open;
  navToggle.hidden = !compactNav.matches;
  navToggle.setAttribute("aria-expanded", String(open && compactNav.matches));
}
setMenu(false);
compactNav.addEventListener("change", () => setMenu(false));
navToggle.addEventListener("click", () => setMenu(nav.hidden));
nav.addEventListener("click", event => {
  if (!event.target.closest("a") || !compactNav.matches) return;
  const section = document.getElementById(event.target.closest("a").hash.slice(1));
  setMenu(false);
  if (section) {
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && compactNav.matches && !nav.hidden && !byId("product-dialog").open) {
    setMenu(false);
    navToggle.focus();
  }
});

for (const link of document.querySelectorAll("[data-contact]")) {
  link.href = whatsappURL();
  link.target = "_blank";
  link.rel = "noopener noreferrer";
}

const catalog = products.filter(product => product.published);
const filterForm = byId("filters");
const search = byId("search");
const filters = {};
const variantStones = product => unique([...options(publicVariants(product), "stones"), product.stones]);
const filtersConfig = [
  ["category", "Categoría", product => [product.category], value => value, 2],
  ["type", "Tipo de prenda", product => [product.type], value => value, 2],
  ["color", "Color", product => options(publicVariants(product), "color"), value => colors[value]?.name, 1],
  ["size", "Talla", product => options(publicVariants(product), "size"), value => value, 1],
  ["stones", "Piedras", variantStones, yesNo, 2],
];

function makeSelect(id, prompt, entries) {
  const input = node("select");
  input.id = id;
  input.add(new Option(prompt, ""));
  for (const [label, value, disabled] of entries) {
    const choice = new Option(label, String(value));
    choice.disabled = Boolean(disabled);
    input.add(choice);
  }
  return input;
}

function labeled(label, input) {
  const wrapper = node("label");
  wrapper.htmlFor = input.id;
  wrapper.append(node("span", "", label), input);
  return wrapper;
}

for (const [key, label, getValues, format, minimum] of filtersConfig) {
  const values = unique(catalog.flatMap(getValues)).filter(value => format(value));
  if (values.length < minimum) continue;
  if (key === "type" && filters.category && catalog.every(product => product.type === product.category)) continue;
  const input = makeSelect(`filter-${key}`, "Cualquiera", values.map(value => [format(value), value]));
  filters[key] = input;
  byId("filter-options").append(labeled(label, input));
}
filterForm.hidden = catalog.length === 0;

function fallbackFor(product) {
  return placeholders[product.placeholder] ?? placeholders.polo;
}

function mediaEntries(product, color) {
  const images = product.images ?? [];
  return [...images.filter(image => color && image.color === color), ...images.filter(image => !image.color)]
    .filter(image => typeof image.src === "string" && localImage.test(image.src));
}

function mediaFrame(entry, fallback, alt, lazy = true) {
  const figure = node("figure", "product-media");
  const img = node("img");
  img.width = 600;
  img.height = 560;
  img.loading = lazy ? "lazy" : "eager";
  img.decoding = "async";
  const caption = node("figcaption", "image-caption");
  const placeholder = () => {
    img.alt = alt;
    img.src = fallback;
    figure.classList.add("placeholder");
    caption.textContent = "Ilustración referencial";
  };
  img.addEventListener("error", () => {
    if (img.getAttribute("src") === fallback) img.hidden = true;
    else placeholder();
  });
  if (entry) {
    img.alt = entry.alt || alt;
    img.src = entry.src;
    caption.hidden = true;
  } else placeholder();
  img.addEventListener("error", () => { caption.hidden = false; });
  figure.append(img, caption);
  return figure;
}

function renderCatalog() {
  const query = normalize(search.value);
  const filtered = catalog.filter(product => {
    const names = [product.name, ...(product.searchTerms ?? [])];
    if (query && !names.some(name => normalize(name).includes(query))) return false;
    if (["category", "type"].some(key => filters[key]?.value && filters[key].value !== product[key])) return false;
    const selected = ["color", "size", "stones"].filter(key => filters[key]?.value);
    if (!selected.length) return true;
    if (selected.length === 1 && selected[0] === "stones") {
      return variantStones(product).some(value => String(value) === filters.stones.value);
    }
    return publicVariants(product).some(row =>
      selected.every(key => filters[key].value === String(row[key]))
    );
  });
  byId("catalog-status").textContent = catalog.length
    ? `${filtered.length} ${filtered.length === 1 ? "prenda" : "prendas"}`
    : "El catálogo se está actualizando. Consulta a Athlew por WhatsApp.";
  byId("empty-state").hidden = filtered.length !== 0 || catalog.length === 0;
  const cards = filtered.map(product => {
    const article = node("article", "product-card");
    const rows = publicVariants(product);
    const prices = unique(rows.map(row => publicPrice(row.price)));
    const colorCount = unique(options(rows, "color")).length;
    const pictureEntries = mediaEntries(product, filters.color?.value);
    const info = node("div", "card-info");
    const button = node("button", "button card-button", "Ver detalles");
    button.type = "button";
    button.setAttribute("aria-label", `Ver detalles de ${product.name}`);
    button.addEventListener("click", () => openProduct(product, button, filters.color?.value));
    info.append(node("p", "eyebrow", product.category), node("h3", "", product.name));
    const features = [
      colorCount ? `${colorCount} ${colorCount === 1 ? "color" : "colores"}` : "",
      variantStones(product).length === 1 ? yesNo(variantStones(product)[0]) : "",
    ].filter(Boolean).join(" · ");
    if (features) info.append(node("p", "card-options", features));
    info.append(node("p", "card-price", prices.length === 1 && prices[0] ? prices[0] : unknownPrice), button);
    article.append(mediaFrame(pictureEntries[0], fallbackFor(product), `Silueta referencial de ${product.type.toLowerCase()}`), info);
    return article;
  });
  byId("products").replaceChildren(...cards);
}

filterForm.addEventListener("submit", event => event.preventDefault());
filterForm.addEventListener("input", renderCatalog);
filterForm.addEventListener("reset", () => queueMicrotask(renderCatalog));
byId("clear-empty").addEventListener("click", () => {
  filterForm.reset();
  search.focus();
});
renderCatalog();

const dialog = byId("product-dialog");
const detail = byId("product-detail");
let opener;
byId("close-product").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  document.body.classList.remove("dialog-open");
  opener?.focus({ preventScroll: true });
});

function gallery(product, color) {
  const images = mediaEntries(product, color);
  const group = node("div", "gallery");
  const frame = node("div");
  const alt = `Silueta referencial de ${product.type.toLowerCase()}`;
  frame.append(mediaFrame(images[0], fallbackFor(product), alt, false));
  group.append(frame);
  if (images.length > 1) {
    const choices = node("div", "gallery-options");
    choices.setAttribute("aria-label", "Fotos de la prenda");
    images.forEach((image, index) => {
      const button = node("button", "button button-quiet", String(index + 1));
      button.type = "button";
      button.setAttribute("aria-label", `Ver imagen ${index + 1}`);
      button.setAttribute("aria-pressed", String(index === 0));
      button.addEventListener("click", () => {
        for (const choice of choices.children) choice.setAttribute("aria-pressed", String(choice === button));
        frame.replaceChildren(mediaFrame(image, fallbackFor(product), alt, false));
      });
      choices.append(button);
    });
    group.append(choices);
  }
  return group;
}

function radioGroup(caption, field, values, selected, allowed, format, onChange) {
  const group = node("fieldset", "choice-group");
  group.append(node("legend", "", caption));
  const list = node("div", "choice-list");
  values.forEach((value, index) => {
    const label = node("label", "choice");
    const input = node("input");
    input.type = "radio";
    input.name = field;
    input.id = `option-${field}-${index}`;
    input.checked = selected === value;
    input.disabled = !allowed.includes(value);
    input.addEventListener("change", () => onChange(value, input.id));
    const content = node("span", "choice-content");
    if (field === "color" && /^#[\da-f]{6}$/i.test(colors[value]?.swatch ?? "")) {
      const dot = node("span", "swatch");
      dot.style.backgroundColor = colors[value].swatch;
      dot.setAttribute("aria-hidden", "true");
      content.append(dot);
    }
    content.append(document.createTextNode(format(value)));
    label.append(input, content);
    list.append(label);
  });
  group.append(list);
  return group;
}

function openProduct(product, trigger, color) {
  opener = trigger;
  const rows = publicVariants(product);
  const all = rows.filter(orderable);
  const state = {};
  if (color && all.some(row => row.color === color)) state.color = color;
  let lastColor;
  let quantity = "1";
  const imagePanel = node("div", "image-panel");
  const config = node("div", "configuration");
  const title = node("h2", "", product.name);
  title.id = "product-title";
  const controls = node("div", "options-stack");
  const feedback = node("p", "validation");
  feedback.id = "order-feedback";
  feedback.setAttribute("role", "status");
  const summary = node("dl", "summary");
  const price = node("p", "detail-price");
  const form = node("form", "order-form");
  form.noValidate = true;
  const quantityInput = node("input");
  quantityInput.id = "quantity";
  quantityInput.type = "number";
  quantityInput.inputMode = "numeric";
  quantityInput.min = "1";
  quantityInput.step = "1";
  quantityInput.required = true;
  quantityInput.value = quantity;
  const quantityLabel = labeled("Cantidad", quantityInput);
  quantityLabel.className = "quantity";
  const submit = node("a", "button button-primary order-button", "Solicitar por WhatsApp ↗");
  submit.tabIndex = 0;
  submit.setAttribute("role", "link");
  submit.setAttribute("aria-describedby", feedback.id);
  submit.target = "_blank";
  submit.rel = "noopener noreferrer";
  form.append(controls, quantityLabel, node("h3", "summary-title", "Tu configuración"), summary, feedback, submit);
  config.append(node("p", "eyebrow", product.category), title);
  if (product.description) config.append(node("p", "detail-description", product.description));
  config.append(price);
  if (all.length) {
    config.append(form);
  } else {
    const inquiryURL = new URL(whatsappURL());
    inquiryURL.searchParams.set("text", `¡Hola, Athlew! ¿Podrían confirmarme las opciones disponibles y el precio de ${product.name}?`);
    const inquiry = node("a", "button button-primary", "Consultar por WhatsApp ↗");
    inquiry.href = inquiryURL.href;
    inquiry.target = "_blank";
    inquiry.rel = "noopener noreferrer";
    config.append(node("p", "validation", "Disponibilidad por confirmar."), inquiry);
  }
  detail.replaceChildren(imagePanel, config);

  const fields = [
    ["color", "Color", value => colors[value]?.name ?? value],
    ["size", "Talla", value => value],
    ["style", "Opción", value => value],
    ["stones", "Personalización", yesNo],
    ["design", "Diseño de piedras", value => designs[value]?.name ?? value],
  ];
  const requiredChoice = [
    ["color", "Selecciona un color."],
    ["size", "Selecciona una talla."],
    ["style", "Selecciona una opción."],
    ["stones", "Selecciona la personalización."],
    ["design", "Selecciona un diseño de piedras."],
  ];

  function resolveRows() {
    let candidates = all;
    for (const [key] of fields) {
      if (key === "design" && state.stones !== true) {
        delete state.design;
        continue;
      }
      const allowed = unique(options(candidates, key));
      if (!allowed.includes(state[key])) delete state[key];
      if (key === "stones" && state.stones === undefined) {
        if (allowed.includes(false)) state.stones = false;
        else if (allowed.includes(true)) state.stones = true;
      }
      if (key === "style" && allowed.length === 1 && candidates.every(row => row.style !== undefined)) {
        state.style = allowed[0];
      }
      if (state[key] !== undefined) candidates = candidates.filter(row => matches(row, { [key]: state[key] }));
    }
    return candidates;
  }

  function updateOrder() {
    const count = Number(quantity);
    const candidates = resolveRows();
    const exact = orderDetails(product, state, count);
    const priceOptions = unique(candidates.map(row => publicPrice(row.price)));
    price.textContent = priceOptions.length === 1 && priceOptions[0] ? priceOptions[0] : unknownPrice;
    const required = requiredChoice.find(([key]) => {
      if (key === "design" && state.stones !== true) return false;
      return state[key] === undefined && candidates.some(row => row[key] !== undefined);
    });
    const partial = [
      ...fields.filter(([key]) => state[key] !== undefined).map(([key, label, format]) => [label, format(state[key])]),
      ...(Number.isSafeInteger(count) && count > 0 ? [["Cantidad", count]] : []),
    ];
    summary.replaceChildren(...(exact ? exact.filter(([label]) => label !== "Producto") : partial)
      .flatMap(([label, value]) => [node("dt", "", label), node("dd", "", value)]));
    if (exact) {
      submit.href = whatsappURL(exact);
      submit.removeAttribute("aria-disabled");
      feedback.textContent = "Athlew confirmará la disponibilidad.";
      return;
    }
    submit.removeAttribute("href");
    submit.setAttribute("aria-disabled", "true");
    const validQuantity = Number.isSafeInteger(count) && count > 0;
    feedback.textContent = required?.[1] ?? (validQuantity
      ? "Revisa las opciones de tu configuración."
      : "Ingresa una cantidad entera mayor que cero.");
  }

  function setValue(key, value, restoreFocus) {
    state[key] = value;
    drawOptions();
    if (restoreFocus) byId(restoreFocus)?.focus({ preventScroll: true });
  }

  function drawOptions() {
    resolveRows();
    let candidates = all;
    const panels = [];
    for (const [key, label, format] of fields) {
      if (key === "design" && state.stones !== true) continue;
      const values = unique(options(key === "color" ? rows : candidates, key));
      const allowed = unique(options(candidates, key));
      if (!values.length) continue;
      if (key === "design") {
        const input = makeSelect("stone-design", "Selecciona un diseño de piedras", values.map(value => [format(value), value]));
        input.value = state.design ?? "";
        input.required = true;
        input.addEventListener("change", () => setValue(key, input.value || undefined, input.id));
        panels.push(labeled(label, input));
        const design = designs[state.design];
        const preview = design?.images?.find(image => localImage.test(image.src));
        if (preview) panels.push(mediaFrame(preview, "assets/pedreria.svg", "Ilustración referencial de pedrería"));
      } else if (key === "stones" && values.length === 1) {
        const text = node("p", "fixed-option", format(values[0]));
        panels.push(text);
      } else if (key !== "style" || values.length > 1) {
        panels.push(radioGroup(label, key, values, state[key], allowed, format,
          (value, id) => setValue(key, value, id)));
      }
      if (state[key] !== undefined) candidates = candidates.filter(row => matches(row, { [key]: state[key] }));
    }
    if (panels.length && panels[0].querySelector?.(".swatch")) {
      panels[0].append(node("p", "option-note", "Tonos referenciales."));
    }
    controls.replaceChildren(...panels);
    if (!imagePanel.firstChild || lastColor !== state.color) {
      imagePanel.replaceChildren(gallery(product, state.color));
      lastColor = state.color;
    }
    updateOrder();
  }

  quantityInput.addEventListener("input", () => {
    quantity = quantityInput.value;
    updateOrder();
  });
  form.addEventListener("submit", event => event.preventDefault());
  submit.addEventListener("click", event => {
    updateOrder();
    if (!submit.hasAttribute("href")) event.preventDefault();
  });
  submit.addEventListener("keydown", event => {
    if (event.key === " " || (event.key === "Enter" && !submit.hasAttribute("href"))) {
      event.preventDefault();
      submit.click();
    }
  });

  drawOptions();
  dialog.showModal();
  document.body.classList.add("dialog-open");
}
