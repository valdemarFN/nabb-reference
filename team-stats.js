const TEAM_ARCHIVES_URL = "data/team-archives.json";

const SEASON_JSON_URLS = {
  14: "data/seasons/s14.json",
  13: "data/seasons/s13.json",
  12: "data/seasons/s12.json",
  11: "data/seasons/s11.json",
  10: "data/seasons/s10.json",
  9: "data/seasons/s9.json",
  8: "data/seasons/s8.json",
  7: "data/seasons/s7.json",
  6: "data/seasons/s6.json",
  5: "data/seasons/s5.json",
  4: "data/seasons/s4.json",
  3: "data/seasons/s3.json",
  2: "data/seasons/s2.json",
  1: "data/seasons/s1.json"
};

const TEAM_LOGOS = {
  ARI: "https://a.espncdn.com/i/teamlogos/mlb/500/ari.png",
  ATL: "https://a.espncdn.com/i/teamlogos/mlb/500/atl.png",
  BAL: "https://a.espncdn.com/i/teamlogos/mlb/500/bal.png",
  BOS: "https://a.espncdn.com/i/teamlogos/mlb/500/bos.png",
  CHC: "https://a.espncdn.com/i/teamlogos/mlb/500/chc.png",
  CHW: "https://a.espncdn.com/i/teamlogos/mlb/500/chw.png",
  CIN: "https://a.espncdn.com/i/teamlogos/mlb/500/cin.png",
  CLE: "https://a.espncdn.com/i/teamlogos/mlb/500/cle.png",
  COL: "https://a.espncdn.com/i/teamlogos/mlb/500/col.png",
  DET: "https://a.espncdn.com/i/teamlogos/mlb/500/det.png",
  HOU: "https://a.espncdn.com/i/teamlogos/mlb/500/hou.png",
  KCR: "https://a.espncdn.com/i/teamlogos/mlb/500/kc.png",
  LAA: "https://a.espncdn.com/i/teamlogos/mlb/500/laa.png",
  LAD: "https://a.espncdn.com/i/teamlogos/mlb/500/lad.png",
  MIA: "https://a.espncdn.com/i/teamlogos/mlb/500/mia.png",
  MIL: "https://a.espncdn.com/i/teamlogos/mlb/500/mil.png",
  MIN: "https://a.espncdn.com/i/teamlogos/mlb/500/min.png",
  MON: "https://a.espncdn.com/i/teamlogos/mlb/500/was.png",
  NYM: "https://a.espncdn.com/i/teamlogos/mlb/500/nym.png",
  NYY: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/New_York_Yankees_Primary_Logo.svg/250px-New_York_Yankees_Primary_Logo.svg.png",
  OAK: "https://a.espncdn.com/i/teamlogos/mlb/500/oak.png",
  PHI: "https://a.espncdn.com/i/teamlogos/mlb/500/phi.png",
  PIT: "https://a.espncdn.com/i/teamlogos/mlb/500/pit.png",
  SDP: "https://a.espncdn.com/i/teamlogos/mlb/500/sd.png",
  SFG: "https://a.espncdn.com/i/teamlogos/mlb/500/sf.png",
  SEA: "https://a.espncdn.com/i/teamlogos/mlb/500/sea.png",
  STL: "https://a.espncdn.com/i/teamlogos/mlb/500/stl.png",
  TBR: "https://a.espncdn.com/i/teamlogos/mlb/500/tb.png",
  TEX: "https://a.espncdn.com/i/teamlogos/mlb/500/tex.png",
  TOR: "https://a.espncdn.com/i/teamlogos/mlb/500/tor.png",
  WSN: "https://a.espncdn.com/i/teamlogos/mlb/500/was.png"
};

const BATTING_COLUMNS = [
  "Name","WAR","G","PA","AB","R","H","1B","2B","3B","HR","RBI","BB","SO","E","E/G",
  "BA","OBP","SLG","OPS","OPS+","TB","xBH","xBH%","BAbip","ISO","HR%","SO%","BB%",
  "AB/K","wOBA","wRC","wRC+","wRAA","Rbat","Rrep","Rfield","RAA","WAA","RAR","tWAA","tWAR",
  "lgAdj","R/PA","RPW","xBA","xOBP","xSLG","xOPS","xOPS+","xwOBA","Awards"
];

const PITCHING_COLUMNS = [
  "Name","WAR","W","L","W-L%","ERA","G","GS","CG","SHO","SV","BS","IP","H","1B","2B","3B",
  "HR","R","ER","BB","SO","BF","ERA-","FIP","WHIP","H9","HR9","BB9","SO9","BA","OBP","SLG",
  "OPS","wOBA","BAbip","HR%","SO%","BB%","RA9","dRPW","RPO R","RAA","WAA","RAR","xERA",
  "xBA","xOBP","xSLG","xOPS","xwOBA"
];

const params = new URLSearchParams(window.location.search);
const currentSeason = Number(params.get("season")) || 14;
const currentTeamQuery = params.get("team") || params.get("abbr") || "";

let teamArchives = [];
let currentTeam = null;
let battingRows = [];
let pitchingRows = [];

const selectedRows = {
  batting: new Set(),
  pitching: new Set()
};

const filterHighlightedOnly = {
  batting: false,
  pitching: false
};

const sortState = {
  batting: { column: "PA", direction: "desc" },
  pitching: { column: "IP", direction: "desc" }
};

loadTeamPage();

async function loadTeamPage() {
  try {
    teamArchives = await fetchJson(TEAM_ARCHIVES_URL);

    currentTeam = findCurrentTeam(teamArchives);

    if (!currentTeam) {
      document.getElementById("team-title").textContent = "Team Not Found";
      return;
    }

    document.title = `${currentTeam.seasonLabel} ${currentTeam.team} Statistics | NABB Reference`;

    renderHeader();

    const seasonData = await fetchJson(SEASON_JSON_URLS[currentTeam.season]);

    battingRows = (seasonData.batting || [])
      .filter(row => row.Tm === currentTeam.abbr)
      .sort((a, b) => toNumber(b.PA) - toNumber(a.PA));

    pitchingRows = (seasonData.pitching || [])
      .filter(row => row.Tm === currentTeam.abbr)
      .sort((a, b) => toNumber(b.IP) - toNumber(a.IP));

    renderTopPlayers();
    renderStatTable("batting");
    renderStatTable("pitching");
  } catch (error) {
    console.error("TEAM PAGE ERROR:", error);
    document.getElementById("team-title").textContent = "Could not load team page.";
  }
}

function findCurrentTeam(archives) {
  if (currentTeamQuery) {
    const normalizedQuery = normalizeLookup(currentTeamQuery);

    return archives.find(item => {
      return Number(item.season) === currentSeason &&
        (
          normalizeLookup(item.abbr) === normalizedQuery ||
          normalizeLookup(item.team) === normalizedQuery ||
          normalizeLookup(item.slug) === normalizedQuery
        );
    });
  }

  return archives.find(item => Number(item.season) === currentSeason);
}

function renderHeader() {
  document.getElementById("team-title").textContent =
    `${currentTeam.seasonLabel} ${currentTeam.team} Statistics`;

  const logo = document.getElementById("team-logo");
  logo.src = TEAM_LOGOS[currentTeam.abbr] || "";
  logo.alt = currentTeam.team;

  const awards = [currentTeam.title1, currentTeam.title2].filter(Boolean);

  document.getElementById("team-awards").innerHTML = awards.map(title => {
    return `<div class="team-title-badge">${escapeHtml(title)}</div>`;
  }).join("");

  const metaRows = [
    ["Record", currentTeam.record],
    ["Postseason", currentTeam.postseason],
    ["Manager", currentTeam.manager],
    ["Ballpark", currentTeam.ballpark],
    ["Pythag W-L", currentTeam.pythag]
  ].filter(row => row[1]);

  document.getElementById("team-meta").innerHTML = metaRows.map(([label, value]) => {
    return `<div><strong>${label}:</strong> ${escapeHtml(value)}</div>`;
  }).join("");

  setupPreviousNextButtons();
}

function setupPreviousNextButtons() {
  const prevButton = document.getElementById("previous-team-button");
  const nextButton = document.getElementById("next-team-button");

  const sameFranchise = teamArchives
    .filter(item => item.team === currentTeam.team)
    .sort((a, b) => Number(a.season) - Number(b.season));

  const currentIndex = sameFranchise.findIndex(item => {
    return Number(item.season) === Number(currentTeam.season);
  });

  const previous = sameFranchise[currentIndex - 1];
  const next = sameFranchise[currentIndex + 1];

  if (previous) {
    prevButton.textContent = `« ${previous.seasonLabel} Season`;
    prevButton.style.display = "inline-block";
    prevButton.onclick = () => {
      window.location.href = `team-stats.html?season=${previous.season}&team=${encodeURIComponent(previous.abbr)}`;
    };
  } else {
    prevButton.style.display = "none";
  }

  if (next) {
    nextButton.textContent = `${next.seasonLabel} Season »`;
    nextButton.style.display = "inline-block";
    nextButton.onclick = () => {
      window.location.href = `team-stats.html?season=${next.season}&team=${encodeURIComponent(next.abbr)}`;
    };
  } else {
    nextButton.style.display = "none";
  }
}

function renderTopPlayers() {
  const map = {};

  battingRows.forEach(row => {
    const slug = row.slug || slugify(row.Name);
    if (!map[slug]) map[slug] = { name: row.Name, slug, war: 0 };
    map[slug].war += row.tWAR !== undefined && row.tWAR !== "" ? toNumber(row.tWAR) : toNumber(row.WAR);
  });

  pitchingRows.forEach(row => {
    const slug = row.slug || slugify(row.Name);
    if (!map[slug]) map[slug] = { name: row.Name, slug, war: 0 };
    map[slug].war += toNumber(row.WAR);
  });

  const topPlayers = Object.values(map)
    .sort((a, b) => b.war - a.war)
    .slice(0, 9);

  document.getElementById("top-players-section").innerHTML = `
    <section class="top-team-players">
      <h1 class="bbref-title">Top 9 Players by tWAR</h1>

      <div class="top-player-grid">
        ${topPlayers.map((player, index) => `
          <a href="player.html?id=${encodeURIComponent(player.slug)}" class="top-player-card">
            <strong>${index + 1}. ${escapeHtml(player.name)}</strong>
            <span>${player.war.toFixed(1)} WAR</span>
          </a>
        `).join("")}
      </div>
    </section>
  `;
}

function renderStatTable(type) {
  const rows = type === "batting" ? battingRows : pitchingRows;
  const columns = type === "batting" ? BATTING_COLUMNS : PITCHING_COLUMNS;
  const container = document.getElementById(type === "batting" ? "team-batting-section" : "team-pitching-section");

  let visibleRows = [...rows];

  if (filterHighlightedOnly[type]) {
    visibleRows = visibleRows.filter(row => selectedRows[type].has(getRowId(row, type)));
  }

  visibleRows = applySort(visibleRows, type);

  const splitAfter = type === "batting" ? 9 : 3;
  const title = type === "batting" ? "Standard Batting" : "Standard Pitching";

  container.innerHTML = `
    <section class="team-stat-section">
      <div class="stat-table-header">
        <h1>${title}</h1>
      </div>

      <div class="highlight-toolbar ${selectedRows[type].size ? "show" : ""}">
        <strong>${selectedRows[type].size}</strong> highlighted row${selectedRows[type].size === 1 ? "" : "s"}
        <button class="highlight-filter-button" data-type="${type}">
          ${filterHighlightedOnly[type] ? "Show All Rows" : "Only Show Highlighted Rows"}
        </button>
      </div>

      <div class="table-wrapper">
        <table class="season-stats-table clickable-stats-table">
          ${buildTableHeader(columns, type)}
          <tbody>
            ${visibleRows.map((row, index) => {
              const repeatedHeader = index === splitAfter ? buildTableHeader(columns, type) : "";

              return `
                ${repeatedHeader}
                ${buildDataRow(row, columns, type)}
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;

  attachTableEvents(type);
}

function buildTableHeader(columns, type) {
  return `
    <thead>
      <tr>
        <th>Rk</th>
        ${columns.map(col => `
          <th class="sortable-header ${sortState[type].column === col ? "sorted-column" : ""}" data-type="${type}" data-column="${col}">
            <div>${col}</div>
            <div class="sort-arrow">${getSortArrow(type, col)}</div>
          </th>
        `).join("")}
      </tr>
    </thead>
  `;
}

function buildDataRow(row, columns, type) {
  const rowId = getRowId(row, type);
  const selected = selectedRows[type].has(rowId);
  const rank = getVisibleRank(row, type);

  return `
    <tr class="data-row ${selected ? "selected-row" : ""}" data-type="${type}" data-row-id="${rowId}">
      <td>${rank}</td>
      ${columns.map(col => {
        if (col === "Name") {
          return `<td><a href="player.html?id=${encodeURIComponent(row.slug || slugify(row.Name))}">${escapeHtml(row.Name)}</a></td>`;
        }

        return `<td class="${sortState[type].column === col ? "sorted-cell" : ""}">${row[col] ?? ""}</td>`;
      }).join("")}
    </tr>
  `;
}

function getVisibleRank(row, type) {
  const rows = type === "batting" ? battingRows : pitchingRows;
  const sorted = applySort([...rows], type);
  const id = getRowId(row, type);

  return sorted.findIndex(item => getRowId(item, type) === id) + 1;
}

function attachTableEvents(type) {
  document.querySelectorAll(`.data-row[data-type="${type}"]`).forEach(row => {
    row.addEventListener("click", e => {
      if (e.target.tagName.toLowerCase() === "a") return;

      const id = row.dataset.rowId;

      if (selectedRows[type].has(id)) {
        selectedRows[type].delete(id);
      } else {
        selectedRows[type].add(id);
      }

      if (!selectedRows[type].size) filterHighlightedOnly[type] = false;

      renderStatTable(type);
    });
  });

  document.querySelectorAll(`.sortable-header[data-type="${type}"]`).forEach(th => {
    th.addEventListener("click", () => {
      const col = th.dataset.column;

      if (sortState[type].column !== col) {
        sortState[type].column = col;
        sortState[type].direction = "desc";
      } else if (sortState[type].direction === "desc") {
        sortState[type].direction = "asc";
      } else {
        sortState[type].column = type === "batting" ? "PA" : "IP";
        sortState[type].direction = "desc";
      }

      renderStatTable(type);
    });
  });

  document.querySelector(`.highlight-filter-button[data-type="${type}"]`)?.addEventListener("click", () => {
    filterHighlightedOnly[type] = !filterHighlightedOnly[type];
    renderStatTable(type);
  });
}

function applySort(rows, type) {
  const col = sortState[type].column;
  const dir = sortState[type].direction;

  return [...rows].sort((a, b) => {
    const av = getSortableValue(a[col]);
    const bv = getSortableValue(b[col]);

    if (av < bv) return dir === "asc" ? -1 : 1;
    if (av > bv) return dir === "asc" ? 1 : -1;
    return 0;
  });
}

async function fetchJson(url) {
  const response = await fetch(`${url}?v=${Date.now()}`);

  if (!response.ok) {
    throw new Error(`Failed to load ${url}`);
  }

  return await response.json();
}

function getRowId(row, type) {
  return `${type}-${row.slug || slugify(row.Name)}-${row.Tm}`;
}

function toNumber(value) {
  const number = Number(String(value || "").replace("%", "").replace("+", "").trim());
  return Number.isNaN(number) ? 0 : number;
}

function getSortableValue(value) {
  const cleaned = String(value || "").replace("%", "").replace("+", "").trim();
  if (!cleaned) return -999999;

  const number = Number(cleaned);
  return Number.isNaN(number) ? cleaned.toLowerCase() : number;
}

function getSortArrow(type, col) {
  if (sortState[type].column !== col) return "";
  return sortState[type].direction === "desc" ? "▼" : "▲";
}

function normalizeLookup(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function slugify(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}