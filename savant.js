const PLAYERS_JSON_URL = "data/players.json";

const SEASONS = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const CACHE_VERSION = "savant-json-v1";

let playersInfo = [];
let seasonFiles = [];
let allPlayers = [];
let currentPlayer = null;
let currentSeason = null;

const searchInput = document.getElementById("savant-player-search");
const suggestionsBox = document.getElementById("savant-suggestions");
const summaryCard = document.getElementById("savant-summary-card");
const percentileCard = document.getElementById("savant-percentile-card");
const rankingsCard = document.getElementById("savant-rankings-card");

const battingPercentileStats = [
  { label: "xwOBA", valueKey: "xwOBA", pctKey: "pct_xwOBA" },
  { label: "xBA", valueKey: "xBA", pctKey: "pct_xBA" },
  { label: "xSLG", valueKey: "xSLG", pctKey: "pct_xSLG" },
  { label: "HR%", valueKey: "HR%", pctKey: "pct_HR%" },
  { label: "K%", valueKey: "SO%", pctKey: "pct_K%" },
  { label: "BB%", valueKey: "BB%", pctKey: "pct_BB%" }
];

const pitchingPercentileStats = [
  { label: "xERA", valueKey: "xERA", pctKey: "pct_xERA" },
  { label: "xBA", valueKey: "xBA", pctKey: "pct_xBA" },
  { label: "xSLG", valueKey: "xSLG", pctKey: "pct_xSLG" },
  { label: "HR%", valueKey: "HR%", pctKey: "pct_HR%" },
  { label: "K%", valueKey: "SO%", pctKey: "pct_K%" },
  { label: "BB%", valueKey: "BB%", pctKey: "pct_BB%" }
];

const battingRankGroups = [
  ["BA", "OBP", "SLG", "OPS", "wOBA"],
  ["PA", "H", "HR", "RBI", "R"],
  ["K", "BB", "2B", "3B", "bWAR"],
  ["Total WAR"]
];

const pitchingRankGroups = [
  ["pWAR", "ERA", "W", "L", "W-L%"],
  ["IP", "G", "K", "BB", "HR"],
  ["K/9", "BB/9", "HR/9", "AVG", "OPS"]
];

const battingRankMap = {
  BA: "rank_BA",
  OBP: "rank_OBP",
  SLG: "rank_SLG",
  OPS: "rank_OPS",
  wOBA: "rank_wOBA",
  PA: "rank_PA",
  H: "rank_H",
  HR: "rank_HR",
  RBI: "rank_RBI",
  R: "rank_R",
  K: "rank_SO",
  BB: "rank_BB",
  "2B": "rank_2B",
  "3B": "rank_3B",
  bWAR: "rank_bWAR",
  "Total WAR": "rank_WAR_ALL"
};

const pitchingRankMap = {
  pWAR: "rank_pWAR",
  ERA: "rank_ERA",
  W: "rank_W",
  L: "rank_L",
  "W-L%": "rank_W-L%",
  IP: "rank_IP",
  G: "rank_G",
  K: "rank_SO",
  BB: "rank_BB",
  HR: "rank_HR",
  "K/9": "rank_SO9",
  "BB/9": "rank_BB9",
  "HR/9": "rank_HR9",
  AVG: "rank_BA",
  OPS: "rank_OPS"
};

initSavant();

async function initSavant() {
  try {
    playersInfo = await fetchJsonCached(`${CACHE_VERSION}-players`, PLAYERS_JSON_URL, 240);
    seasonFiles = await loadAllSeasons();

    buildPlayerList();
    attachEvents();

    const params = new URLSearchParams(window.location.search);
    const playerQuery = params.get("player") || params.get("id") || "";

    if (playerQuery) {
      const found = findPlayer(playerQuery);
      if (found) loadPlayer(found);
    } else {
      renderEmptyState();
    }
  } catch (error) {
    console.error("SAVANT ERROR:", error);
    summaryCard.innerHTML = `<p>Could not load Savant data.</p>`;
  }
}

async function loadAllSeasons() {
  const results = [];

  for (const season of SEASONS) {
    try {
      const data = await fetchJsonCached(
        `${CACHE_VERSION}-season-${season}`,
        `data/seasons/s${season}.json`,
        240
      );
      results.push(data);
    } catch (error) {
      console.warn(`Skipped S${season}`, error);
    }
  }

  return results;
}

async function fetchJsonCached(key, url, maxAgeMinutes = 240) {
  const cached = localStorage.getItem(key);
  const cachedTime = Number(localStorage.getItem(`${key}-time`) || 0);
  const now = Date.now();

  if (cached && cachedTime && now - cachedTime < maxAgeMinutes * 60 * 1000) {
    return JSON.parse(cached);
  }

  const response = await fetch(`${url}?v=${now}`);

  if (!response.ok) {
    if (cached) return JSON.parse(cached);
    throw new Error(`Failed to fetch ${url}`);
  }

  const data = await response.json();

  localStorage.setItem(key, JSON.stringify(data));
  localStorage.setItem(`${key}-time`, String(now));

  return data;
}

function buildPlayerList() {
  const map = new Map();

  seasonFiles.forEach(seasonFile => {
    [...(seasonFile.batting || []), ...(seasonFile.pitching || [])].forEach(row => {
      if (!isValidPlayerRow(row)) return;
      const slug = row.slug || slugify(row.Name);
      if (!map.has(slug)) map.set(slug, { name: row.Name, slug });
    });
  });

  allPlayers = [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function attachEvents() {
  searchInput.addEventListener("input", () => showSuggestions(searchInput.value));
  searchInput.addEventListener("focus", () => showSuggestions(searchInput.value));
  searchInput.addEventListener("dblclick", () => showSuggestions(searchInput.value));

  document.addEventListener("click", e => {
    if (!e.target.closest(".savant-search-wrap")) {
      suggestionsBox.innerHTML = "";
    }
  });
}

function showSuggestions(query) {
  const cleaned = query.trim().toLowerCase();

  const matches = allPlayers
    .filter(player => !cleaned || player.name.toLowerCase().includes(cleaned))
    .slice(0, 12);

  suggestionsBox.innerHTML = matches.map(player => `
    <button class="savant-suggestion" data-slug="${player.slug}">
      ${escapeHtml(player.name)}
    </button>
  `).join("");

  suggestionsBox.querySelectorAll(".savant-suggestion").forEach(button => {
    button.addEventListener("click", () => {
      const player = allPlayers.find(item => item.slug === button.dataset.slug);
      if (player) loadPlayer(player);
    });
  });
}

function loadPlayer(player) {
  currentPlayer = player;

  const rows = getPlayerRows(player.slug);
  const availableSeasons = getPlayerAvailableSeasons(rows);

  currentSeason = availableSeasons[0] || null;

  searchInput.value = player.name;
  suggestionsBox.innerHTML = "";

  renderPlayer(rows);
}

function renderPlayer(rows) {
  if (!currentPlayer || !currentSeason) {
    renderEmptyState();
    return;
  }

  const battingRow = selectSeasonRow(rows.batting, currentSeason);
  const pitchingRow = selectSeasonRow(rows.pitching, currentSeason);

  const availableSeasons = getPlayerAvailableSeasons(rows);

  document.title = `${currentPlayer.name} Savant | NABB Reference`;
  history.replaceState(null, "", `savant.html?player=${encodeURIComponent(currentPlayer.slug)}&season=${currentSeason}`);

  summaryCard.innerHTML = buildSummaryCard(rows, availableSeasons);
  percentileCard.innerHTML = buildPercentileCard(battingRow, pitchingRow, availableSeasons);
  rankingsCard.innerHTML = buildRankingsCard(battingRow, pitchingRow);
}

function renderEmptyState() {
  summaryCard.innerHTML = `<p class="savant-empty">Search for a player to view Savant data.</p>`;
  percentileCard.innerHTML = "";
  rankingsCard.innerHTML = "";
}

function buildSummaryCard(rows, availableSeasons) {
  const playerInfo = getPlayerInfo(currentPlayer.slug);
  const headshot = playerInfo?.headshot || "";

  const recentBatting = getRecentRows(rows.batting, 3);
  const recentPitching = getRecentRows(rows.pitching, 3);

  return `
    <div class="savant-player-hero">
      <div class="savant-headshot-wrap">
        ${headshot ? `<img src="${headshot}" alt="${currentPlayer.name}">` : ""}
      </div>
      <h2>${escapeHtml(currentPlayer.name)}</h2>
    </div>

    ${buildRecentBattingTable(recentBatting)}

    ${recentPitching.length ? buildRecentPitchingTable(recentPitching) : ""}

    <div class="savant-glossary">
      <h3>Stat Glossary</h3>
      <p><strong>xwOBA/xERA</strong> - The most important expected stats here.</p>
      <p><strong>xBA</strong> - Expected batting average.</p>
      <p><strong>xSLG</strong> - Expected slugging percentage.</p>
      <p><strong>HR%</strong> - Home run percentage.</p>
      <p><strong>BB%</strong> - Walk percentage.</p>
      <p><strong>K%</strong> - Strikeout percentage.</p>
    </div>
  `;
}

function buildRecentBattingTable(rows) {
  const columns = ["PA", "R", "H", "HR", "BA", "OBP", "SLG", "OPS", "wRC+"];
  const total = buildBattingTotal(rows);

  return `
    <table class="savant-mini-table">
      <thead>
        <tr>
          <th></th>
          ${columns.map(col => `<th>${col}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${rows.map(row => `
          <tr>
            <td>${row.Year || `S${row.season}`}</td>
            ${columns.map(col => `<td>${row[col] ?? ""}</td>`).join("")}
          </tr>
        `).join("")}
        <tr class="savant-total-row">
          <td>Last ${rows.length} SZN</td>
          ${columns.map(col => `<td>${total[col] ?? ""}</td>`).join("")}
        </tr>
      </tbody>
    </table>
  `;
}

function buildRecentPitchingTable(rows) {
  const columns = ["W", "L", "ERA", "G", "SV", "IP", "SO", "WHIP", "FIP"];
  const total = buildPitchingTotal(rows);

  return `
    <table class="savant-mini-table">
      <thead>
        <tr>
          <th></th>
          ${columns.map(col => `<th>${col}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${rows.map(row => `
          <tr>
            <td>${row.Year || `S${row.season}`}</td>
            ${columns.map(col => `<td>${row[col] ?? ""}</td>`).join("")}
          </tr>
        `).join("")}
        <tr class="savant-total-row">
          <td>Last ${rows.length} SZN</td>
          ${columns.map(col => `<td>${total[col] ?? ""}</td>`).join("")}
        </tr>
      </tbody>
    </table>
  `;
}

function buildPercentileCard(battingRow, pitchingRow, availableSeasons) {
  return `
    <div class="savant-card-title">
      <span>
        <select id="savant-season-select">
          ${availableSeasons.map(season => `
            <option value="${season}" ${Number(season) === Number(currentSeason) ? "selected" : ""}>
              Season ${season}
            </option>
          `).join("")}
        </select>
        NABB Percentile Rankings
      </span>
    </div>

    <section class="savant-percentile-section">
      <h3>🏆 Value</h3>
      ${buildPercentileRow("Batting Run Value", battingRow?.pct_Batting_Runs, "")}
      ${pitchingRow ? buildPercentileRow("Pitching Run Value", pitchingRow?.pct_Pitching_Runs, "") : ""}
    </section>

    <section class="savant-percentile-section">
      <h3>⚾ Batting</h3>
      ${battingPercentileStats.map(stat => buildPercentileRow(
        stat.label,
        battingRow?.[stat.pctKey],
        battingRow?.[stat.valueKey]
      )).join("")}
    </section>

    ${pitchingRow ? `
      <section class="savant-percentile-section">
        <h3>🥎 Pitching</h3>
        ${pitchingPercentileStats.map(stat => buildPercentileRow(
          stat.label,
          pitchingRow?.[stat.pctKey],
          pitchingRow?.[stat.valueKey]
        )).join("")}
      </section>
    ` : ""}
  `;
}

function buildPercentileRow(label, pctRaw, statValue) {
  const pct = parsePercentile(pctRaw);

  if (pct === null) {
    return `
      <div class="savant-percentile-row">
        <div class="savant-stat-label">${label}</div>
        <div class="savant-bar-track"></div>
        <div class="savant-stat-value">${statValue || ""}</div>
      </div>
    `;
  }

  return `
    <div class="savant-percentile-row">
      <div class="savant-stat-label">${label}</div>

      <div class="savant-bar-track">
        <div class="savant-bar-fill" style="width:${pct}%; background:${getPercentileColor(pct)};"></div>
        <div class="savant-bubble" style="left:${pct}%;">${pct}</div>
      </div>

      <div class="savant-stat-value">${statValue || ""}</div>
    </div>
  `;
}

function buildRankingsCard(battingRow, pitchingRow) {
  return `
    <h2>Season ${currentSeason} Rankings</h2>

    ${battingRow ? buildRankGroupTable(battingRankGroups, battingRankMap, battingRow, "batting") : ""}

    ${pitchingRow ? buildRankGroupTable(pitchingRankGroups, pitchingRankMap, pitchingRow, "pitching") : ""}

    <p class="savant-rank-note">"-" indicates the player did not have enough plate appearances or innings pitched to qualify.</p>
  `;
}

function buildRankGroupTable(groups, rankMap, row, type) {
  return `
    <div class="savant-rank-groups">
      ${groups.map(group => `
        <table class="savant-rank-table">
          <thead>
            <tr>${group.map(stat => `<th>${stat}</th>`).join("")}</tr>
          </thead>
          <tbody>
            <tr>
              ${group.map(stat => {
                const rankKey = rankMap[stat];
                return `<td>${formatRank(row, rankKey, type)}</td>`;
              }).join("")}
            </tr>
          </tbody>
        </table>
      `).join("")}
    </div>
  `;
}

function formatRank(row, rankKey, type) {
  if (!rankKey) return "-";

  const rank = String(row?.[rankKey] ?? "").trim();
  if (!rank || rank === "-") return "-";

  const maxRank = getMaxRankForSeason(rankKey, type);

  return maxRank ? `${rank}/${maxRank}` : rank;
}

function getMaxRankForSeason(rankKey, type) {
  const seasonFile = seasonFiles.find(file => Number(file.season) === Number(currentSeason));
  if (!seasonFile) return "";

  const rows = type === "pitching" ? seasonFile.pitching || [] : seasonFile.batting || [];

  const ranks = rows
    .map(row => Number(String(row[rankKey] || "").trim()))
    .filter(value => Number.isFinite(value) && value > 0);

  if (!ranks.length) return "";

  return Math.max(...ranks);
}

function getPlayerRows(slug) {
  const batting = [];
  const pitching = [];

  seasonFiles.forEach(seasonFile => {
    const season = Number(seasonFile.season);

    const battingRow = selectPlayerSeasonRow(seasonFile.batting || [], slug);
    const pitchingRow = selectPlayerSeasonRow(seasonFile.pitching || [], slug);

    if (battingRow) batting.push({ ...battingRow, season, Year: battingRow.Year || `S${season}` });
    if (pitchingRow) pitching.push({ ...pitchingRow, season, Year: pitchingRow.Year || `S${season}` });
  });

  return {
    batting: batting.sort((a, b) => Number(b.season) - Number(a.season)),
    pitching: pitching.sort((a, b) => Number(b.season) - Number(a.season))
  };
}

function selectPlayerSeasonRow(rows, slug) {
  const matches = rows.filter(row =>
    isValidPlayerRow(row) &&
    (row.slug === slug || slugify(row.Name) === slug)
  );

  if (!matches.length) return null;

  const multiTeam = matches.find(row => isMultiTeamLabel(row.Tm));
  return multiTeam || matches[0];
}

function selectSeasonRow(rows, season) {
  return rows.find(row => Number(row.season) === Number(season)) || null;
}

function getPlayerAvailableSeasons(rows) {
  const set = new Set();

  [...rows.batting, ...rows.pitching].forEach(row => {
    if (row.season) set.add(Number(row.season));
  });

  return [...set].sort((a, b) => b - a);
}

function getRecentRows(rows, maxRows) {
  return rows
    .filter(row => !row.partial)
    .slice(0, maxRows)
    .sort((a, b) => Number(a.season) - Number(b.season));
}

function buildBattingTotal(rows) {
  const t = {};

  t.PA = sum(rows, "PA");
  t.AB = sum(rows, "AB");
  t.R = sum(rows, "R");
  t.H = sum(rows, "H");
  t.HR = sum(rows, "HR");
  t.RBI = sum(rows, "RBI");
  t.BB = sum(rows, "BB");
  t.SO = sum(rows, "SO");
  t.TB = sum(rows, "TB");

  t.BA = formatDecimal(t.H / t.AB);
  t.OBP = formatDecimal((t.H + t.BB) / t.PA);
  t.SLG = formatDecimal(t.TB / t.AB);
  t.OPS = formatDecimal(toNumber(t.OBP) + toNumber(t.SLG));
  t["wRC+"] = weightedAverage(rows, "wRC+", "PA", 0);

  return t;
}

function buildPitchingTotal(rows) {
  const t = {};

  t.W = sum(rows, "W");
  t.L = sum(rows, "L");
  t.G = sum(rows, "G");
  t.SV = sum(rows, "SV");
  t.IP = formatInnings(sum(rows, "IP"));
  t.H = sum(rows, "H");
  t.ER = sum(rows, "ER");
  t.BB = sum(rows, "BB");
  t.SO = sum(rows, "SO");
  t.FIP = weightedAverage(rows, "FIP", "IP", 2);

  const ip = sum(rows, "IP");

  t.ERA = formatTwo((t.ER * 9) / ip);
  t.WHIP = formatThree((t.BB + t.H) / ip);

  return t;
}

function getPlayerInfo(slug) {
  return playersInfo.find(player => player.slug === slug || slugify(player.name) === slug);
}

function findPlayer(query) {
  const slug = slugify(query);

  return allPlayers.find(player =>
    player.slug === slug || slugify(player.name) === slug
  );
}

function parsePercentile(value) {
  const cleaned = String(value ?? "").trim();

  if (!cleaned || cleaned === "-") return null;

  const number = Number(cleaned);

  if (!Number.isFinite(number)) return null;

  return Math.max(0, Math.min(100, Math.round(number)));
}

function getPercentileColor(pct) {
  if (pct <= 5) return "#3f65a5";
  if (pct <= 10) return "#4c71aa";
  if (pct <= 15) return "#597daf";
  if (pct <= 20) return "#6687b4";
  if (pct <= 25) return "#7294b9";
  if (pct <= 30) return "#80a0bd";
  if (pct <= 35) return "#8dabc2";
  if (pct <= 40) return "#9ab7c7";
  if (pct <= 45) return "#a7c3cc";
  if (pct <= 50) return "#b4cfd1";
  if (pct <= 55) return "#b7bec1";
  if (pct <= 60) return "#bbadb0";
  if (pct <= 65) return "#be9b9f";
  if (pct <= 70) return "#c28a8e";
  if (pct <= 75) return "#c6787d";
  if (pct <= 80) return "#c9676d";
  if (pct <= 85) return "#cd565c";
  if (pct <= 90) return "#d0444b";
  if (pct <= 95) return "#d5333a";
  return "#d72129";
}

function isValidPlayerRow(row) {
  if (!row || !row.Name) return false;

  const name = String(row.Name).trim().toLowerCase();

  if (!name || name === "name" || name === "team totals" || name === "league average") {
    return false;
  }

  return true;
}

function isMultiTeamLabel(team) {
  return /^[2-9]TM$/.test(String(team || "").trim().toUpperCase());
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function toNumber(value) {
  const number = Number(String(value || "").replace("%", "").replace("+", "").trim());
  return Number.isNaN(number) ? 0 : number;
}

function sum(rows, stat) {
  return rows.reduce((total, row) => total + toNumber(row[stat]), 0);
}

function weightedAverage(rows, valueColumn, weightColumn, decimals) {
  let totalWeight = 0;
  let weightedTotal = 0;

  rows.forEach(row => {
    const value = toNumber(row[valueColumn]);
    const weight = toNumber(row[weightColumn]);

    if (weight > 0) {
      weightedTotal += value * weight;
      totalWeight += weight;
    }
  });

  if (!totalWeight) return "";

  const result = weightedTotal / totalWeight;

  if (decimals === 0) return Math.round(result);
  if (decimals === 1) return result.toFixed(1);
  if (decimals === 2) return result.toFixed(2);

  return formatDecimal(result);
}

function formatInnings(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "";

  const whole = Math.floor(number);
  const decimal = number - whole;

  if (decimal >= 0.62) return `${whole}.2`;
  if (decimal >= 0.29) return `${whole}.1`;

  return `${whole}.0`;
}

function formatDecimal(value) {
  if (!Number.isFinite(value)) return "";
  return value.toFixed(3).replace(/^0/, "");
}

function formatTwo(value) {
  if (!Number.isFinite(value)) return "";
  return value.toFixed(2);
}

function formatThree(value) {
  if (!Number.isFinite(value)) return "";
  return value.toFixed(3).replace(/^0/, "");
}