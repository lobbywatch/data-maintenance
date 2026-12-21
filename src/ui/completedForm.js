document.addEventListener("readystatechange", () => {
  if (document.readyState === "complete") {
    document.querySelector("#printPdf").addEventListener("click", () => window.print());
  }
});
