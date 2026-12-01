function getRadioGroup(radioButtonElement) {
  return document.forms[0].elements.namedItem(radioButtonElement.name);
}

function scrollToFirstEmptyResponse() {
  Array.from(document.forms[0].elements)
    .filter((e) => e.name.startsWith("response"))
    .map((e) => getRadioGroup(e))
    .find((rnl) => !rnl.value)?.[0]
    .scrollIntoView({ behaviour: "smooth", block: "center" });
}

function toggleComment(element) {
  const commentDiv = element.parentElement.parentElement;
  const parentDiv = commentDiv.querySelector("div:has(textarea)");
  const textArea = commentDiv.querySelector("textarea");

  if (getRadioGroup(element).value === "wrong") {
    parentDiv.removeAttribute("hidden");
    textArea.setAttribute("required", "");
    textArea.setAttribute("minlength", "1");
  } else {
    parentDiv.setAttribute("hidden", "");
    textArea.removeAttribute("required");
    textArea.removeAttribute("minlength");
    textArea.value = "";
  }
}

function showCommentIfWrongIsSelected() {
  document
    .querySelectorAll("input[name*=response_]")
    .forEach(function (element) {
      toggleComment(element);
      element.addEventListener("change", function () {
        toggleComment(element);
      });
    });
}

document.addEventListener("readystatechange", function () {
  if (document.readyState === "interactive") {
    scrollToFirstEmptyResponse();
    showCommentIfWrongIsSelected();
  }
});
