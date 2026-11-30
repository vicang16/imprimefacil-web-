(function () {
  const USUARIO_GH = "vicang16";
  const REPO_GH = "imprimefacil-web-";
  const CARPETA_PDFS = "pdfs";
  const POR_PAGINA = 12;

  const contenedor = document.getElementById("catalogo-dinamico");
  if (!contenedor) return;

  const prefijos = (contenedor.dataset.prefijo || "")
    .toLowerCase()
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const iconoDefault = contenedor.dataset.icono || "📄";

  let todosLosArchivos = [];
  let filtrados = [];
  let paginaActual = 1;

  function coincidePrefijo(nombreArchivo) {
    if (!prefijos.length) return true;
    const bajo = nombreArchivo.toLowerCase();
    return prefijos.some((pref) => bajo.startsWith(pref));
  }

  function formatearTitulo(nombreArchivo) {
    let limpio = nombreArchivo.replace(/\.pdf$/i, "");
    const bajo = limpio.toLowerCase();
    const prefEncontrado = prefijos.find((pref) => bajo.startsWith(pref));
    if (prefEncontrado) {
      limpio = limpio.slice(prefEncontrado.length);
    }
    limpio = limpio.replace(/^[-_]+/, "").replace(/[-_]+/g, " ").trim();
    if (!limpio) limpio = nombreArchivo.replace(/\.pdf$/i, "");
    return limpio
      .split(" ")
      .filter(Boolean)
      .map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1))
      .join(" ");
  }

  function renderizar() {
    const grid = document.getElementById("grid-pdfs-auto");
    const estado = document.getElementById("estado-carga-pdfs");
    const paginacion = document.getElementById("paginacion-pdfs");

    if (!filtrados.length) {
      estado.style.display = "block";
      estado.textContent = "Aún no hay archivos PDF disponibles en esta sección.";
      grid.innerHTML = "";
      paginacion.innerHTML = "";
      return;
    }

    estado.style.display = "none";
    const totalPaginas = Math.ceil(filtrados.length / POR_PAGINA);
    if (paginaActual > totalPaginas) paginaActual = 1;

    const inicio = (paginaActual - 1) * POR_PAGINA;
    const visibles = filtrados.slice(inicio, inicio + POR_PAGINA);

    grid.innerHTML = visibles
      .map((item) => {
        const rutaLocal = `../${CARPETA_PDFS}/${encodeURIComponent(item.name)}`;
        const tituloSeguro = item.titulo.replace(/'/g, "\\'").replace(/"/g, "&quot;");
        return `
          <article class="card-pdf">
            <div>
              <div class="miniatura-pdf" onclick="abrirVisor('${rutaLocal}', '${tituloSeguro}')">
                <div class="icono-doc">${iconoDefault}</div>
                <span>👁️ Clic para previsualizar</span>
              </div>
              <h3>${item.titulo}</h3>
              <p>Archivo: <strong>${item.name}</strong> — Listo para imprimir en A4 o Carta.</p>
            </div>
            <div class="acciones-pdf">
              <button type="button" class="btn-ver" onclick="abrirVisor('${rutaLocal}', '${tituloSeguro}')">👁️ Ver</button>
              <a class="btn-descargar-mini" href="${rutaLocal}" download="${item.name}">⬇ Descargar</a>
            </div>
          </article>
        `;
      })
      .join("");

    if (totalPaginas > 1) {
      let botonesPag = "";
      for (let i = 1; i <= totalPaginas; i++) {
        const activo = i === paginaActual ? "activo" : "";
        botonesPag += `<button type="button" class="btn-filtro ${activo}" onclick="cambiarPaginaPdf(${i})">${i}</button>`;
      }
      paginacion.innerHTML = botonesPag;
    } else {
      paginacion.innerHTML = "";
    }
  }

  window.cambiarPaginaPdf = function (num) {
    paginaActual = num;
    renderizar();
    contenedor.scrollIntoView({ behavior: "smooth" });
  };

  const buscador = document.getElementById("buscador-pdfs");
  if (buscador) {
    buscador.addEventListener("input", function () {
      const q = this.value.toLowerCase().trim();
      filtrados = todosLosArchivos.filter((f) => f.titulo.toLowerCase().includes(q));
      paginaActual = 1;
      renderizar();
    });
  }

  async function cargarArchivos() {
    const estado = document.getElementById("estado-carga-pdfs");

    // 1. Catálogo local opcional (pdfs/catalogo.json)
    try {
      const respJson = await fetch(`../${CARPETA_PDFS}/catalogo.json`, { cache: "no-store" });
      if (respJson.ok) {
        const dataJson = await respJson.json();
        if (Array.isArray(dataJson) && dataJson.length > 0) {
          todosLosArchivos = dataJson
            .filter((item) => item && item.name && /\.pdf$/i.test(item.name))
            .filter((item) => coincidePrefijo(item.name))
            .map((item) => ({
              name: item.name,
              titulo: item.titulo || formatearTitulo(item.name),
            }));
          filtrados = [...todosLosArchivos];
          renderizar();
          return;
        }
      }
    } catch (_) {}

    // 2. Consulta automática a la carpeta pdfs/ del repositorio
    try {
      const urlApi = `https://api.github.com/repos/${USUARIO_GH}/${REPO_GH}/contents/${CARPETA_PDFS}`;
      const resp = await fetch(urlApi, { cache: "no-store" });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const lista = await resp.json();

      todosLosArchivos = (Array.isArray(lista) ? lista : [])
        .filter((f) => f.type === "file" && /\.pdf$/i.test(f.name))
        .filter((f) => coincidePrefijo(f.name))
        .map((f) => ({
          name: f.name,
          titulo: formatearTitulo(f.name),
        }))
        .sort((a, b) => a.name.localeCompare(b.name, "es", { numeric: true }));

      filtrados = [...todosLosArchivos];
      renderizar();
    } catch (err) {
      estado.style.display = "block";
      estado.innerHTML = `
        No se pudo cargar la carpeta <strong>pdfs/</strong> automáticamente (${err.message}).<br />
        Verifica que exista <strong>pdfs/</strong> en el repositorio y tenga archivos <strong>.pdf</strong>.
      `;
    }
  }

  cargarArchivos();
})();

function abrirVisor(rutaPdf, titulo) {
  document.getElementById("modalTitulo").textContent = titulo;
  document.getElementById("modalFrame").src = rutaPdf;
  document.getElementById("modalDescarga").href = rutaPdf;
  const enlacePestana = document.getElementById("modalNuevaPestana");
  if (enlacePestana) enlacePestana.href = rutaPdf;
  document.getElementById("modalPdf").classList.add("abierto");
}

function cerrarVisor() {
  document.getElementById("modalPdf").classList.remove("abierto");
  document.getElementById("modalFrame").src = "";
}

function cerrarSiFondo(e) {
  if (e.target.id === "modalPdf") {
    cerrarVisor();
  }
}
