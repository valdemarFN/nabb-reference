const PLAYERS_JSON_URL = "data/players.json";
const SEASONS = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const CACHE_VERSION = "json-v3";

const battingTables = [
  {
    id: "batting-standard",
    title: "Standard Batting ✨Upgraded✨",
    columns: ["Year","Tm","WAR","G","PA","AB","R","H","2B","3B","HR","RBI","BB","SO","E","BA","OBP","SLG","OPS","OPS+","wOBA","wRC+","TB"]
  },
  {
    id: "batting-value",
    title: "Value Batting ✨Upgraded✨",
    columns: ["Year","Tm","G","PA","Rbat","Rfield","RAA","WAA","RAR","WAR","Awards"]
  },
  {
    id: "batting-advanced",
    title: "Advanced Batting ✨Upgraded✨",
    columns: ["Year","Tm","wOBA","wRC+","BAbip","ISO","HR%","SO%","BB%","Awards"]
  }
];

const pitchingTables = [
  {
    id: "pitching-standard",
    title: "Standard Pitching",
    columns: ["Year","Tm","WAR","W","L","W-L%","ERA","G","GS","CG","SO","SV","BS","IP","H","R","ER","HR","BB","SO","BF","ERA-","FIP","WHIP","H9","HR9","BB9","SO9","SO/HR","Awards"]
  },
  {
    id: "pitching-value",
    title: "Value Pitching",
    columns: ["Year","Tm","IP","G","R","RA9","lgRA9","RAA","WAA","RAR","WAR","Awards"]
  },
  {
    id: "pitching-advanced",
    title: "Advanced Pitching",
    columns: ["Year","Tm","IP","BA","OBP","SLG","OPS","BAbip","HR%","SO%","BB%"]
  }
];

const params = new URLSearchParams(window.location.search);
const rawPlayerQuery = params.get("id") || params.get("player") || params.get("name") || "";
const playerSlug = slugify(rawPlayerQuery);

let playerInfo = null;
let playerBattingRows = [];
let playerPitchingRows = [];
let hidePartialRows = false;
let selectedYears = new Set();

const sortStateByTable = {};

[...battingTables, ...pitchingTables].forEach(table => {
  sortStateByTable[table.id] = { column: null, direction: null };
});

loadPlayerPage();

async function loadPlayerPage() {
  try {
    hideHeadshot();

    if (!playerSlug) {
      document.getElementById("player-name").textContent = "No Player Selected";
      return;
    }

    document.getElementById("player-name").textContent = "Loading...";
    document.getElementById("player-batting-table").innerHTML = "Loading player data...";

    const players = await fetchJsonCached(`${CACHE_VERSION}-players`, PLAYERS_JSON_URL, 240);

    playerInfo = players.find(player =>
      player.slug === playerSlug || slugify(player.name) === playerSlug
    );

    if (!playerInfo) {
      document.getElementById("player-name").textContent = "Player Not Found";
      document.getElementById("player-batting-table").innerHTML = "";
      return;
    }

    document.title = `${playerInfo.name} | NABB Reference`;

    document.getElementById("player-name").textContent = playerInfo.name;
    document.getElementById("player-position").innerHTML = `<strong>Position:</strong> ${playerInfo.position || "Unknown"}`;
    document.getElementById("player-height-weight").textContent = playerInfo.heightWeight || "";
    document.getElementById("player-rookie-status").innerHTML = `<strong>Rookie Status:</strong> ${playerInfo.rookieStatus || ""}`;

    setPlayerPicture(playerInfo);

    const seasonFiles = await loadAllSeasons();

    playerBattingRows = [];
    playerPitchingRows = [];

    seasonFiles.forEach(seasonFile => {
      (seasonFile.batting || []).forEach(row => {
        if (row.slug === playerInfo.slug || slugify(row.Name) === playerInfo.slug) {
          playerBattingRows.push(row);
        }
      });

      (seasonFile.pitching || []).forEach(row => {
        if (row.slug === playerInfo.slug || slugify(row.Name) === playerInfo.slug) {
          playerPitchingRows.push(row);
        }
      });
    });

    playerBattingRows.sort((a, b) => Number(a.season) - Number(b.season));
    playerPitchingRows.sort((a, b) => Number(a.season) - Number(b.season));

    const currentTeam = getCurrentTeam([...playerBattingRows, ...playerPitchingRows]);
    document.getElementById("player-team").innerHTML = currentTeam ? `<strong>Team:</strong> ${currentTeam}` : "";

    const s14BattingRows = playerBattingRows.filter(row => row.Year === "S14" && !row.partial && toNumber(row.AB) > 0);
    const careerBattingRows = playerBattingRows.filter(row => !row.partial);

    const s14Row = s14BattingRows.length ? buildBattingCareerRow(s14BattingRows) : null;
    const careerRow = buildBattingCareerRow(careerBattingRows);

    renderSummary(s14Row, careerRow);
    renderAllTables();

  } catch (error) {
    console.error("PLAYER PAGE JSON ERROR:", error);
    document.getElementById("player-name").textContent = "Could not load player page.";
    document.getElementById("player-batting-table").innerHTML = `<p style="color:#900;">${error.message}</p>`;
  }
}

function hideHeadshot() {
  const frame = document.getElementById("player-picture-frame");
  const img = document.getElementById("player-headshot");

  if (frame) frame.style.display = "none";

  if (img) {
    img.removeAttribute("src");
    img.alt = "";
  }
}

function setPlayerPicture(player) {
  const frame = document.getElementById("player-picture-frame");
  const img = document.getElementById("player-headshot");

  if (!frame || !img || !player.headshot) {
    hideHeadshot();
    return;
  }

  frame.style.display = "flex";
  img.src = player.headshot;
  img.alt = `${player.name} headshot`;

  img.onerror = () => {
    hideHeadshot();
  };
}

async function loadAllSeasons() {
  const results = await Promise.allSettled(
    SEASONS.map(season =>
      fetchJsonCached(
        `${CACHE_VERSION}-season-s${season}`,
        `data/seasons/s${season}.json`,
        240
      )
    )
  );

  const goodFiles = [];

  results.forEach((result, index) => {
    const season = SEASONS[index];

    if (result.status === "fulfilled") {
      goodFiles.push(result.value);
    } else {
      console.warn(`Skipped broken/missing season JSON: S${season}`, result.reason);
    }
  });

  return goodFiles;
}

async function fetchJsonCached(key, url, maxAgeMinutes = 240) {
  const response = await fetch(`${url}?v=${Date.now()}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}`);
  }

  return await response.json();
}

function renderSummary(s14Row, careerRow) {
  const summaryStats = ["WAR","AB","H","HR","BA","R","RBI","E","OBP","SLG","OPS","wRC+"];

  const rowsHtml = [];

  if (s14Row) {
    rowsHtml.push(`
      <tr>
        <th>S14</th>
        ${summaryStats.map(stat => `<td>${s14Row[stat] ?? ""}</td>`).join("")}
      </tr>
    `);
  }

  rowsHtml.push(`
    <tr>
      <th>Career</th>
      ${summaryStats.map(stat => `<td>${careerRow[stat] ?? ""}</td>`).join("")}
    </tr>
  `);

  document.getElementById("player-summary-section").innerHTML = `
    <table class="player-summary-table">
      <thead>
        <tr>
          <th>SUMMARY</th>
          ${summaryStats.map(stat => `<th>${stat}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${rowsHtml.join("")}
      </tbody>
    </table>
  `;
}

function renderAllTables() {
  document.getElementById("player-batting-table").innerHTML = `
    <button class="partial-button" id="toggle-partial-rows">
      ${hidePartialRows ? "Show Partial Rows" : "Hide Partial Rows"}
    </button>

    <div id="range-popup-container"></div>

    ${battingTables.map(table => renderTable(table, "batting")).join("")}
    ${pitchingTables.map(table => renderTable(table, "pitching")).join("")}
  `;

  document.getElementById("toggle-partial-rows").addEventListener("click", () => {
    hidePartialRows = !hidePartialRows;
    renderAllTables();
  });

  attachTableEvents();
  renderRangePopup();
}

function renderTable(table, type) {
  const sourceRows = type === "pitching" ? playerPitchingRows : playerBattingRows;

  const visibleRows = hidePartialRows
    ? sourceRows.filter(row => !row.partial)
    : [...sourceRows];

  if (!visibleRows.length) return "";

  const sortedRows = applySort(visibleRows, table.id);
  const primaryRows = sourceRows.filter(row => !row.partial);

  const careerRow = type === "pitching"
    ? buildPitchingCareerRow(primaryRows)
    : buildBattingCareerRow(primaryRows);

  const avg18Row = type === "pitching"
    ? buildPitching18GameAverage(careerRow)
    : buildBatting18GameAverage(careerRow);

  const teamRows = buildTeamCareerRows(sourceRows, type);

  return `
    <section class="player-stat-section">
      <h1 class="bbref-title">${table.title}</h1>

      <div class="table-wrapper">
        <table class="season-stats-table clickable-stats-table" data-table-id="${table.id}">
          <thead>
            <tr>
              ${table.columns.map(col => `
                <th class="sortable-header ${sortStateByTable[table.id].column === col ? "sorted-column" : ""}" data-table-id="${table.id}" data-column="${col}">
                  <div>${displayHeader(col)}</div>
                  <div class="sort-arrow">${getSortArrow(table.id, col)}</div>
                </th>
              `).join("")}
            </tr>
          </thead>

          <tbody>
            ${sortedRows.map(row => renderSeasonRow(row, table.columns, type)).join("")}
            ${renderTotalRow("Career", careerRow, table.columns, "first-career-row")}
            ${renderTotalRow("18 Game Avg", avg18Row, table.columns)}
            ${teamRows.map((teamRow, index) => {
              const isLast = index === teamRows.length - 1;
              return renderTotalRow(teamRow.label, teamRow, table.columns, isLast ? "last-career-row" : "");
            }).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderSeasonRow(row, columns, type) {
  const yearNumber = Number(row.season);
  const selectedClass = isYearInSelectedRange(yearNumber) ? "range-selected-row" : "";

  return `
    <tr class="season-data-row ${row.partial ? "partial-row" : ""} ${selectedClass}" data-year="${yearNumber}">
      ${columns.map(col => {
        if (col === "Year") {
          return `<td><a href="seasons.html?season=${yearNumber}">${row.Year || `S${yearNumber}`}</a></td>`;
        }

        if (col === "Awards" && row.partial) {
          return `<td></td>`;
        }

        return `<td class="${getRankClass(row, col, type)}">${row[col] ?? ""}</td>`;
      }).join("")}
    </tr>
  `;
}

function getRankClass(row, stat, type) {
  const rankKey = getRankKey(stat, type);
  if (!rankKey) return "";

  const rank = toNumber(row[rankKey]);

  if (rank === 1) return "stat-rank-1";
  if (rank > 1 && rank <= 3) return "stat-rank-top-3";

  return "";
}

function getRankKey(stat, type) {
  const battingRankMap = {
    WAR: "rank_WAR_ALL",
    WAA: "rank_WAA_ALL",
    Rbat: "rank_Rbat",
    BA: "rank_BA",
    OBP: "rank_OBP",
    SLG: "rank_SLG",
    OPS: "rank_OPS",
    wOBA: "rank_wOBA",
    wRC: "rank_wRC",
    "wRC+": "rank_wRC+",
    ISO: "rank_ISO",
    BAbip: "rank_BABip",
    G: "rank_G",
    PA: "rank_PA",
    AB: "rank_AB",
    R: "rank_R",
    H: "rank_H",
    "1B": "rank_1B",
    "2B": "rank_2B",
    "3B": "rank_3B",
    HR: "rank_HR",
    RBI: "rank_RBI",
    BB: "rank_BB",
    SO: "rank_SO",
    E: "rank_E",
    Rfield: "rank_Rfield",
    TB: "rank_TB",
    "HR%": "rank_HR%",
    "SO%": "rank_SO%",
    "BB%": "rank_BB%",
    "AB/K": "rank_AB/K"
  };

  const pitchingRankMap = {
    WAR: "rank_pWAR",
    RAA: "rank_RAA",
    WAA: "rank_WAA",
    ERA: "rank_ERA",
    FIP: "rank_FIP",
    WHIP: "rank_WHIP",
    "HR%": "rank_HR%",
    "SO%": "rank_SO%",
    "BB%": "rank_BB%",
    HR9: "rank_HR9",
    BB9: "rank_BB9",
    SO9: "rank_SO9",
    BA: "rank_BA",
    OBP: "rank_OBP",
    SLG: "rank_SLG",
    OPS: "rank_OPS",
    wOBA: "rank_wOBA",
    BAbip: "rank_BABip",
    "W-L%": "rank_W-L%",
    W: "rank_W",
    L: "rank_L",
    G: "rank_G",
    GS: "rank_GS",
    CG: "rank_CG",
    SHO: "rank_SHO",
    SV: "rank_SV",
    BS: "rank_BS",
    IP: "rank_IP",
    H: "rank_H",
    ER: "rank_ER",
    HR: "rank_HR",
    BF: "rank_BF",
    SO: "rank_SO",
    BB: "rank_BB"
  };

  return type === "pitching" ? pitchingRankMap[stat] : battingRankMap[stat];
}

function renderTotalRow(label, row, columns, extraClass = "") {
  return `
    <tr class="career-total-row ${extraClass}">
      ${columns.map(col => {
        if (col === "Year") return `<td>${label}</td>`;
        if (col === "Tm") return `<td></td>`;
        if (col === "Awards") return `<td></td>`;
        return `<td>${row[col] ?? ""}</td>`;
      }).join("")}
    </tr>
  `;
}

function attachTableEvents() {
  document.querySelectorAll(".season-data-row").forEach(row => {
    row.addEventListener("click", e => {
      if (e.target.tagName.toLowerCase() === "a") e.preventDefault();

      const year = Number(row.dataset.year);

      if (selectedYears.has(year)) {
        selectedYears.delete(year);
      } else {
        selectedYears.add(year);
      }

      renderAllTables();
    });
  });

  document.querySelectorAll(".sortable-header").forEach(th => {
    th.addEventListener("click", () => {
      const tableId = th.dataset.tableId;
      const col = th.dataset.column;
      const state = sortStateByTable[tableId];

      if (state.column !== col) {
        state.column = col;
        state.direction = "desc";
      } else if (state.direction === "desc") {
        state.direction = "asc";
      } else {
        state.column = null;
        state.direction = null;
      }

      renderAllTables();
    });
  });
}

function isYearInSelectedRange(year) {
  const years = [...selectedYears].sort((a, b) => a - b);

  if (years.length < 2) {
    return selectedYears.has(year);
  }

  const start = years[0];
  const end = years[years.length - 1];

  return year >= start && year <= end;
}

function renderRangePopup() {
  const container = document.getElementById("range-popup-container");
  if (!container) return;

  const years = [...selectedYears].sort((a, b) => a - b);

  if (years.length < 2) {
    container.innerHTML = "";
    return;
  }

  const start = years[0];
  const end = years[years.length - 1];

  const rangeRows = playerBattingRows
    .filter(row => !row.partial && Number(row.season) >= start && Number(row.season) <= end);

  const compiled = buildBattingCareerRow(rangeRows);
  const perSeason = buildPerSeasonAverage(compiled, rangeRows.length);
  const avg18 = buildBatting18GameAverage(compiled);

  const columns = ["Year","Tm","WAR","G","PA","AB","R","H","2B","3B","HR","RBI","BB","SO","E","BA","OBP","SLG","OPS","OPS+","wOBA","wRC+","TB"];

  container.innerHTML = `
    <div class="range-popup">
      <button class="range-close" id="range-close">×</button>
      <h2>Selected Batting (${start}-${end})</h2>

      <div class="table-wrapper">
        <table class="season-stats-table">
          <thead>
            <tr>${columns.map(col => `<th>${col}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${renderRangeRow(`${start}-${end}`, compiled, columns)}
            ${renderRangeRow("per Season", perSeason, columns)}
            ${renderRangeRow("per 18 games", avg18, columns)}
          </tbody>
        </table>
      </div>

      <p><button id="clear-range-selection">Clear Selection & Close [X]</button></p>
    </div>
  `;

  document.getElementById("range-close").addEventListener("click", clearRangeSelection);
  document.getElementById("clear-range-selection").addEventListener("click", clearRangeSelection);
}

function renderRangeRow(label, row, columns) {
  return `
    <tr>
      ${columns.map(col => {
        if (col === "Year") return `<td>${label}</td>`;
        if (col === "Tm") return `<td></td>`;
        return `<td>${row[col] ?? ""}</td>`;
      }).join("")}
    </tr>
  `;
}

function clearRangeSelection() {
  selectedYears.clear();
  renderAllTables();
}

function applySort(rows, tableId) {
  const state = sortStateByTable[tableId];

  if (!state.column) return rows;

  return [...rows].sort((a, b) => {
    const valueA = getSortableValue(a[state.column]);
    const valueB = getSortableValue(b[state.column]);

    if (valueA < valueB) return state.direction === "asc" ? -1 : 1;
    if (valueA > valueB) return state.direction === "asc" ? 1 : -1;

    return 0;
  });
}

function getSortArrow(tableId, col) {
  const state = sortStateByTable[tableId];
  if (state.column !== col) return "";
  return state.direction === "desc" ? "▼" : "▲";
}

function getCurrentTeam(rows) {
  const nonPartialRows = rows.filter(row => !row.partial);
  const latest = nonPartialRows[nonPartialRows.length - 1];
  if (!latest) return "";

  const team = latest.Tm || "";
  if (isMultiTeamLabel(team)) return "";

  return team;
}

function buildBattingCareerRow(rows) {
  const r = {};

  r.WAR = sum(rows, "WAR").toFixed(1);
  r.G = sum(rows, "G");
  r.PA = sum(rows, "PA");
  r.AB = sum(rows, "AB");
  r.R = sum(rows, "R");
  r.H = sum(rows, "H");
  r["1B"] = sum(rows, "1B");
  r["2B"] = sum(rows, "2B");
  r["3B"] = sum(rows, "3B");
  r.HR = sum(rows, "HR");
  r.RBI = sum(rows, "RBI");
  r.BB = sum(rows, "BB");
  r.SO = sum(rows, "SO");
  r.E = sum(rows, "E");
  r.TB = sum(rows, "TB");

  r.Rbat = sum(rows, "Rbat");
  r.Rfield = sum(rows, "Rfield");
  r.RAA = sum(rows, "RAA");
  r.WAA = sum(rows, "WAA").toFixed(1);
  r.RAR = sum(rows, "RAR");

  r.BA = formatDecimal(r.H / r.AB);
  r.OBP = formatDecimal((r.H + r.BB) / r.PA);
  r.SLG = formatDecimal(r.TB / r.AB);
  r.OPS = formatDecimal(Number(r.OBP || 0) + Number(r.SLG || 0));

  r["OPS+"] = weightedAverage(rows, "OPS+", "PA", 0);
  r.wOBA = weightedAverage(rows, "wOBA", "PA", 3);
  r.wRC = sum(rows, "wRC");
  r["wRC+"] = weightedAverage(rows, "wRC+", "PA", 0);
  r.BAbip = weightedAverage(rows, "BAbip", "PA", 3);
  r.ISO = formatDecimal((r.TB - r.H) / r.AB);
  r["HR%"] = formatPercent(r.HR / r.PA);
  r["SO%"] = formatPercent(r.SO / r.PA);
  r["BB%"] = formatPercent(r.BB / r.PA);

  return r;
}

function buildPitchingCareerRow(rows) {
  const r = {};

  r.WAR = sum(rows, "WAR").toFixed(1);
  r.W = sum(rows, "W");
  r.L = sum(rows, "L");
  r.G = sum(rows, "G");
  r.GS = sum(rows, "GS");
  r.CG = sum(rows, "CG");
  r.SHO = sum(rows, "SHO");
  r.SV = sum(rows, "SV");
  r.BS = sum(rows, "BS");
  r.IP = sum(rows, "IP").toFixed(1);
  r.H = sum(rows, "H");
  r.R = sum(rows, "R");
  r.ER = sum(rows, "ER");
  r.HR = sum(rows, "HR");
  r.BB = sum(rows, "BB");
  r.SO = sum(rows, "SO");
  r.BF = sum(rows, "BF");

  r.RAA = sum(rows, "RAA");
  r.WAA = sum(rows, "WAA").toFixed(1);
  r.RAR = sum(rows, "RAR");

  r["W-L%"] = formatDecimal(r.W / (r.W + r.L));
  r.ERA = formatNumber((r.ER * 9) / toNumber(r.IP), 2);
  r.FIP = weightedAverage(rows, "FIP", "IP", 2);
  r.WHIP = formatNumber((r.BB + r.H) / toNumber(r.IP), 3);
  r.H9 = formatNumber((r.H * 9) / toNumber(r.IP), 1);
  r.HR9 = formatNumber((r.HR * 9) / toNumber(r.IP), 1);
  r.BB9 = formatNumber((r.BB * 9) / toNumber(r.IP), 1);
  r.SO9 = formatNumber((r.SO * 9) / toNumber(r.IP), 1);
  r["SO/HR"] = r.HR ? formatNumber(r.SO / r.HR, 1) : "";
  r["ERA-"] = weightedAverage(rows, "ERA-", "IP", 0);

  r.BA = weightedAverage(rows, "BA", "BF", 3);
  r.OBP = weightedAverage(rows, "OBP", "BF", 3);
  r.SLG = weightedAverage(rows, "SLG", "BF", 3);
  r.OPS = weightedAverage(rows, "OPS", "BF", 3);
  r.BAbip = weightedAverage(rows, "BAbip", "BF", 3);
  r["HR%"] = formatPercent(r.HR / r.BF);
  r["SO%"] = formatPercent(r.SO / r.BF);
  r["BB%"] = formatPercent(r.BB / r.BF);

  return r;
}

function buildBatting18GameAverage(careerRow) {
  return buildScaledAverage(careerRow, "G", 18, ["BA","OBP","SLG","OPS","OPS+","wOBA","wRC+","BAbip","ISO","HR%","SO%","BB%"]);
}

function buildPitching18GameAverage(careerRow) {
  return buildScaledAverage(careerRow, "G", 18, ["W-L%","ERA","ERA-","FIP","WHIP","H9","HR9","BB9","SO9","SO/HR","BA","OBP","SLG","OPS","BAbip","HR%","SO%","BB%"]);
}

function buildScaledAverage(careerRow, scaleKey, scaleTo, keepStats) {
  const games = Number(careerRow[scaleKey]);
  const scale = games > 0 ? scaleTo / games : 0;
  const r = {};

  Object.keys(careerRow).forEach(stat => {
    const value = Number(careerRow[stat]);

    if (keepStats.includes(stat)) {
      r[stat] = careerRow[stat];
    } else if (["WAR","WAA"].includes(stat)) {
      r[stat] = Number.isFinite(value) ? (value * scale).toFixed(1) : "";
    } else {
      r[stat] = Number.isFinite(value) ? Math.round(value * scale) : "";
    }
  });

  return r;
}

function buildPerSeasonAverage(careerRow, seasonCount) {
  const r = {};

  Object.keys(careerRow).forEach(stat => {
    const value = Number(careerRow[stat]);

    if (["BA","OBP","SLG","OPS","OPS+","wOBA","wRC+","BAbip","ISO","HR%","SO%","BB%"].includes(stat)) {
      r[stat] = careerRow[stat];
    } else if (["WAR","WAA"].includes(stat)) {
      r[stat] = seasonCount ? (value / seasonCount).toFixed(1) : "";
    } else {
      r[stat] = seasonCount ? (value / seasonCount).toFixed(1) : "";
    }
  });

  return r;
}

function buildTeamCareerRows(rows, type) {
  const teamGroups = {};
  const teamYears = {};

  rows.forEach(row => {
    const team = row.Tm;

    if (!team || isMultiTeamLabel(team)) return;

    if (!teamGroups[team]) teamGroups[team] = [];
    if (!teamYears[team]) teamYears[team] = new Set();

    teamGroups[team].push(row);
    teamYears[team].add(row.Year);
  });

  return Object.keys(teamGroups).map(team => {
    const row = type === "pitching"
      ? buildPitchingCareerRow(teamGroups[team])
      : buildBattingCareerRow(teamGroups[team]);

    const years = teamYears[team].size;

    row.label = `${team} (${years} Yr${years === 1 ? "" : "s"})`;

    return row;
  });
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

  if (totalWeight === 0) return "";

  const result = weightedTotal / totalWeight;

  if (decimals === 0) return Math.round(result);
  if (decimals === 2) return formatNumber(result, 2);

  return formatDecimal(result);
}

function toNumber(value) {
  const cleaned = String(value || "")
    .replace("%", "")
    .replace("+", "")
    .trim();

  const number = Number(cleaned);

  return Number.isNaN(number) ? 0 : number;
}

function getSortableValue(value) {
  const cleaned = String(value || "")
    .replace("%", "")
    .replace("+", "")
    .replace("S", "")
    .trim();

  const number = Number(cleaned);

  return Number.isNaN(number) ? cleaned.toLowerCase() : number;
}

function isMultiTeamLabel(team) {
  return /^[2-9]TM$/.test(String(team || "").trim().toUpperCase());
}

function displayHeader(col) {
  return String(col)
    .replace(/^rank_/, "")
    .replace(/^pct_/, "");
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatDecimal(value) {
  if (!Number.isFinite(value)) return "";
  return value.toFixed(3).replace(/^0/, "");
}

function formatNumber(value, decimals) {
  if (!Number.isFinite(value)) return "";
  return value.toFixed(decimals);
}

function formatPercent(value) {
  if (!Number.isFinite(value)) return "";
  return (value * 100).toFixed(1);
}