document.addEventListener("DOMContentLoaded", () => {
  const botones = document.querySelectorAll(".btn-filtro");
  const tarjetas = document.querySelectorAll(".card-tool");

  botones.forEach((btn) => {
    btn.addEventListener("click", () => {
      botones.forEach((b) => b.classList.remove("activo"));
      btn.classList.add("activo");

      const categoria = btn.dataset.cat;
      tarjetas.forEach((card) => {
        const catCard = card.dataset.cat || "todos";
        if (categoria === "todos" || catCard === categoria) {
          card.style.display = "flex";
        } else {
          card.style.display = "none";
        }
      });
    });
  });
});
