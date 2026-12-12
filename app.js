const regionButtonsEl = document.getElementById("regionButtons");
const cardGridEl = document.getElementById("cardGrid");
const resultTitleEl = document.getElementById("resultTitle");
const emptyMessageEl = document.getElementById("emptyMessage");

let data = { regions: [], places: [] };
let selectedRegion = null;

async function loadData() {
  const res = await fetch("data/places.json");
  data = await res.json();
  renderRegionButtons();
}

function renderRegionButtons() {
  regionButtonsEl.innerHTML = "";
  data.regions.forEach((region) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "region-btn";
    btn.textContent = region;
    btn.addEventListener("click", () => selectRegion(region));
    regionButtonsEl.appendChild(btn);
  });
}

function selectRegion(region) {
  selectedRegion = region;

  [...regionButtonsEl.children].forEach((btn) => {
    btn.classList.toggle("active", btn.textContent === region);
  });

  const places = data.places.filter((p) => p.region === region);
  resultTitleEl.textContent = `${region}에서 가 볼 만한 곳`;
  renderCards(places);
}

function renderCards(places) {
  cardGridEl.innerHTML = "";

  if (places.length === 0) {
    emptyMessageEl.hidden = false;
    emptyMessageEl.textContent = "아직 준비 중인 지역이에요. 곧 채워질 예정입니다.";
    return;
  }

  emptyMessageEl.hidden = true;

  places.forEach((place) => {
    const card = document.createElement("article");
    card.className = "card";

    if (place.image) {
      const img = document.createElement("img");
      img.className = "card-image";
      img.src = place.image;
      img.alt = place.name;
      img.loading = "lazy";
      card.appendChild(img);
    }

    const body = document.createElement("div");
    body.className = "card-body";

    const kind = document.createElement("span");
    kind.className = "card-kind";
    kind.textContent = place.kind;

    const title = document.createElement("h3");
    title.textContent = place.name;

    const desc = document.createElement("p");
    desc.className = "desc";
    desc.textContent = place.desc;

    const source = document.createElement("a");
    source.className = "source";
    source.href = place.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = "출처 보기";

    body.append(kind, title, desc, source);
    card.appendChild(body);
    cardGridEl.appendChild(card);
  });
}

loadData();
