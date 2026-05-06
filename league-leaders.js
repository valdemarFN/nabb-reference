const params = new URLSearchParams(window.location.search);
const currentSeason = Number(params.get("season")) || 14;
const LEADER_TYPE = window.LEADER_TYPE || "batting";

const jsonUrl = `data/seasons/s${currentSeason}.json`;

const BATTING_LEADERS = [
  ["tWAR", "rank_WAR_ALL", "Wins Above Replacement--all"],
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

const PITCHING_LEADERS = [
  ["WAR", "rank_pWAR", "Wins Above Replacement--all"],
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
  ["HR", "rank_HR", "Home Runs"],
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

loadLeaders();

async function loadLeaders() {
  const data = await fetchJson(jsonUrl);

  const rows = LEADER_TYPE === "batting"
    ? data.batting || []
    : data.pitching || [];

  document.getElementById("leaders-title").textContent =
    `Season ${currentSeason} NABB ${LEADER_TYPE === "batting" ? "Batting" : "Pitching"} Leaders`;

  setupSeasonButtons();

  const categories = LEADER_TYPE === "batting" ? BATTING_LEADERS : PITCHING_LEADERS;

  renderLeaderboards(rows, categories);
}

function renderLeaderboards(rows, categories) {
  const container = document.getElementById("leaders-grid");

  container.innerHTML = categories.map(([stat, rankKey, title]) => {
    const rankedRows = rows
      .filter(row => toNumber(row[rankKey]) >= 1 && toNumber(row[rankKey]) <= 10)
      .sort((a, b) => toNumber(a[rankKey]) - toNumber(b[rankKey]));

    if (!rankedRows.length) return "";

    return `
      <div class="leader-box">
        <div class="leader-box-title">${title}</div>

        <div class="leader-list">
          ${rankedRows.map(row => {
            const rank = toNumber(row[rankKey]);
            return `
              <div class="leader-row ${rank > 1 ? "hidden-leader" : ""}">
                <span>
                  ${rank}.
                  <a href="player.html?id=${encodeURIComponent(row.slug || slugify(row.Name))}">
                    ${row.Name}
                  </a>
                  • ${row.Tm}
                </span>
                <strong>${row[stat] ?? ""}</strong>
              </div>
            `;
          }).join("")}
        </div>

        ${rankedRows.length > 1 ? `
          <button class="expand-leaders-button">Show #2-10 ▼</button>
        ` : ""}
      </div>
    `;
  }).join("");

  document.querySelectorAll(".expand-leaders-button").forEach(button => {
    button.addEventListener("click", () => {
      const box = button.closest(".leader-box");

      box.querySelectorAll(".hidden-leader").forEach(row => {
        row.classList.toggle("show-hidden-leader");
      });

      button.remove();
    });
  });
}

function setupSeasonButtons() {
  const prev = document.getElementById("previous-season-button");
  const next = document.getElementById("next-season-button");

  if (currentSeason > 1) {
    prev.onclick = () => {
      window.location.href = `${window.location.pathname}?season=${currentSeason - 1}`;
    };
  } else {
    prev.style.display = "none";
  }

  if (currentSeason < 14) {
    next.onclick = () => {
      window.location.href = `${window.location.pathname}?season=${currentSeason + 1}`;
    };
  } else {
    next.style.display = "none";
  }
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