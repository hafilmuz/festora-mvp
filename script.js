document.addEventListener("DOMContentLoaded", () => {
  // Set dynamic copyright year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Ensure clean folder navigation across local servers & static hosting
  const moduleCards = document.querySelectorAll(".module-card");

  moduleCards.forEach((card) => {
    card.addEventListener("click", (e) => {
      const folder = card.getAttribute("data-folder");
      if (!folder) return;

      // If opened directly via file:// protocol without a local server,
      // explicitly route to index.html inside the target folder
      if (window.location.protocol === "file:") {
        e.preventDefault();
        window.location.href = `${folder}/index.html`;
      }
    });
  });
});