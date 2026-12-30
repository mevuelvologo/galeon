(() => {
  const { categories, notes, locale, currency } = window.MENU;
  const nav = document.querySelector("#indice");
  const main = document.querySelector("main");
  const fotos = {
    "Hamburguesas": ["hamburguesas"], "Platos Combinados": ["platos-1"], "Mini platos": ["mini"],
    "Ensaladas": ["ensaladas"], "Pastas": ["pastas"], "Bocadillos": ["bocadillos"]
  };
  let lang = /^(es|gl|ca|eu)/.test(navigator.language) ? "es" : "en";
  try { lang = localStorage.getItem("idioma") || lang; } catch {}
  const t = s => (lang === "en" && window.EN[s]) || s;
  const fijos = [...document.querySelectorAll("[data-t]")].map(n => [n, n.textContent]);
  const boton = document.querySelector("#idioma");
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  // Orden: combos y hamburguesas primero, lo del día al final
  const primero = ["Menú del Día", "Sugerencias del Día"];
  const rank = c => primero.indexOf(c.name) + 1; // lo del día va al final
  const ordered = [...categories].sort((a, b) => rank(a) - rank(b));

  const pintar = () => {
    nav.replaceChildren(); main.replaceChildren(); document.querySelector("footer").replaceChildren();
    document.documentElement.lang = lang;
    boton.textContent = lang === "es" ? "English" : "Español";
    fijos.forEach(([n, texto]) => n.textContent = t(texto));
  ordered.forEach((cat, i) => {
    const id = "cat-" + i;
    const link = el("a", t(cat.name));
    link.href = "#" + id;
    nav.append(link);

    const section = el("section");
    section.id = id;
    (fotos[cat.name] || []).forEach(foto => {
      const marco = el("button", "", "foto");
      marco.type = "button";
      marco.setAttribute("aria-label", t("Ampliar foto"));
      const img = el("img");
      img.src = `assets/${foto}.webp`;
      img.alt = "";
      img.loading = "lazy";
      marco.append(img);
      section.append(marco);
    });
    if (cat.name === "Combos Makenry") {
      const img = el("img", "", "combos");
      img.src = "assets/combos.webp";
      img.alt = "";
      const banda = el("div", "", "banda");
      banda.append(img);
      section.append(banda);
    }
    const list = el("ul");
    cat.items.forEach(item => {
      // "Nº 17" se muestra como número grande, igual que en la carta impresa
      const combinado = /^Nº\s*(\d+)$/.exec(item.name || "");
      const code = item.code || (combinado && combinado[1]);
      const name = combinado ? "" : item.name;
      const li = el("li", "", [code && "num", !name && "solo"].filter(Boolean).join(" "));
      if (code) li.append(el("span", code, "code"));
      if (name) li.append(el("h3", t(name)));
      if (item.description) li.append(el("p", t(item.description), "desc"));
      const precio = el("span", "", "precio");
      const euro = el("img");
      euro.src = "assets/euro.png";
      euro.alt = "€";
      const n = item.price_eur;
      const cifra = n.toLocaleString(lang === "en" ? "en-IE" : locale, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
      precio.append(euro, el("span", cifra));
      li.append(precio);
      list.append(li);
    });
    section.append(el("h2", t(cat.name)), list);
    main.append(section);
  });

  [...notes, "Imágenes ilustrativas"].forEach(n => document.querySelector("footer").append(el("p", t(n))));

  };
  pintar();

  // Barra compacta: menú, anterior, categoría actual y siguiente
  const $ = s => document.querySelector(s);
  const barra = $("nav"), plegar = $("#plegar"), prev = $("#prev"), next = $("#next"), estado = $("#estado");
  let actual = 0, fijada = false, inicio = 0;
  const secciones = () => main.querySelectorAll("section");
  const abrir = abierto => {
    barra.classList.toggle("abierto", abierto);
    plegar.setAttribute("aria-expanded", abierto);
    plegar.setAttribute("aria-label", t(abierto ? "Contraer categorías" : "Ver categorías"));
    inicio = scrollY;
  };
  const dibujar = () => {
    [...nav.children].forEach((link, i) => link.toggleAttribute("aria-current", i === actual));
    estado.textContent = nav.children[actual].textContent;
    prev.disabled = actual === 0;
    next.disabled = actual === nav.children.length - 1;
    document.documentElement.style.scrollPaddingTop = barra.offsetHeight + 8 + "px";
  };
  const marcar = () => {
    // Tras elegir una categoría se respeta la elección, aunque no llegue arriba
    if (fijada) return;
    let index = 0;
    secciones().forEach((s, i) => {
      if (s.getBoundingClientRect().top < barra.offsetHeight + 60) index = i;
    });
    actual = index;
    dibujar();
  };
  const ir = i => {
    actual = i;
    fijada = true;
    dibujar();
    secciones()[i].scrollIntoView();
  };
  ["wheel", "touchmove", "keydown", "mousedown"].forEach(tipo => addEventListener(tipo, e => {
    if (!barra.contains(e.target)) fijada = false;
  }, { passive: true }));
  plegar.addEventListener("click", () => abrir(!barra.classList.contains("abierto")));
  prev.addEventListener("click", () => { abrir(false); ir(actual - 1); });
  next.addEventListener("click", () => { abrir(false); ir(actual + 1); });
  estado.addEventListener("click", () => { abrir(false); ir(actual); });
  nav.addEventListener("click", e => {
    const link = e.target.closest("a");
    if (!link) return;
    e.preventDefault();
    abrir(false);
    ir([...nav.children].indexOf(link));
  });
  addEventListener("scroll", () => {
    if (barra.classList.contains("abierto") && Math.abs(scrollY - inicio) > 10) abrir(false);
    marcar();
  }, { passive: true });
  abrir(false);
  marcar();
  boton.addEventListener("click", () => {
    lang = lang === "es" ? "en" : "es";
    try { localStorage.setItem("idioma", lang); } catch {}
    pintar();
    abrir(false);
    dibujar();
  });

  // Visor circular: se arrastra de izquierda a derecha
  const visor = $("#visor"), lente = $(".lente"), grande = lente.querySelector("img");
  const centrar = () => lente.scrollLeft = (lente.scrollWidth - lente.clientWidth) / 2;
  main.addEventListener("click", e => {
    const foto = e.target.closest(".foto");
    if (!foto) return;
    grande.src = foto.querySelector("img").src;
    visor.showModal();
    grande.decode().then(centrar, centrar);
  });
  $("#cerrar").addEventListener("click", () => visor.close());
  visor.addEventListener("click", e => { if (e.target === visor) visor.close(); });
  lente.addEventListener("pointermove", e => {
    if (e.pointerType === "mouse" && e.buttons === 1) lente.scrollLeft -= e.movementX;
  });
})();
