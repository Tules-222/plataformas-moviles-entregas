const API_URL = "https://pokeapi.co/api/v2/pokemon?limit=151";
const grid = document.getElementById("pokemon-grid");
const status = document.getElementById("status");
const emptyState = document.getElementById("empty-state");
const searchInput = document.getElementById("search-input");
const typeFilter = document.getElementById("type-filter");
const resultCount = document.getElementById("result-count");
const detailsModalElement = document.getElementById("pokemon-details-modal");
const detailsModal = bootstrap.Modal.getOrCreateInstance(detailsModalElement);
let pokemonList = [];

const artworkFor = (pokemon) =>
  pokemon.sprites.other["official-artwork"].front_default ||
  pokemon.sprites.front_default ||
  "";

function renderPokemon(pokemon) {
  const types = pokemon.types.map(({ type }) => type.name);
  const image = artworkFor(pokemon);
  const card = document.createElement("article");
  card.className = "col";
  const wrapper = document.createElement("div");
  wrapper.className = "pokemon-card";
  const art = document.createElement("div");
  art.className = "pokemon-art";
  const number = document.createElement("span");
  number.className = "pokemon-number";
  number.textContent = `#${String(pokemon.id).padStart(3, "0")}`;
  art.append(number);
  if (image) {
    const pokemonImage = document.createElement("img");
    pokemonImage.src = image;
    pokemonImage.alt = pokemon.name;
    pokemonImage.loading = "lazy";
    art.append(pokemonImage);
  } else {
    const missingImage = document.createElement("span");
    missingImage.className = "text-secondary small";
    missingImage.textContent = "Sin imagen";
    art.append(missingImage);
  }

  const info = document.createElement("div");
  info.className = "pokemon-info";
  const name = document.createElement("h3");
  name.className = "pokemon-name mb-2";
  name.textContent = pokemon.name;
  const typeList = document.createElement("div");
  typeList.className = "d-flex gap-1 flex-wrap mb-3";
  types.forEach((type) => {
    const badge = document.createElement("span");
    badge.className = `type-badge type-${type}`;
    badge.textContent = type;
    typeList.append(badge);
  });

  const metadata = document.createElement("div");
  metadata.className = "d-flex justify-content-between pokemon-meta mb-3";
  [["Altura", `${(pokemon.height / 10).toFixed(1)} m`], ["Peso", `${(pokemon.weight / 10).toFixed(1)} kg`]].forEach(([label, value]) => {
    const item = document.createElement("span");
    item.append(`${label} `);
    const strong = document.createElement("strong");
    strong.textContent = value;
    item.append(strong);
    metadata.append(item);
  });
  const detailsButton = document.createElement("button");
  detailsButton.className = "btn btn-outline-danger btn-sm w-100";
  detailsButton.type = "button";
  detailsButton.dataset.pokemonId = pokemon.id;
  detailsButton.textContent = "Ver más información";
  info.append(name, typeList, metadata, detailsButton);
  wrapper.append(art, info);
  card.append(wrapper);
  return card;
}

function addDetailRow(container, label, value) {
  const row = document.createElement("p");
  row.className = "mb-2";
  const strong = document.createElement("strong");
  strong.textContent = `${label}: `;
  row.append(strong, value);
  container.append(row);
}

async function showPokemonDetails(pokemon) {
  const modalTitle = document.getElementById("pokemon-details-title");
  const modalImage = document.getElementById("pokemon-details-image");
  const description = document.getElementById("pokemon-details-description");
  const metadata = document.getElementById("pokemon-details-meta");
  const abilities = document.getElementById("pokemon-details-abilities");
  const stats = document.getElementById("pokemon-details-stats");

  modalTitle.textContent = `#${String(pokemon.id).padStart(3, "0")} ${pokemon.name}`;
  modalImage.src = artworkFor(pokemon) || pokemon.sprites.front_default || "";
  modalImage.alt = pokemon.name;
  description.textContent = "Cargando descripción...";
  metadata.replaceChildren();
  abilities.replaceChildren();
  stats.replaceChildren();

  addDetailRow(metadata, "Altura", `${(pokemon.height / 10).toFixed(1)} m`);
  addDetailRow(metadata, "Peso", `${(pokemon.weight / 10).toFixed(1)} kg`);
  addDetailRow(metadata, "Experiencia base", String(pokemon.base_experience));
  pokemon.abilities.forEach(({ ability, is_hidden }) => {
    const item = document.createElement("li");
    item.textContent = `${ability.name}${is_hidden ? " (oculta)" : ""}`;
    abilities.append(item);
  });

  const statNames = {
    hp: "PS",
    attack: "Ataque",
    defense: "Defensa",
    "special-attack": "Ataque especial",
    "special-defense": "Defensa especial",
    speed: "Velocidad"
  };
  pokemon.stats.forEach(({ base_stat, stat }) => {
    const row = document.createElement("div");
    row.className = "detail-stat mb-2";
    const label = document.createElement("div");
    label.className = "d-flex justify-content-between small mb-1";
    const statName = document.createElement("span");
    statName.textContent = statNames[stat.name] || stat.name;
    const value = document.createElement("strong");
    value.textContent = base_stat;
    label.append(statName, value);
    const progress = document.createElement("div");
    progress.className = "progress";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", statName.textContent);
    progress.setAttribute("aria-valuenow", base_stat);
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", "255");
    const bar = document.createElement("div");
    bar.className = "progress-bar bg-danger";
    bar.style.width = `${Math.min(base_stat / 255 * 100, 100)}%`;
    progress.append(bar);
    row.append(label, progress);
    stats.append(row);
  });

  detailsModal.show();
  try {
    const response = await fetch(pokemon.species.url);
    if (!response.ok) throw new Error(`PokéAPI respondió con ${response.status}`);
    const species = await response.json();
    const spanishEntry = species.flavor_text_entries.find(({ language }) => language.name === "es");
    const englishEntry = species.flavor_text_entries.find(({ language }) => language.name === "en");
    const entry = spanishEntry || englishEntry;
    description.textContent = entry
      ? entry.flavor_text.replace(/[\n\f]/g, " ")
      : "No hay una descripción disponible para este Pokémon.";
  } catch (error) {
    console.error(`Error al obtener la descripción de ${pokemon.name}:`, error);
    description.textContent = "No se pudo cargar la descripción. El resto de la información está disponible.";
  }
}

function updateResults() {
  const query = searchInput.value.trim().toLocaleLowerCase("es");
  const selectedType = typeFilter.value;
  const filtered = pokemonList.filter((pokemon) => {
    const matchesQuery =
      pokemon.name.toLocaleLowerCase("es").includes(query) ||
      String(pokemon.id).includes(query) ||
      String(pokemon.id).padStart(3, "0").includes(query);
    const matchesType = !selectedType || pokemon.types.some(({ type }) => type.name === selectedType);
    return matchesQuery && matchesType;
  });

  grid.replaceChildren(...filtered.map(renderPokemon));
  resultCount.textContent = `(${filtered.length})`;
  emptyState.classList.toggle("d-none", filtered.length !== 0);
}

function showError() {
  status.innerHTML = `
    <div class="alert alert-warning mx-auto" style="max-width: 520px" role="alert">
      <strong>No pudimos cargar los Pokémon.</strong>
      <div class="small mt-1">Revisa tu conexión e inténtalo de nuevo.</div>
      <button class="btn btn-sm btn-outline-dark mt-3" id="retry-button" type="button">Reintentar</button>
    </div>`;
  document.getElementById("retry-button").addEventListener("click", loadPokemon);
}

async function loadPokemon() {
  status.classList.remove("d-none");
  status.innerHTML = '<div class="loading-ball mx-auto mb-3" aria-hidden="true"></div><p class="text-secondary mb-0">Cargando Pokémon desde PokéAPI...</p>';
  grid.replaceChildren();
  emptyState.classList.add("d-none");
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error(`PokéAPI respondió con ${response.status}`);
    const data = await response.json();
    const details = await Promise.all(data.results.map(async (pokemon) => {
      const detailResponse = await fetch(pokemon.url);
      if (!detailResponse.ok) throw new Error(`No se pudo cargar ${pokemon.name}`);
      return detailResponse.json();
    }));

    pokemonList = details.sort((a, b) => a.id - b.id);
    const types = [...new Set(pokemonList.flatMap((pokemon) => pokemon.types.map(({ type }) => type.name)))].sort();
    types.forEach((type) => {
      const option = document.createElement("option");
      option.value = type;
      option.textContent = type.charAt(0).toUpperCase() + type.slice(1);
      typeFilter.append(option);
    });
    document.getElementById("total-count").textContent = pokemonList.length;
    status.classList.add("d-none");
    updateResults();
  } catch (error) {
    console.error("Error al obtener datos de PokéAPI:", error);
    showError();
  }
}

searchInput.addEventListener("input", updateResults);
typeFilter.addEventListener("change", updateResults);
grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-pokemon-id]");
  if (!button) return;
  const pokemon = pokemonList.find(({ id }) => id === Number(button.dataset.pokemonId));
  if (pokemon) showPokemonDetails(pokemon);
});
loadPokemon();