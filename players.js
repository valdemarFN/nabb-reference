(() => {
  const PLAYERS_JSON_URL = "data/players.json";
  const SEASON14_JSON_URL = "data/seasons/s14.json";
  const CACHE_VERSION = "json-v2";

  const params = new URLSearchParams(window.location.search);
  const selectedLetter = params.get("letter");

  const listEl = document.getElementById("players-list");
  const titleEl = document.getElementById("players-page-title");
  const letterEl = document.getElementById("letter-index");

  loadPlayersPage();

  async function loadPlayersPage() {
    try {
      const [players, s14] = await Promise.all([
        fetchJsonCached(`${CACHE_VERSION}-players-directory`, PLAYERS_JSON_URL, 240),
        fetchJsonCached(`${CACHE_VERSION}-s14-active`, SEASON14_JSON_URL, 240)
      ]);

      const activePlayers = getSeason14Players(s14);

      const sortedPlayers = players
        .filter(player => player.name && player.slug)
        .sort((a, b) => a.name.localeCompare(b.name));

      renderLetterIndex(sortedPlayers);
      renderPlayers(sortedPlayers, activePlayers);
    } catch (error) {
      console.error("PLAYERS PAGE ERROR:", error);
      listEl.textContent = "Could not load players. Check Console.";
    }
  }

  function getSeason14Players(seasonFile) {
    const active = new Set();

    [...(seasonFile.batting || []), ...(seasonFile.pitching || [])].forEach(row => {
      if (row.slug) active.add(row.slug);
    });

    return active;
  }

  function renderLetterIndex(players) {
    const availableLetters = new Set();

    players.forEach(player => {
      availableLetters.add(getPlayerLetter(player.name));
    });

    const allLetters = ["#", "A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"];

    letterEl.innerHTML = allLetters.map(letter => {
      const hasPlayers = availableLetters.has(letter);
      const activeClass = selectedLetter === letter ? "current-letter" : "";

      if (!hasPlayers) {
        return `<span class="letter-disabled">${letter}</span>`;
      }

      return `<a class="${activeClass}" href="players.html?letter=${encodeURIComponent(letter)}">${letter}</a>`;
    }).join(" ");
  }

  function renderPlayers(players, activePlayers) {
    if (selectedLetter) {
      titleEl.textContent = `NABB Players Starting With ${selectedLetter}`;
    } else {
      titleEl.textContent = "List of all NABB Players";
    }

    const filteredPlayers = selectedLetter
      ? players.filter(player => getPlayerLetter(player.name) === selectedLetter)
      : players;

    const grouped = {};

    filteredPlayers.forEach(player => {
      const letter = getPlayerLetter(player.name);
      if (!grouped[letter]) grouped[letter] = [];
      grouped[letter].push(player);
    });

    const orderedLetters = Object.keys(grouped).sort((a, b) => {
      if (a === "#") return -1;
      if (b === "#") return 1;
      return a.localeCompare(b);
    });

    if (selectedLetter) {
      listEl.innerHTML = `
        <h2><span class="player-count">${filteredPlayers.length} Players</span></h2>
        <div class="single-letter-player-list">
          ${filteredPlayers.map(player => renderPlayerLink(player, activePlayers)).join("")}
        </div>
      `;
      return;
    }

    listEl.innerHTML = orderedLetters.map(letter => `
      <section class="player-letter-section">
        <h2><a href="players.html?letter=${encodeURIComponent(letter)}">${letter}</a></h2>
        <p>${grouped[letter].map(player => renderPlayerLink(player, activePlayers)).join(", ")}</p>
      </section>
    `).join("");
  }

  function renderPlayerLink(player, activePlayers) {
    const activeClass = activePlayers.has(player.slug) ? "active-player-link" : "";
    return `<a class="${activeClass}" href="player.html?id=${encodeURIComponent(player.slug)}">${player.name}</a>`;
  }

  function getPlayerLetter(name) {
    const first = String(name || "").trim().charAt(0).toUpperCase();
    if (/^[0-9]/.test(first)) return "#";
    if (/^[A-Z]$/.test(first)) return first;
    return "#";
  }

  async function fetchJsonCached(key, url, maxAgeMinutes = 240) {
    const cached = localStorage.getItem(key);
    const cachedTime = Number(localStorage.getItem(`${key}-time`) || 0);
    const now = Date.now();

    if (cached && now - cachedTime < maxAgeMinutes * 60 * 1000) {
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
})();