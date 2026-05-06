const seasons = {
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
  2: "data/seasons/s2.json"
};

const teamNames = {
  ARI: "Arizona Diamondbacks", ATL: "Atlanta Braves", BAL: "Baltimore Orioles",
  BOS: "Boston Red Sox", CHC: "Chicago Cubs", CHW: "Chicago White Sox",
  CIN: "Cincinnati Reds", CLE: "Cleveland Guardians", COL: "Colorado Rockies",
  DET: "Detroit Tigers", HOU: "Houston Astros", KC: "Kansas City Royals",
  KCR: "Kansas City Royals", LAA: "Los Angeles Angels", LAD: "Los Angeles Dodgers",
  MIA: "Miami Marlins", MIL: "Milwaukee Brewers", MIN: "Minnesota Twins",
  NYM: "New York Mets", NYY: "New York Yankees", OAK: "Oakland Athletics",
  ATH: "Athletics", PHI: "Philadelphia Phillies", PIT: "Pittsburgh Pirates",
  SD: "San Diego Padres", SDP: "San Diego Padres", SEA: "Seattle Mariners",
  SF: "San Francisco Giants", SFG: "San Francisco Giants", STL: "St. Louis Cardinals",
  TB: "Tampa Bay Rays", TBR: "Tampa Bay Rays", TEX: "Texas Rangers",
  TOR: "Toronto Blue Jays", WSH: "Washington Nationals", WSN: "Washington Nationals"
};

const minSeason = 2;
const maxSeason = 14;
const CACHE_VERSION = "json-seasons-v1";

const params = new URLSearchParams(window.location.search);
let currentSeason = Number(params.get("season")) || maxSeason;
if (!seasons[currentSeason]) currentSeason = maxSeason;

const battingColumnsToShow = ["Tm","Name","WAR","G","PA","AB","R","H","2B","3B","HR","RBI","BB","SO","BA","OBP","SLG","OPS","OPS+","wOBA","wRC+","TB","BAbip","HR%","BB%","SO%","Awards"];
const pitchingColumnsToShow = ["Tm","Name","WAR","W","L","W-L%","ERA","G","GS","CG","SHO","SV","BS","IP","H","R","ER","HR","BB","SO","BF","ERA-","FIP","WHIP","H9","BA","HR%","BB%","SO%","Awards"];

let battingRowsAll = [];
let pitchingRowsAll = [];
let battingRows = [];
let pitchingRows = [];
let paQualification = 0;
let ipQualification = 0;

const selectedRows = { batting: new Set(), pitching: new Set() };
const filterHighlightedOnly = { batting: false, pitching: false };
const showPartialRows = { batting: false, pitching: false };
const hideNonQualifiers = { batting: true, pitching: true };

const sortState = {
  batting: { column: "PA", direction: "desc", defaultColumn: "PA" },
  pitching: { column: "IP", direction: "desc", defaultColumn: "IP" }
};

const seasonTitle = document.getElementById("season-title");
const previousButton = document.getElementById("previous-season-button");
const nextButton = document.getElementById("next-season-button");
const seasonAwards = document.getElementById("season-awards");
const teamBattingTable = document.getElementById("team-batting-table");
const teamPitchingTable = document.getElementById("team-pitching-table");
const battingTables = document.getElementById("batting-tables");
const pitchingTables = document.getElementById("pitching-tables");
const loadingMessage = document.getElementById("loading-message");
const battingSection = document.getElementById("batting-section");
const pitchingSection = document.getElementById("pitching-section");

document.getElementById("show-batting").addEventListener("click", () => {
  battingSection.style.display = "block";
  pitchingSection.style.display = "none";
});

document.getElementById("show-pitching").addEventListener("click", () => {
  battingSection.style.display = "none";
  pitchingSection.style.display = "block";
});

previousButton.addEventListener("click", () => {
  if (currentSeason > minSeason) window.location.href = `seasons.html?season=${currentSeason - 1}`;
});

nextButton.addEventListener("click", () => {
  if (currentSeason < maxSeason) window.location.href = `seasons.html?season=${currentSeason + 1}`;
});

loadSeason(currentSeason);

async function fetchSeasonJson(seasonNumber) {
  return fetchJsonCached(
    `${CACHE_VERSION}-s${seasonNumber}`,
    seasons[seasonNumber],
    240
  );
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

async function loadSeason(seasonNumber) {
  document.body.classList.add("loading-season");
  loadingMessage.style.display = "block";
  loadingMessage.textContent = "Loading season data...";

  currentSeason = seasonNumber;
  seasonTitle.textContent = `S${currentSeason} NABB Team Statistics`;
  document.title = `S${currentSeason} NABB Team Statistics | NABB Reference`;

  previousButton.classList.toggle("hidden-season-button", currentSeason <= minSeason);
  nextButton.classList.toggle("hidden-season-button", currentSeason >= maxSeason);

  selectedRows.batting.clear();
  selectedRows.pitching.clear();

  try {
    const seasonData = await fetchSeasonJson(currentSeason);

    battingRowsAll = (seasonData.batting || []).filter(row => isValidPlayerRow(row));
    pitchingRowsAll = (seasonData.pitching || []).filter(row => isValidPlayerRow(row));

    paQualification = getAutoQualifier(battingRowsAll, "PA", 0.35);
    ipQualification = getAutoQualifier(pitchingRowsAll, "IP", 0.2);

    renderSeasonAwardsFromJson(seasonData);

    refreshPreparedRows();

    teamBattingTable.innerHTML = buildTeamTable("batting");
    teamPitchingTable.innerHTML = buildTeamTable("pitching");

    renderTable("batting");
    renderTable("pitching");

    loadingMessage.style.display = "none";
    document.body.classList.remove("loading-season");
  } catch (error) {
    console.error("SEASON JSON ERROR:", error);
    loadingMessage.textContent = `Could not load season data: ${error.message}`;
    document.body.classList.remove("loading-season");
  }
}

function isValidPlayerRow(row) {
  if (!row || !row.Name) return false;
  const name = String(row.Name).trim().toLowerCase();
  if (!name || name === "name" || name === "team totals" || name === "league average") return false;
  return true;
}

function getAutoQualifier(rows, stat, ratio) {
  const values = rows
    .filter(row => !row.partial && !isMultiTeamLabel(row.Tm))
    .map(row => toNumber(row[stat]))
    .filter(value => value > 0);

  if (!values.length) return 0;

  const max = Math.max(...values);
  return Math.floor(max * ratio);
}

function renderSeasonAwardsFromJson(seasonData) {
  const awardSource = seasonData.awards || seasonData.seasonAwards || [];
  let html = "";

  if (Array.isArray(awardSource)) {
    awardSource.forEach(item => {
      if (!item) return;

      if (typeof item === "string" && item.includes(":") && !item.toLowerCase().includes("none")) {
        const [label, ...rest] = item.split(":");
        const value = rest.join(":").trim();
        if (value) html += `<div><strong>${label.trim()}:</strong> <a href="player.html?id=${slugify(value)}">${value}</a></div>`;
      }

      if (typeof item === "object" && item.label && item.value) {
        html += `<div><strong>${item.label}:</strong> <a href="player.html?id=${slugify(item.value)}">${item.value}</a></div>`;
      }
    });
  }

  seasonAwards.innerHTML = html;
}

function refreshPreparedRows() {
  battingRows = showPartialRows.batting ? battingRowsAll : prepareRows(battingRowsAll);
  pitchingRows = showPartialRows.pitching ? pitchingRowsAll : prepareRows(pitchingRowsAll);
}

function prepareRows(rows) {
  const counts = {};

  rows.forEach(row => {
    const name = row.Name;
    if (name) counts[name] = (counts[name] || 0) + 1;
  });

  return rows.filter(row => {
    const team = row.Tm;
    const name = row.Name;

    if (!team || !name) return false;
    if (counts[name] > 1) return isMultiTeamLabel(team);

    return true;
  });
}

function buildTeamTable(type) {
  const isBatting = type === "batting";
  const rows = isBatting ? battingRows : pitchingRows;

  const columns = isBatting
    ? battingColumnsToShow.filter(col => col !== "Name" && col !== "Awards")
    : pitchingColumnsToShow.filter(col => col !== "Name" && col !== "Awards");

  const grouped = {};

  rows.forEach(row => {
    const team = row.Tm;
    if (!team || isMultiTeamLabel(team)) return;

    if (!grouped[team]) grouped[team] = [];
    grouped[team].push(row);
  });

  const teamRows = Object.keys(grouped)
    .sort((a, b) => (teamNames[a] || a).localeCompare(teamNames[b] || b))
    .map(team => isBatting
      ? buildTeamBattingRow(team, grouped[team])
      : buildTeamPitchingRow(team, grouped[team])
    );

  const leagueRows = rows.filter(row => !isMultiTeamLabel(row.Tm));

  const leagueTotalRow = isBatting
    ? buildTeamBattingRow("League Total", leagueRows)
    : buildTeamPitchingRow("League Total", leagueRows);

  const title = isBatting
    ? "Team Standard Batting ✨Upgraded✨"
    : "Team Standard Pitching ✨Upgraded✨";

  return `
    <div class="stat-table-header">
      <h1>${title}</h1>
    </div>

    <div class="table-wrapper">
      <table class="season-stats-table clickable-stats-table team-stats-table">
        <thead>
          <tr>${columns.map(col => `<th>${col}</th>`).join("")}</tr>
        </thead>

        <tbody>
          ${teamRows.map(row => `
            <tr>
              ${columns.map(col => `<td>${row[col] ?? ""}</td>`).join("")}
            </tr>
          `).join("")}

          <tr class="league-total-row">
            ${columns.map(col => `<td>${leagueTotalRow[col] ?? ""}</td>`).join("")}
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

function buildTeamBattingRow(team, rows) {
  const t = {};

  t.Tm = teamNames[team] || team;
  t.WAR = formatOne(sum(rows, "WAR"));
  t.G = sum(rows, "G");
  t.PA = sum(rows, "PA");
  t.AB = sum(rows, "AB");
  t.R = sum(rows, "R");
  t.H = sum(rows, "H");
  t["2B"] = sum(rows, "2B");
  t["3B"] = sum(rows, "3B");
  t.HR = sum(rows, "HR");
  t.RBI = sum(rows, "RBI");
  t.BB = sum(rows, "BB");
  t.SO = sum(rows, "SO");
  t.TB = sum(rows, "TB");

  t.BA = formatDecimal(t.H / t.AB);
  t.OBP = formatDecimal((t.H + t.BB) / t.PA);
  t.SLG = formatDecimal(t.TB / t.AB);
  t.OPS = formatDecimal(toNumber(t.OBP) + toNumber(t.SLG));

  t["OPS+"] = weightedAverage(rows, "OPS+", "PA", 0);
  t.wOBA = weightedAverage(rows, "wOBA", "PA", 3);
  t["wRC+"] = weightedAverage(rows, "wRC+", "PA", 0);
  t.BAbip = weightedAverage(rows, "BAbip", "PA", 3);
  t["HR%"] = formatPercent(t.HR / t.PA);
  t["BB%"] = formatPercent(t.BB / t.PA);
  t["SO%"] = formatPercent(t.SO / t.PA);

  return t;
}

function buildTeamPitchingRow(team, rows) {
  const t = {};

  t.Tm = teamNames[team] || team;
  t.WAR = formatOne(sum(rows, "WAR"));
  t.W = sum(rows, "W");
  t.L = sum(rows, "L");
  t["W-L%"] = formatDecimal(t.W / (t.W + t.L));
  t.G = sum(rows, "G");
  t.GS = sum(rows, "GS");
  t.CG = sum(rows, "CG");
  t.SHO = sum(rows, "SHO");
  t.SV = sum(rows, "SV");
  t.BS = sum(rows, "BS");

  const ip = sum(rows, "IP");

  t.IP = formatInnings(ip);
  t.H = sum(rows, "H");
  t.R = sum(rows, "R");
  t.ER = sum(rows, "ER");
  t.HR = sum(rows, "HR");
  t.BB = sum(rows, "BB");
  t.SO = sum(rows, "SO");
  t.BF = sum(rows, "BF");

  t.ERA = formatTwo((t.ER * 9) / ip);
  t["ERA-"] = weightedAverage(rows, "ERA-", "IP", 0);
  t.FIP = weightedAverage(rows, "FIP", "IP", 2);
  t.WHIP = formatThree((t.BB + t.H) / ip);
  t.H9 = formatOne((t.H * 9) / ip);
  t.BA = weightedAverage(rows, "BA", "BF", 3);
  t["HR%"] = formatPercent(t.HR / t.BF);
  t["BB%"] = formatPercent(t.BB / t.BF);
  t["SO%"] = formatPercent(t.SO / t.BF);

  return t;
}

function renderTable(type) {
  refreshPreparedRows();

  const isBatting = type === "batting";
  const rows = isBatting ? battingRows : pitchingRows;
  const columns = isBatting ? battingColumnsToShow : pitchingColumnsToShow;
  const container = isBatting ? battingTables : pitchingTables;

  let visibleRows = [...rows];

  if (filterHighlightedOnly[type]) {
    visibleRows = visibleRows.filter(row => selectedRows[type].has(getRowId(row)));
  }

  if (hideNonQualifiers[type] && isRateStat(sortState[type].column)) {
    visibleRows = visibleRows.filter(row => isQualified(row, type));
  }

  visibleRows = applySort(visibleRows, type);

  container.innerHTML = createPlayerTable(type, visibleRows, columns);
  attachEvents(type);
}

function createPlayerTable(type, rows, columns) {
  const title = type === "batting"
    ? "Player Standard Batting ✨Upgraded✨"
    : "Player Standard Pitching ✨Upgraded✨";

  const sortedColumn = sortState[type].column;

  return `
    <div class="stat-table-header">
      <h1>${title}</h1>
      <label>
        <input type="checkbox" class="hide-nq-checkbox" data-type="${type}" ${hideNonQualifiers[type] ? "checked" : ""}>
        When table is sorted, hide non-qualifiers for rate stats
      </label>
      <button class="partial-button" data-type="${type}">
        ${showPartialRows[type] ? "Hide Partial Rows" : "Show Partial Rows"}
      </button>
    </div>

    <div class="highlight-toolbar ${selectedRows[type].size > 0 ? "show" : ""}">
      <strong>${selectedRows[type].size}</strong> highlighted row${selectedRows[type].size === 1 ? "" : "s"}
      <button class="highlight-filter-button" data-type="${type}">
        ${filterHighlightedOnly[type] ? "Show All Rows" : "Only Show Highlighted Rows"}
      </button>
    </div>

    <div class="table-wrapper">
      <table class="season-stats-table clickable-stats-table">
        <thead>
          <tr>
            ${columns.map(col => `
              <th class="sortable-header ${sortedColumn === col ? "sorted-column" : ""}" data-column="${col}" data-type="${type}">
                <div>${col}</div>
                <div class="sort-arrow">${getSortArrow(type, col)}</div>
              </th>
            `).join("")}
          </tr>
        </thead>
        <tbody>
          ${rows.map(row => {
            const rowId = getRowId(row);
            const selected = selectedRows[type].has(rowId);

            return `
              <tr class="data-row ${selected ? "selected-row" : ""}" data-row-id="${rowId}" data-type="${type}">
                ${columns.map(col => {
                  const value = getDisplayValue(row, col, type);
                  const sortedClass = sortedColumn === col ? "sorted-cell" : "";
                  return `<td class="${sortedClass}">${value}</td>`;
                }).join("")}
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function getDisplayValue(row, column, type) {
  const name = row.Name || "";

  if (column === "Name") return `<a href="player.html?id=${slugify(name)}">${name}</a>`;
  if (column === "Awards") return type === "batting" ? (row.Awards || "") : "";
  if (type === "pitching" && column === "IP") return formatInnings(row[column]);

  return row[column] ?? "";
}

function attachEvents(type) {
  document.querySelectorAll(`tr.data-row[data-type="${type}"]`).forEach(row => {
    row.addEventListener("click", e => {
      if (e.target.tagName.toLowerCase() === "a") return;

      const id = row.dataset.rowId;
      selectedRows[type].has(id) ? selectedRows[type].delete(id) : selectedRows[type].add(id);

      if (selectedRows[type].size === 0) filterHighlightedOnly[type] = false;
      renderTable(type);
    });
  });

  document.querySelectorAll(`th.sortable-header[data-type="${type}"]`).forEach(th => {
    th.addEventListener("click", () => {
      const col = th.dataset.column;
      const state = sortState[type];

      if (state.column !== col) {
        state.column = col;
        state.direction = "desc";
      } else if (state.direction === "desc") {
        state.direction = "asc";
      } else {
        state.column = state.defaultColumn;
        state.direction = "desc";
      }

      renderTable(type);
    });
  });

  document.querySelector(`.highlight-filter-button[data-type="${type}"]`)?.addEventListener("click", () => {
    filterHighlightedOnly[type] = !filterHighlightedOnly[type];
    renderTable(type);
  });

  document.querySelector(`.partial-button[data-type="${type}"]`)?.addEventListener("click", () => {
    showPartialRows[type] = !showPartialRows[type];
    renderTable(type);
  });

  document.querySelector(`.hide-nq-checkbox[data-type="${type}"]`)?.addEventListener("change", e => {
    hideNonQualifiers[type] = e.target.checked;
    renderTable(type);
  });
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

  if (totalWeight === 0) return "";

  const result = weightedTotal / totalWeight;

  if (decimals === 0) return Math.round(result);
  if (decimals === 1) return result.toFixed(1);
  if (decimals === 2) return result.toFixed(2);

  return formatDecimal(result);
}

function applySort(rows, type) {
  const col = sortState[type].column;

  return [...rows].sort((a, b) => {
    const aVal = getSortableValue(a[col]);
    const bVal = getSortableValue(b[col]);

    if (aVal < bVal) return sortState[type].direction === "asc" ? -1 : 1;
    if (aVal > bVal) return sortState[type].direction === "asc" ? 1 : -1;

    return 0;
  });
}

function isQualified(row, type) {
  if (type === "batting") return toNumber(row.PA) >= paQualification;
  return toNumber(row.IP) >= ipQualification;
}

function isRateStat(stat) {
  return ["BA","OBP","SLG","OPS","OPS+","wOBA","wRC+","BAbip","HR%","BB%","SO%","W-L%","ERA","ERA-","FIP","WHIP","H9"].includes(stat);
}

function getSortableValue(value) {
  const cleaned = String(value || "").replace("%", "").replace("+", "").trim();
  if (cleaned === "" || cleaned === "--") return -999999;

  const number = Number(cleaned);
  return Number.isNaN(number) ? cleaned.toLowerCase() : number;
}

function getSortArrow(type, column) {
  if (sortState[type].column !== column) return "";
  return sortState[type].direction === "desc" ? "▼" : "▲";
}

function getRowId(row) {
  return `${row.Tm}-${row.Name}`;
}

function isMultiTeamLabel(team) {
  return /^[2-9]TM$/.test(String(team || "").trim().toUpperCase());
}

function slugify(text) {
  return String(text || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function toNumber(value) {
  const cleaned = String(value || "").replace("%", "").replace("+", "").trim();
  const number = Number(cleaned);
  return Number.isNaN(number) ? 0 : number;
}

function sum(rows, stat) {
  return rows.reduce((total, row) => total + toNumber(row[stat]), 0);
}

function formatInnings(value) {
  const number = Number(value);
  if (Number.isNaN(number)) return value || "";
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

function formatPercent(value) {
  if (!Number.isFinite(value)) return "";
  return (value * 100).toFixed(1);
}

function formatOne(value) {
  if (!Number.isFinite(value)) return "";
  return value.toFixed(1);
}

function formatTwo(value) {
  if (!Number.isFinite(value)) return "";
  return value.toFixed(2);
}

function formatThree(value) {
  if (!Number.isFinite(value)) return "";
  return value.toFixed(3).replace(/^0/, "");
}