// Render kartu destinasi
const cards = document.getElementById("cards");
const dialog = document.getElementById("detail");

DESTINATIONS.forEach(destination => {
  const card = document.createElement("article");
  card.className = "card";
  card.dataset.id = destination.id;

  const image = document.createElement("div");
  image.className = "card-img";
  image.setAttribute("aria-hidden", "true");
  image.style.backgroundImage = `linear-gradient(0deg, rgba(41,73,54,.12), rgba(41,73,54,.02)), url("assets/img/${destination.id}.jpg")`;

  const body = document.createElement("div");
  body.className = "card-body";

  const badge = document.createElement("p");
  badge.className = "badge";
  badge.textContent = destination.type;

  const title = document.createElement("h3");
  title.textContent = destination.name;

  const short = document.createElement("p");
  short.textContent = destination.short;

  const dl = document.createElement("dl");
  const dt1 = document.createElement("dt");
  dt1.textContent = "Daya tarik";
  const dd1 = document.createElement("dd");
  dd1.textContent = destination.attraction;
  const dt2 = document.createElement("dt");
  dt2.textContent = "Tingkat tantangan";
  const dd2 = document.createElement("dd");
  dd2.textContent = destination.challenge;
  dl.append(dt1, dd1, dt2, dd2);

  const buttons = document.createElement("div");
  buttons.className = "btns";

  const detailButton = document.createElement("button");
  detailButton.className = "btn btn-small";
  detailButton.type = "button";
  detailButton.textContent = "Lihat Detail";
  detailButton.addEventListener("click", () => {
    document.getElementById("dTitle").textContent = destination.name;
    document.getElementById("dType").textContent = destination.type;
    document.getElementById("dText").textContent = destination.detail;
    const guideLink = document.getElementById("dGuide");
    guideLink.hidden = !destination.guideHref;
    if (destination.guideHref) {
      guideLink.href = destination.guideHref;
      guideLink.textContent = destination.guideLabel;
    } else {
      guideLink.removeAttribute("href");
      guideLink.textContent = "";
    }
    dialog.showModal();
    document.body.classList.add("modal-open");
  });

  const nextLink = document.createElement("a");
  nextLink.className = "btn btn-small";
  if (destination.coords && !destination.restricted) {
    nextLink.textContent = "Lihat di Peta";
    nextLink.href = "peta.html?destinasi=" + encodeURIComponent(destination.id);
  } else {
    nextLink.textContent = destination.guideLabel;
    nextLink.href = destination.guideHref;
  }

  buttons.append(detailButton, nextLink);
  body.append(badge, title, short, dl, buttons);
  card.append(image, body);
  cards.appendChild(card);
});

document.getElementById("dClose").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener("close", () => document.body.classList.remove("modal-open"));
