const GLOBAL_PLAYERS_JSON_URL = "data/players.json";
const GLOBAL_TEAMS_JSON_URL = "data/team-archives.json";

let globalPlayers = [];
let globalTeams = [];

document.addEventListener("DOMContentLoaded", () => {
  setupGlobalSearch();
  loadGlobalSearchData();
});

async function loadGlobalSearchData() {
  try {
    const [players, teams] = await Promise.all([
      fetchJson(GLOBAL_PLAYERS_JSON_URL),
      fetchJson(GLOBAL_TEAMS_JSON_URL)
    ]);

    globalPlayers = players || [];
    globalTeams = teams || [];
  } catch (error) {
    console.error("GLOBAL SEARCH ERROR:", error);
  }
}

function setupGlobalSearch() {
  const searchBox = document.querySelector(".global-search");
  const input = document.querySelector(".global-search input");
  const button = document.querySelector(".global-search button");

  if (!searchBox || !input || !button) return;

  let preview = document.getElementById("global-search-preview");

  if (!preview) {
    preview = document.createElement("div");
    preview.id = "global-search-preview";
    preview.className = "global-search-results";
    searchBox.appendChild(preview);
  }

  input.addEventListener("input", () => renderSearchPreview(input.value, preview));

  input.addEventListener("keydown", e => {
    if (e.key === "Enter") runGlobalSearch(input.value);
    if (e.key === "Escape") preview.style.display = "none";
  });

  button.addEventListener("click", () => runGlobalSearch(input.value));

  document.addEventListener("click", e => {
    if (!searchBox.contains(e.target)) preview.style.display = "none";
  });
}

function renderSearchPreview(query, preview) {
  const cleaned = normalizeLookup(query);

  if (!cleaned) {
    preview.style.display = "none";
    preview.innerHTML = "";
    return;
  }

  const playerMatches = globalPlayers
    .filter(player => normalizeLookup(player.name).includes(cleaned))
    .slice(0, 8);

  const teamMatches = globalTeams
    .filter(team => {
      const full = `${team.seasonLabel} ${team.team}`;
      return (
        normalizeLookup(full).includes(cleaned) ||
        normalizeLookup(team.team).includes(cleaned) ||
        normalizeLookup(team.abbr).includes(cleaned)
      );
    })
    .sort((a, b) => Number(b.season) - Number(a.season))
    .slice(0, 12);

  if (!playerMatches.length && !teamMatches.length) {
    preview.style.display = "none";
    preview.innerHTML = "";
    return;
  }

  preview.innerHTML = `
    <span class="search-close" id="global-search-close">×</span>

    ${teamMatches.length ? `
      <div class="search-section-title">NABB Teams</div>
      ${teamMatches.map(team => `
        <a class="search-result-row" href="team-stats.html?season=${team.season}&team=${encodeURIComponent(team.abbr)}">
          <span class="search-result-main">
            <span class="search-result-name">${escapeHtml(team.seasonLabel)} ${escapeHtml(team.team)}</span>
            <span class="search-result-extra">
              ${team.record ? escapeHtml(team.record) : ""}
              ${team.manager ? " • Manager: " + escapeHtml(team.manager) : ""}
            </span>
          </span>
          <span class="search-result-years">${escapeHtml(team.abbr || "")}</span>
        </a>
      `).join("")}
    ` : ""}

    ${playerMatches.length ? `
      <div class="search-section-title">NABB Players</div>
      ${playerMatches.map(player => `
        <a class="search-result-row" href="player.html?id=${encodeURIComponent(player.slug)}">
          <span class="search-result-main">
            <span class="search-result-name">${escapeHtml(player.name)}</span>
            <span class="search-result-extra">
              ${escapeHtml(player.position || "Unknown")}
              ${player.rookieStatus ? " • " + escapeHtml(player.rookieStatus) : ""}
            </span>
          </span>
          <span class="search-result-years">${getPlayerYearsText(player)}</span>
        </a>
      `).join("")}
    ` : ""}
  `;

  preview.style.display = "block";

  document.getElementById("global-search-close")?.addEventListener("click", () => {
    preview.style.display = "none";
  });
}

function runGlobalSearch(query) {
  const cleaned = normalizeLookup(query);
  if (!cleaned) return;

  const exactTeam = globalTeams.find(team => {
    const full = `${team.seasonLabel} ${team.team}`;
    return (
      normalizeLookup(full) === cleaned ||
      normalizeLookup(team.slug) === cleaned
    );
  });

  if (exactTeam) {
    window.location.href = `team-stats.html?season=${exactTeam.season}&team=${encodeURIComponent(exactTeam.abbr)}`;
    return;
  }

  const partialTeam = globalTeams
    .filter(team =>
      normalizeLookup(`${team.seasonLabel} ${team.team}`).includes(cleaned) ||
      normalizeLookup(team.team).includes(cleaned) ||
      normalizeLookup(team.abbr).includes(cleaned)
    )
    .sort((a, b) => Number(b.season) - Number(a.season))[0];

  if (partialTeam) {
    window.location.href = `team-stats.html?season=${partialTeam.season}&team=${encodeURIComponent(partialTeam.abbr)}`;
    return;
  }

  const exactPlayer = globalPlayers.find(player =>
    normalizeLookup(player.name) === cleaned ||
    normalizeLookup(player.slug) === cleaned
  );

  if (exactPlayer) {
    window.location.href = `player.html?id=${encodeURIComponent(exactPlayer.slug)}`;
    return;
  }

  const partialPlayer = globalPlayers.find(player =>
    normalizeLookup(player.name).includes(cleaned)
  );

  if (partialPlayer) {
    window.location.href = `player.html?id=${encodeURIComponent(partialPlayer.slug)}`;
    return;
  }

  alert("No result found.");
}

async function fetchJson(url) {
  const response = await fetch(`${url}?v=${Date.now()}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}`);
  }

  return await response.json();
}

function getPlayerYearsText(player) {
  const seasons = Number(player.seasons);
  if (!seasons || Number.isNaN(seasons)) return "";
  return `${seasons} season${seasons === 1 ? "" : "s"}`;
}

function normalizeLookup(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}