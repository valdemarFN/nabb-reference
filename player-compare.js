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

const PLAYERS_JSON_URL = "data/players.json";
const minSeason = 2;
const maxSeason = 14;
const CACHE_VERSION = "json-seasons-v1";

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
  KC: "https://a.espncdn.com/i/teamlogos/mlb/500/kc.png",
  KCR: "https://a.espncdn.com/i/teamlogos/mlb/500/kc.png",
  LAA: "https://a.espncdn.com/i/teamlogos/mlb/500/laa.png",
  LAD: "https://a.espncdn.com/i/teamlogos/mlb/500/lad.png",
  MIA: "https://a.espncdn.com/i/teamlogos/mlb/500/mia.png",
  MIL: "https://a.espncdn.com/i/teamlogos/mlb/500/mil.png",
  MIN: "https://a.espncdn.com/i/teamlogos/mlb/500/min.png",
  NYM: "https://a.espncdn.com/i/teamlogos/mlb/500/nym.png",
  NYY: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/New_York_Yankees_Primary_Logo.svg/250px-New_York_Yankees_Primary_Logo.svg.png",
  OAK: "https://a.espncdn.com/i/teamlogos/mlb/500/oak.png",
  PHI: "https://a.espncdn.com/i/teamlogos/mlb/500/phi.png",
  PIT: "https://a.espncdn.com/i/teamlogos/mlb/500/pit.png",
  SD: "https://a.espncdn.com/i/teamlogos/mlb/500/sd.png",
  SDP: "https://a.espncdn.com/i/teamlogos/mlb/500/sd.png",
  SF: "https://a.espncdn.com/i/teamlogos/mlb/500/sf.png",
  SFG: "https://a.espncdn.com/i/teamlogos/mlb/500/sf.png",
  SEA: "https://a.espncdn.com/i/teamlogos/mlb/500/sea.png",
  STL: "https://a.espncdn.com/i/teamlogos/mlb/500/stl.png",
  TB: "https://a.espncdn.com/i/teamlogos/mlb/500/tb.png",
  TBR: "https://a.espncdn.com/i/teamlogos/mlb/500/tb.png",
  TEX: "https://a.espncdn.com/i/teamlogos/mlb/500/tex.png",
  TOR: "https://a.espncdn.com/i/teamlogos/mlb/500/tor.png",
  WSH: "https://a.espncdn.com/i/teamlogos/mlb/500/was.png",
  WSN: "https://a.espncdn.com/i/teamlogos/mlb/500/was.png"
};

let allSeasonData = {};
let playersInfo = [];
let allPlayers = [];
let allTeams = [];

const choices = {
  1: { name: "", type: "players" },
  2: { name: "", type: "players" }
};

const playerBattingStats = ["bWAR", "G", "PA", "H", "HR", "RBI", "BA", "OBP", "SLG", "OPS", "wOBA", "wRC+"];
const playerPitchingStats = ["pWAR", "G", "IP", "W-L", "SV", "ERA", "ERA-", "FIP", "WHIP", "SO", "K%", "HR", "HR%"];

const teamBattingStats = ["G", "PA", "AB", "R", "H", "2B", "3B", "HR", "RBI", "BB", "SO", "BA", "OBP", "SLG", "OPS", "wOBA", "wRC+"];
const teamPitchingStats = ["G", "IP", "W-L", "SV", "ERA", "ERA-", "FIP", "WHIP", "H", "HR", "BB", "SO", "K%", "BB%", "HR%"];

const alwaysLowerIsBetter = new Set(["ERA", "ERA-", "FIP", "WHIP", "HR9", "BB9"]);
const pitchingLowerIsBetter = new Set(["HR", "HR%", "BB", "BB%"]);

const compareTitle = document.getElementById("compare-title");
const results = document.getElementById("comparison-results");
const toggleCriteria = document.getElementById("toggle-criteria");
const criteriaPanel = document.getElementById("criteria-panel");
const shareButton = document.getElementById("share-results");
const runButton = document.getElementById("run-compare");

initComparePage();

async function initComparePage() {
  populateAllSeasonSelects();

  try {
    await loadAllSeasons();
    await loadPlayersInfo();
    buildSearchLists();
    hydrateFromUrl();
    attachCompareEvents();
    updateSeasonControls();
    runComparison();
  } catch (error) {
    console.error("COMPARE PAGE ERROR:", error);
    results.innerHTML = `<p class="compare-empty">Could not load comparison data: ${error.message}</p>`;
  }
}

async function loadAllSeasons() {
  results.innerHTML = `<p class="compare-loading">Loading comparison data...</p>`;

  for (const seasonNumber of Object.keys(seasons).map(Number)) {
    allSeasonData[seasonNumber] = await fetchSeasonJson(seasonNumber);
  }
}

async function loadPlayersInfo() {
  try {
    playersInfo = await fetchJsonCached(`${CACHE_VERSION}-players`, PLAYERS_JSON_URL, 240);
  } catch (error) {
    console.warn("Could not load players.json for headshots.", error);
    playersInfo = [];
  }
}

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

function populateAllSeasonSelects() {
  document.querySelectorAll("select").forEach(select => {
    fillSelectWithSeasons(select, getAllSeasonNumbers());
  });

  ["choice-1-start", "choice-2-start", "same-start-season"].forEach(id => {
    document.getElementById(id).value = maxSeason;
  });

  ["choice-1-end", "choice-2-end", "same-end-season"].forEach(id => {
    document.getElementById(id).value = maxSeason;
  });
}

function fillSelectWithSeasons(select, seasonNumbers) {
  select.innerHTML = "";

  seasonNumbers.forEach(season => {
    const option = document.createElement("option");
    option.value = season;
    option.textContent = `Season ${season}`;
    select.appendChild(option);
  });
}

function getAllSeasonNumbers() {
  const list = [];

  for (let season = maxSeason; season >= minSeason; season--) {
    if (seasons[season]) list.push(season);
  }

  return list;
}

function buildSearchLists() {
  const playerSet = new Set();
  const teamSet = new Set();

  Object.values(allSeasonData).forEach(seasonData => {
    [...(seasonData.batting || []), ...(seasonData.pitching || [])].forEach(row => {
      if (isValidPlayerRow(row)) playerSet.add(row.Name);
      if (row.Tm && !isMultiTeamLabel(row.Tm)) teamSet.add(row.Tm);
    });
  });

  allPlayers = [...playerSet].sort((a, b) => a.localeCompare(b));
  allTeams = [...teamSet].sort((a, b) => getTeamName(a).localeCompare(getTeamName(b)));
}

function attachCompareEvents() {
  document.querySelectorAll("input[name='compare-mode']").forEach(radio => {
    radio.addEventListener("change", () => {
      const mode = getCompareMode();

      document.querySelectorAll(".compare-mode-card").forEach(card => card.classList.remove("active"));
      radio.closest(".compare-mode-card").classList.add("active");

      choices[1] = { name: "", type: mode };
      choices[2] = { name: "", type: mode };

      [1, 2].forEach(choiceNumber => {
        document.getElementById(`choice-${choiceNumber}-name`).textContent = "None";
        document.getElementById(`choice-${choiceNumber}-input`).value = "";
        document.getElementById(`choice-${choiceNumber}-input`).placeholder =
          mode === "teams" ? "Enter Team Name" : "Enter Player Name";

        resetChoiceSeasonDropdowns(choiceNumber);
      });

      runComparison();
    });
  });

  document.querySelectorAll("input[name='season-mode']").forEach(radio => {
    radio.addEventListener("change", () => {
      updateSeasonControls();
      runComparison();
    });
  });

  [1, 2].forEach(choiceNumber => {
    const input = document.getElementById(`choice-${choiceNumber}-input`);

    input.addEventListener("input", () => showSuggestions(choiceNumber, input.value));
    input.addEventListener("focus", () => showSuggestions(choiceNumber, input.value));

    document.getElementById(`choice-${choiceNumber}-start`).addEventListener("change", runComparison);
    document.getElementById(`choice-${choiceNumber}-end`).addEventListener("change", runComparison);
  });

  document.getElementById("same-start-season").addEventListener("change", runComparison);
  document.getElementById("same-end-season").addEventListener("change", runComparison);

  document.querySelectorAll(".clear-choice").forEach(button => {
    button.addEventListener("click", () => {
      const choiceNumber = button.dataset.choice;

      choices[choiceNumber].name = "";
      choices[choiceNumber].type = getCompareMode();

      document.getElementById(`choice-${choiceNumber}-name`).textContent = "None";
      document.getElementById(`choice-${choiceNumber}-input`).value = "";

      resetChoiceSeasonDropdowns(choiceNumber);
      runComparison();
    });
  });

  runButton.addEventListener("click", runComparison);

  toggleCriteria.addEventListener("click", () => {
    criteriaPanel.classList.toggle("hidden-criteria");

    toggleCriteria.textContent = criteriaPanel.classList.contains("hidden-criteria")
      ? "☰ Show Criteria"
      : "☰ Hide Criteria";
  });

  shareButton.addEventListener("click", () => {
    const url = buildShareUrl();

    navigator.clipboard?.writeText(url);
    history.replaceState(null, "", url);

    shareButton.textContent = "✓ Link Copied";

    setTimeout(() => {
      shareButton.textContent = "➦ Share Results";
    }, 1400);
  });

  document.addEventListener("click", e => {
    if (!e.target.closest(".choice-box")) {
      document.querySelectorAll(".compare-suggestions").forEach(box => box.innerHTML = "");
    }
  });
}

function showSuggestions(choiceNumber, query) {
  const box = document.getElementById(`choice-${choiceNumber}-suggestions`);
  const mode = getCompareMode();

  const source = mode === "teams"
    ? allTeams.map(code => ({ value: code, label: getTeamName(code) }))
    : allPlayers.map(name => ({ value: name, label: name }));

  const cleaned = query.trim().toLowerCase();

  const matches = source
    .filter(item => !cleaned || item.label.toLowerCase().includes(cleaned) || item.value.toLowerCase().includes(cleaned))
    .slice(0, 12);

  box.innerHTML = matches.map(item => `
    <button class="suggestion-option" data-choice="${choiceNumber}" data-value="${escapeAttr(item.value)}" type="button">
      ${item.label}
    </button>
  `).join("");

  box.querySelectorAll(".suggestion-option").forEach(button => {
    button.addEventListener("click", () => {
      const value = button.dataset.value;

      choices[choiceNumber] = {
        name: value,
        type: mode
      };

      document.getElementById(`choice-${choiceNumber}-name`).textContent =
        mode === "teams" ? getTeamName(value) : value;

      document.getElementById(`choice-${choiceNumber}-input`).value =
        mode === "teams" ? getTeamName(value) : value;

      box.innerHTML = "";

      updateChoiceSeasonDropdowns(choiceNumber);
      runComparison();
    });
  });
}

function updateChoiceSeasonDropdowns(choiceNumber) {
  const choice = choices[choiceNumber];
  const availableSeasons = getAvailableSeasonsForChoice(choice);

  const startSelect = document.getElementById(`choice-${choiceNumber}-start`);
  const endSelect = document.getElementById(`choice-${choiceNumber}-end`);

  if (!availableSeasons.length) {
    fillSelectWithSeasons(startSelect, getAllSeasonNumbers());
    fillSelectWithSeasons(endSelect, getAllSeasonNumbers());
    return;
  }

  fillSelectWithSeasons(startSelect, availableSeasons);
  fillSelectWithSeasons(endSelect, availableSeasons);

  const earliest = Math.min(...availableSeasons);
  const latest = Math.max(...availableSeasons);

  startSelect.value = earliest;
  endSelect.value = latest;
}

function resetChoiceSeasonDropdowns(choiceNumber) {
  const startSelect = document.getElementById(`choice-${choiceNumber}-start`);
  const endSelect = document.getElementById(`choice-${choiceNumber}-end`);

  fillSelectWithSeasons(startSelect, getAllSeasonNumbers());
  fillSelectWithSeasons(endSelect, getAllSeasonNumbers());

  startSelect.value = maxSeason;
  endSelect.value = maxSeason;
}

function getAvailableSeasonsForChoice(choice) {
  if (!choice.name) return [];

  const available = [];

  Object.keys(allSeasonData).map(Number).forEach(seasonNumber => {
    const data = allSeasonData[seasonNumber] || {};
    const rows = [...(data.batting || []), ...(data.pitching || [])];

    const found = rows.some(row => {
      if (!isValidPlayerRow(row)) return false;

      if (choice.type === "players") {
        return normalize(row.Name) === normalize(choice.name);
      }

      return normalize(row.Tm) === normalize(choice.name);
    });

    if (found) available.push(seasonNumber);
  });

  return available.sort((a, b) => b - a);
}

function updateSeasonControls() {
  const mode = getSeasonMode();

  document.getElementById("same-season-box").classList.toggle("hidden-compare-box", mode !== "same");

  document.querySelectorAll(".separate-season-controls").forEach(control => {
    control.style.display = mode === "separate" ? "flex" : "none";
  });
}

function runComparison() {
  const mode = getCompareMode();

  if (!choices[1].name || !choices[2].name) {
    compareTitle.textContent = "Head-to-Head Stats Comparison";
    results.innerHTML = `<p class="compare-empty">Choose two ${mode === "teams" ? "teams" : "players"} to compare.</p>`;
    return;
  }

  const ranges = getRanges();

  const first = buildComparisonChoice(choices[1], ranges[1]);
  const second = buildComparisonChoice(choices[2], ranges[2]);

  compareTitle.textContent = buildTitle(first, second);
  document.title = `${compareTitle.textContent} | NABB Reference`;

  const battingStatsToUse = mode === "teams" ? teamBattingStats : playerBattingStats;
  const pitchingStatsToUse = mode === "teams" ? teamPitchingStats : playerPitchingStats;

  const battingTable = buildStatComparisonTable(
    "Overall Batting Stats",
    "batting",
    battingStatsToUse,
    first.batting,
    second.batting,
    first,
    second
  );

  const pitchingTable = buildStatComparisonTable(
    "Overall Pitching Stats",
    "pitching",
    pitchingStatsToUse,
    first.pitching,
    second.pitching,
    first,
    second
  );

  results.innerHTML = `
    <div class="compare-table-grid">
      ${battingTable}
      ${pitchingTable}
    </div>
  `;

  history.replaceState(null, "", buildShareUrl(false));
}

function buildComparisonChoice(choice, range) {
  const mode = choice.type;
  const seasonsToUse = getSeasonNumbersInRange(range.start, range.end);

  let battingRows = [];
  let pitchingRows = [];

  seasonsToUse.forEach(seasonNumber => {
    const seasonData = allSeasonData[seasonNumber] || {};

    if (mode === "players") {
      battingRows.push(...getPlayerSeasonRows(seasonData.batting || [], choice.name));
      pitchingRows.push(...getPlayerSeasonRows(seasonData.pitching || [], choice.name));
    } else {
      battingRows.push(...getTeamSeasonRows(seasonData.batting || [], choice.name));
      pitchingRows.push(...getTeamSeasonRows(seasonData.pitching || [], choice.name));
    }
  });

  const label = mode === "teams" ? getTeamName(choice.name) : choice.name;

  return {
    rawName: choice.name,
    label,
    type: mode,
    range,
    batting: aggregateBatting(battingRows),
    pitching: aggregatePitching(pitchingRows),
    seasons: seasonsToUse
  };
}

function getPlayerSeasonRows(rows, playerName) {
  const playerRows = rows.filter(row =>
    isValidPlayerRow(row) &&
    normalize(row.Name) === normalize(playerName)
  );

  if (!playerRows.length) return [];

  const multiTeamRow = playerRows.find(row => isMultiTeamLabel(row.Tm));
  if (multiTeamRow) return [multiTeamRow];

  return playerRows;
}

function getTeamSeasonRows(rows, teamCode) {
  return rows.filter(row =>
    isValidPlayerRow(row) &&
    normalize(row.Tm) === normalize(teamCode) &&
    !isMultiTeamLabel(row.Tm)
  );
}

function aggregateBatting(rows) {
  const t = {};

  t.bWAR = formatOne(sum(rows, "WAR"));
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

  t.wOBA = weightedAverage(rows, "wOBA", "PA", 3);
  t["wRC+"] = weightedAverage(rows, "wRC+", "PA", 0);

  return t;
}

function aggregatePitching(rows) {
  const t = {};

  t.pWAR = formatOne(sum(rows, "WAR"));
  t.G = sum(rows, "G");
  t.IP = formatInnings(sum(rows, "IP"));
  t.W = sum(rows, "W");
  t.L = sum(rows, "L");
  t["W-L"] = `${t.W}-${t.L}`;
  t.SV = sum(rows, "SV");
  t.H = sum(rows, "H");
  t.R = sum(rows, "R");
  t.ER = sum(rows, "ER");
  t.HR = sum(rows, "HR");
  t.BB = sum(rows, "BB");
  t.SO = sum(rows, "SO");
  t.BF = sum(rows, "BF");

  const ip = sum(rows, "IP");

  t.ERA = formatTwo((t.ER * 9) / ip);
  t["ERA-"] = weightedAverage(rows, "ERA-", "IP", 0);
  t.FIP = weightedAverage(rows, "FIP", "IP", 2);
  t.WHIP = formatThree((t.BB + t.H) / ip);

  t["K%"] = formatPercent(t.SO / t.BF);
  t["BB%"] = formatPercent(t.BB / t.BF);
  t["HR%"] = formatPercent(t.HR / t.BF);

  return t;
}

function buildStatComparisonTable(title, tableType, stats, firstStats, secondStats, first, second) {
  return `
    <div class="compare-stat-card">
      <table class="compare-stat-table">
        <thead>
          <tr class="compare-picture-row">
            <th>
              ${buildMiniEntityImage(first)}
              <a href="${getEntityHref(first)}">${first.label}</a>
            </th>

            <th class="compare-middle-logo">
              <div class="compare-placeholder-logo">NABB<br>REFERENCE</div>
            </th>

            <th>
              ${buildMiniEntityImage(second)}
              <a href="${getEntityHref(second)}">${second.label}</a>
            </th>
          </tr>

          <tr>
            <th colspan="3" class="compare-big-section-title">${title}</th>
          </tr>
        </thead>

        <tbody>
          ${stats.map(stat => buildStatRow(stat, tableType, firstStats, secondStats)).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function buildMiniEntityImage(entity) {
  const imageUrl = entity.type === "teams"
    ? getTeamImageUrl(entity.rawName)
    : getPlayerImageUrl(entity.rawName);

  if (!imageUrl) {
    return `<div class="compare-mini-image-wrap"></div>`;
  }

  return `
    <div class="compare-mini-image-wrap">
      <img
        class="compare-mini-image ${entity.type === "teams" ? "compare-mini-team-image" : ""}"
        src="${imageUrl}"
        alt="${entity.label}"
        onerror="this.style.display='none';"
      >
    </div>
  `;
}

function getEntityHref(entity) {
  if (entity.type === "teams") {
    return `team-stats.html?season=${maxSeason}&team=${encodeURIComponent(entity.rawName)}`;
  }

  return `player.html?id=${slugify(entity.rawName)}`;
}

function getPlayerImageUrl(playerName) {
  const slug = slugify(playerName);

  const player = playersInfo.find(player =>
    player.slug === slug || slugify(player.name) === slug
  );

  return player?.headshot || "";
}

function getTeamImageUrl(teamCode) {
  return TEAM_LOGOS[String(teamCode).trim().toUpperCase()] || "";
}

function buildStatRow(stat, tableType, firstStats, secondStats) {
  const leftDisplay = firstStats[stat] ?? "";
  const rightDisplay = secondStats[stat] ?? "";

  const leftValue = stat === "W-L" ? getWinLossValue(leftDisplay) : getSortableValue(leftDisplay);
  const rightValue = stat === "W-L" ? getWinLossValue(rightDisplay) : getSortableValue(rightDisplay);

  let leftWinner = false;
  let rightWinner = false;

  if (leftDisplay !== "" && rightDisplay !== "" && leftValue !== rightValue) {
    if (isLowerBetterStat(stat, tableType)) {
      leftWinner = leftValue < rightValue;
      rightWinner = rightValue < leftValue;
    } else {
      leftWinner = leftValue > rightValue;
      rightWinner = rightValue > leftValue;
    }
  }

  return `
    <tr>
      <td class="${leftWinner ? "compare-winner-cell" : ""}">${leftDisplay}</td>
      <td class="compare-stat-name">${stat}</td>
      <td class="${rightWinner ? "compare-winner-cell" : ""}">${rightDisplay}</td>
    </tr>
  `;
}

function isLowerBetterStat(stat, tableType) {
  if (alwaysLowerIsBetter.has(stat)) return true;
  if (tableType === "pitching" && pitchingLowerIsBetter.has(stat)) return true;
  return false;
}

function buildTitle(first, second) {
  const firstRange = getRangeTitle(first.range);
  const secondRange = getRangeTitle(second.range);

  const firstText = firstRange ? `${first.label} (${firstRange})` : first.label;
  const secondText = secondRange ? `${second.label} (${secondRange})` : second.label;

  return `${firstText} vs. ${secondText}: Head-to-Head Stats Comparison`;
}

function getRanges() {
  const seasonMode = getSeasonMode();

  if (seasonMode === "career") {
    return {
      1: { start: minSeason, end: maxSeason, career: true },
      2: { start: minSeason, end: maxSeason, career: true }
    };
  }

  if (seasonMode === "same") {
    const start = Number(document.getElementById("same-start-season").value);
    const end = Number(document.getElementById("same-end-season").value);

    return {
      1: normalizeRange(start, end),
      2: normalizeRange(start, end)
    };
  }

  return {
    1: normalizeRange(
      Number(document.getElementById("choice-1-start").value),
      Number(document.getElementById("choice-1-end").value)
    ),
    2: normalizeRange(
      Number(document.getElementById("choice-2-start").value),
      Number(document.getElementById("choice-2-end").value)
    )
  };
}

function normalizeRange(start, end) {
  return {
    start: Math.min(start, end),
    end: Math.max(start, end),
    career: false
  };
}

function getSeasonNumbersInRange(start, end) {
  const list = [];

  for (let season = start; season <= end; season++) {
    if (seasons[season]) list.push(season);
  }

  return list;
}

function getRangeTitle(range) {
  if (range.career) return "";
  return range.start === range.end ? `S${range.start}` : `S${range.start}-S${range.end}`;
}

function getCompareMode() {
  return document.querySelector("input[name='compare-mode']:checked").value;
}

function getSeasonMode() {
  return document.querySelector("input[name='season-mode']:checked").value;
}

function buildShareUrl(copyMode = true) {
  const url = new URL(window.location.href);
  const ranges = getRanges();

  url.searchParams.set("mode", getCompareMode());
  url.searchParams.set("seasonMode", getSeasonMode());
  url.searchParams.set("one", choices[1].name);
  url.searchParams.set("two", choices[2].name);
  url.searchParams.set("oneStart", ranges[1].start);
  url.searchParams.set("oneEnd", ranges[1].end);
  url.searchParams.set("twoStart", ranges[2].start);
  url.searchParams.set("twoEnd", ranges[2].end);

  return copyMode ? url.href : `${url.pathname}${url.search}`;
}

function hydrateFromUrl() {
  const params = new URLSearchParams(window.location.search);

  const mode = params.get("mode");

  if (mode === "teams") {
    const teamRadio = document.querySelector("input[name='compare-mode'][value='teams']");
    teamRadio.checked = true;

    document.querySelectorAll(".compare-mode-card").forEach(card => card.classList.remove("active"));
    teamRadio.closest(".compare-mode-card").classList.add("active");

    document.getElementById("choice-1-input").placeholder = "Enter Team Name";
    document.getElementById("choice-2-input").placeholder = "Enter Team Name";
  }

  const seasonMode = params.get("seasonMode");

  if (seasonMode && document.querySelector(`input[name='season-mode'][value='${seasonMode}']`)) {
    document.querySelector(`input[name='season-mode'][value='${seasonMode}']`).checked = true;
  }

  const currentMode = getCompareMode();

  const one = params.get("one");
  const two = params.get("two");

  if (one) choices[1] = { name: one, type: currentMode };
  if (two) choices[2] = { name: two, type: currentMode };

  if (one) {
    document.getElementById("choice-1-name").textContent = currentMode === "teams" ? getTeamName(one) : one;
    document.getElementById("choice-1-input").value = currentMode === "teams" ? getTeamName(one) : one;
    updateChoiceSeasonDropdowns(1);
  }

  if (two) {
    document.getElementById("choice-2-name").textContent = currentMode === "teams" ? getTeamName(two) : two;
    document.getElementById("choice-2-input").value = currentMode === "teams" ? getTeamName(two) : two;
    updateChoiceSeasonDropdowns(2);
  }

  const oneStart = params.get("oneStart");
  const oneEnd = params.get("oneEnd");
  const twoStart = params.get("twoStart");
  const twoEnd = params.get("twoEnd");

  if (oneStart && document.querySelector(`#choice-1-start option[value='${oneStart}']`)) {
    document.getElementById("choice-1-start").value = oneStart;
  }

  if (oneEnd && document.querySelector(`#choice-1-end option[value='${oneEnd}']`)) {
    document.getElementById("choice-1-end").value = oneEnd;
  }

  if (twoStart && document.querySelector(`#choice-2-start option[value='${twoStart}']`)) {
    document.getElementById("choice-2-start").value = twoStart;
  }

  if (twoEnd && document.querySelector(`#choice-2-end option[value='${twoEnd}']`)) {
    document.getElementById("choice-2-end").value = twoEnd;
  }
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

function getTeamName(code) {
  return teamNames[code] || code;
}

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function slugify(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function escapeAttr(value) {
  return String(value || "").replace(/"/g, "&quot;");
}

function toNumber(value) {
  const cleaned = String(value || "").replace("%", "").replace("+", "").trim();
  const number = Number(cleaned);

  return Number.isNaN(number) ? 0 : number;
}

function getSortableValue(value) {
  const cleaned = String(value || "").replace("%", "").replace("+", "").trim();

  if (cleaned === "" || cleaned === "--") return -999999;

  const number = Number(cleaned);

  return Number.isNaN(number) ? cleaned.toLowerCase() : number;
}

function getWinLossValue(value) {
  const match = String(value || "").match(/^(\d+)-(\d+)$/);

  if (!match) return -999999;

  const wins = Number(match[1]);
  const losses = Number(match[2]);
  const decisions = wins + losses;

  if (!decisions) return 0;

  return wins / decisions;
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
  if (decimals === 1) return result.toFixed(1);
  if (decimals === 2) return result.toFixed(2);

  return formatDecimal(result);
}

function formatInnings(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return value || "";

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