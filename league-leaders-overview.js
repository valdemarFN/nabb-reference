const OVERVIEW_SEASON = 14;
const SEASON_URL = `data/seasons/s${OVERVIEW_SEASON}.json`;

const OVERVIEW_BATTING = [
  ["tWAR", "rank_WAR_ALL", "WAR Position Players"],
  ["tWAA", "rank_WAA_ALL", "Wins Above Average--all"],
  ["WAR", "rank_bWAR", "Offensive WAR"],
  ["Rfield", "rank_Rfield", "Fielding Runs"],
  ["BA", "rank_BA", "Batting Average"],
  ["OBP", "rank_OBP", "On-Base%"],
  ["SLG", "rank_SLG", "Slugging %"],
  ["OPS", "rank_OPS", "On-Base Plus Slugging"],
  ["G", "rank_G", "Games Played"],
  ["AB", "rank_AB", "At Bats"],
  ["PA", "rank_PA", "Plate Appearances"],
  ["R", "rank_R", "Runs Scored"],
  ["H", "rank_H", "Hits"],
  ["TB", "rank_TB", "Total Bases"],
  ["2B", "rank_2B", "Doubles"],
  ["3B", "rank_3B", "Triples"],
  ["HR", "rank_HR", "Home Runs"],
  ["RBI", "rank_RBI", "Runs Batted In"],
  ["BB", "rank_BB", "Bases on Balls"],
  ["SO", "rank_SO", "Strikeouts"],
  ["1B", "rank_1B", "Singles"],
  ["OPS+", "rank_OPS", "Adjusted OPS+"],
  ["wRC", "rank_wRC", "Weighted Runs Created"],
  ["Rbat", "rank_Rbat", "Batting Runs"],
  ["AB/K", "rank_AB/K", "AB per SO"],
  ["HR%", "rank_HR%", "HR%"],
  ["wOBA", "rank_wOBA", "wOBA"],
  ["wRC+", "rank_wRC+", "wRC+"]
];

const OVERVIEW_PITCHING = [
  ["WAR", "rank_pWAR", "WAR for Pitchers"],
  ["ERA", "rank_ERA", "Earned Run Average"],
  ["W", "rank_W", "Wins"],
  ["W-L%", "rank_W-L%", "Win-Loss%"],
  ["WHIP", "rank_WHIP", "Walks & Hits per IP"],
  ["H9", "rank_H9", "Hits per 9 IP"],
  ["BB9", "rank_BB9", "Bases on Balls per 9 IP"],
  ["SO9", "rank_SO9", "Strikeouts per 9 IP"],
  ["G", "rank_G", "Games Pitched"],
  ["SV", "rank_SV", "Saves"],
  ["BS", "rank_BS", "Blown Saves"],
  ["IP", "rank_IP", "Innings Pitched"],
  ["SO", "rank_SO", "Strikeouts"],
  ["GS", "rank_GS", "Games Started"],
  ["CG", "rank_CG", "Complete Games"],
  ["SHO", "rank_SHO", "Shutouts"],
  ["HR", "rank_HR", "Home Runs Allowed"],
  ["BB", "rank_BB", "Bases on Balls"],
  ["H", "rank_H", "Hits"],
  ["HR9", "rank_HR9", "Home Runs per 9 IP"],
  ["L", "rank_L", "Losses"],
  ["R", "rank_R", "Runs Allowed"],
  ["ER", "rank_ER", "Earned Runs Allowed"],
  ["ERA-", "rank_ERA", "Adjusted ERA-"],
  ["FIP", "rank_FIP", "Fielding Independent Pitching"],
  ["RAA", "rank_RAA", "Adj. Pitching Runs"],
  ["BF", "rank_BF", "Batters Faced"],
  ["BA", "rank_BA", "Batting Average Against"],
  ["OBP", "rank_OBP", "On-Base% Against"],
  ["SLG", "rank_SLG", "Slugging % Against"],
  ["OPS", "rank_OPS", "On-Base Plus Slugging Against"]
];

loadOverviewLeaders();

async function loadOverviewLeaders() {
  renderYearLinks();

  const data = await fetchJson(SEASON_URL);

  document.getElementById("overview-title").textContent = `Season ${OVERVIEW_SEASON} Leaders`;

  const battingHtml = buildOverviewColumn(data.batting || [], OVERVIEW_BATTING);
  const pitchingHtml = buildOverviewColumn(data.pitching || [], OVERVIEW_PITCHING);

  document.getElementById("overall-leaders-box").innerHTML = `
    <div>${battingHtml}</div>
    <div>${pitchingHtml}</div>
  `;
}

function buildOverviewColumn(rows, leaderList) {
  return leaderList.map(([stat, rankKey, label]) => {
    const leader = rows.find(row => toNumber(row[rankKey]) === 1);

    if (!leader) return "";

    return `
      <div class="overall-leader-row">
        <strong>${label}</strong>
        <span>
          <a href="player.html?id=${encodeURIComponent(leader.slug || slugify(leader.Name))}">
            ${leader.Name}
          </a>
          ${leader.Tm} (${leader[stat] || ""})
        </span>
      </div>
    `;
  }).join("");
}

function renderYearLinks() {
  const seasons = [14,13,12,11,10,9,8,7,6,5,4,3,2,1];

  document.getElementById("batting-year-links").innerHTML = seasons.map(season => {
    return `<a href="league-leaders-batting.html?season=${season}">${season}</a>`;
  }).join(" · ");

  document.getElementById("pitching-year-links").innerHTML = seasons.map(season => {
    return `<a href="league-leaders-pitching.html?season=${season}">${season}</a>`;
  }).join(" · ");
}

async function fetchJson(url) {
  const response = await fetch(`${url}?v=${Date.now()}`);
  if (!response.ok) throw new Error(`Failed to load ${url}`);
  return await response.json();
}

function toNumber(value) {
  const number = Number(String(value || "").replace("%", "").replace("+", "").trim());
  return Number.isNaN(number) ? 0 : number;
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}