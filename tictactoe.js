/* =========================================================
   TIC TAC TOE
   Fitur:
   - Mode Player vs Player & Player vs Computer
   - Level kesulitan (Easy/Medium/Hard) untuk mode vs Computer,
     dikalibrasi supaya peluang MENANG pemain kira-kira:
       Easy   -> ~50%
       Medium -> ~25%
       Hard   -> ~5%
     Catatan: karena Tic Tac Toe dengan permainan sempurna selalu
     berakhir seri, angka di atas adalah target perkiraan yang
     dicapai dengan mengatur seberapa sering komputer "sengaja"
     tidak bermain optimal (bukan jaminan matematis persis).
   - Indikator giliran, highlight pemenang, skor pertandingan
   - Dekorasi X/O melayang di sisi kiri & kanan
   - Popup modal saat menang / kalah / seri
   ========================================================= */

(function () {
  // ---- STATE GAME ----
  let board = Array(9).fill(null); // isi papan: null | "X" | "O"
  let currentPlayer = "X"; // giliran saat ini
  let mode = "pvp"; // "pvp" atau "pvc" (player vs computer)
  let difficulty = "medium"; // "easy" | "medium" | "hard" (hanya dipakai saat mode pvc)
  let gameOver = false;
  let scores = { X: 0, O: 0, draw: 0 };

  // Peluang komputer "sengaja" membuat langkah acak (bukan langkah terbaik).
  // Semakin besar nilai ini, semakin besar peluang menang pemain.
  const MISTAKE_CHANCE = {
    easy: 0.6,
    medium: 0.3,
    hard: 0.07,
  };

  // Kombinasi kemenangan (index papan 0-8)
  const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // baris
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // kolom
    [0, 4, 8], [2, 4, 6],            // diagonal
  ];

  let container = null;

  /**
   * Membuat tampilan HTML untuk Tic Tac Toe di dalam container.
   */
  function render() {
    const difficultySelectHTML =
      mode === "pvc"
        ? `
      <div class="mode-select">
        <button class="mode-btn ${difficulty === "easy" ? "active" : ""}" data-difficulty="easy">Easy</button>
        <button class="mode-btn ${difficulty === "medium" ? "active" : ""}" data-difficulty="medium">Medium</button>
        <button class="mode-btn ${difficulty === "hard" ? "active" : ""}" data-difficulty="hard">Hard</button>
      </div>`
        : "";

    const html = `
      <div class="mode-select">
        <button class="mode-btn ${mode === "pvp" ? "active" : ""}" data-mode="pvp">Player vs Player</button>
        <button class="mode-btn ${mode === "pvc" ? "active" : ""}" data-mode="pvc">Player vs Computer</button>
      </div>
      ${difficultySelectHTML}

      <div class="score-board">
        <div class="score-pill">Skor X: <strong id="ttt-score-x">${scores.X}</strong></div>
        <div class="score-pill">Seri: <strong id="ttt-score-draw">${scores.draw}</strong></div>
        <div class="score-pill">Skor O: <strong id="ttt-score-o">${scores.O}</strong></div>
      </div>

      <p class="ttt-turn-indicator" id="ttt-turn-indicator">Giliran: <strong>${currentPlayer}</strong></p>

      <div class="ttt-board" id="ttt-board"></div>
    `;

    window.wrapWithDecorations(container, "xo", html);

    renderBoard();
    bindModeButtons();
    bindDifficultyButtons();
  }

  /**
   * Menggambar ulang sel-sel papan sesuai state `board`.
   */
  function renderBoard() {
    const boardEl = document.getElementById("ttt-board");
    boardEl.innerHTML = "";

    board.forEach((value, index) => {
      const cell = document.createElement("div");
      cell.className = "ttt-cell" + (value ? " filled" : "");
      cell.textContent = value ? value : "";
      cell.dataset.index = index;
      cell.addEventListener("click", () => handleCellClick(index));
      boardEl.appendChild(cell);
    });
  }

  function bindModeButtons() {
    document.querySelectorAll(".mode-btn[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.mode;
        resetBoardOnly();
        render();
      });
    });
  }

  function bindDifficultyButtons() {
    document.querySelectorAll(".mode-btn[data-difficulty]").forEach((btn) => {
      btn.addEventListener("click", () => {
        difficulty = btn.dataset.difficulty;
        resetBoardOnly();
        render();
      });
    });
  }

  /**
   * Menangani klik pada salah satu sel papan.
   */
  function handleCellClick(index) {
    if (gameOver || board[index]) return; // sel sudah terisi atau game selesai

    placeMark(index, currentPlayer);

    const winnerInfo = checkWinner();
    if (winnerInfo) {
      finishGame(winnerInfo);
      return;
    }

    if (board.every((cell) => cell !== null)) {
      finishGame({ winner: "draw" });
      return;
    }

    // Ganti giliran
    currentPlayer = currentPlayer === "X" ? "O" : "X";
    updateTurnIndicator();

    // Jika mode vs Computer dan sekarang giliran O (komputer), biarkan AI jalan
    if (mode === "pvc" && currentPlayer === "O" && !gameOver) {
      const boardEl = document.getElementById("ttt-board");
      if (boardEl) boardEl.style.pointerEvents = "none";
      setTimeout(() => {
        computerMove();
        const boardEl2 = document.getElementById("ttt-board");
        if (boardEl2) boardEl2.style.pointerEvents = "auto";
      }, 400);
    }
  }

  function placeMark(index, player) {
    board[index] = player;
    SFX.play("click");
    renderBoard();
  }

  function updateTurnIndicator() {
    const indicator = document.getElementById("ttt-turn-indicator");
    if (indicator) indicator.innerHTML = `Giliran: <strong>${currentPlayer}</strong>`;
  }

  /**
   * Mengecek apakah ada pemenang. Mengembalikan { winner, line } atau null.
   */
  function checkWinner() {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }
    return null;
  }

  /**
   * Menyelesaikan permainan: update skor, highlight garis menang,
   * lalu tampilkan popup modal (Restart & Home berdekatan).
   */
  function finishGame(result) {
    gameOver = true;

    if (result.winner === "draw") {
      scores.draw++;
      SFX.play("draw");
      window.showEndModal({
        icon: window.ICONS.draw,
        title: "Permainan Seri!",
        message: "Papan penuh tanpa ada pemenang. Coba lagi?",
        type: "draw",
      });
    } else {
      scores[result.winner]++;
      highlightWinLine(result.line);

      if (mode === "pvc") {
        const playerWon = result.winner === "X";
        SFX.play(playerWon ? "win" : "lose");
        window.showEndModal({
          icon: playerWon ? window.ICONS.trophy : window.ICONS.gameover,
          title: playerWon ? "Kamu Menang!" : "Komputer Menang!",
          message: playerWon
            ? "Kerja bagus! Kamu mengalahkan komputer."
            : "Belum beruntung kali ini. Coba lagi!",
          type: playerWon ? "win" : "lose",
        });
      } else {
        SFX.play("win");
        window.showEndModal({
          icon: window.ICONS.trophy,
          title: `Pemain ${result.winner} Menang!`,
          message: "Selamat! Main satu ronde lagi?",
          type: "win",
        });
      }
    }

    document.getElementById("ttt-score-x").textContent = scores.X;
    document.getElementById("ttt-score-o").textContent = scores.O;
    document.getElementById("ttt-score-draw").textContent = scores.draw;
  }

  function highlightWinLine(line) {
    const boardEl = document.getElementById("ttt-board");
    line.forEach((index) => {
      boardEl.children[index].classList.add("win-cell");
    });
  }

  /* ---------------------------------------------------------
     AI (MINIMAX + PELUANG "KESALAHAN" SESUAI LEVEL KESULITAN)
     Komputer selalu bermain sebagai "O", pemain sebagai "X".
     --------------------------------------------------------- */
  function computerMove() {
    if (gameOver) return;

    const mistakeChance = MISTAKE_CHANCE[difficulty] ?? MISTAKE_CHANCE.medium;
    let moveIndex;

    // Dengan peluang tertentu, komputer bermain acak (tidak optimal)
    // supaya pemain punya kesempatan menang sesuai level kesulitan.
    if (Math.random() < mistakeChance) {
      moveIndex = getRandomMove();
    } else {
      moveIndex = getBestMove();
    }

    if (moveIndex === -1) return;

    placeMark(moveIndex, "O");

    const winnerInfo = checkWinner();
    if (winnerInfo) {
      finishGame(winnerInfo);
      return;
    }

    if (board.every((cell) => cell !== null)) {
      finishGame({ winner: "draw" });
      return;
    }

    currentPlayer = "X";
    updateTurnIndicator();
  }

  function getRandomMove() {
    const emptyCells = board
      .map((val, idx) => (val === null ? idx : null))
      .filter((idx) => idx !== null);
    if (emptyCells.length === 0) return -1;
    return emptyCells[Math.floor(Math.random() * emptyCells.length)];
  }

  function getBestMove() {
    let bestScore = -Infinity;
    let move = -1;

    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = "O";
        const score = minimax(board, 0, false);
        board[i] = null;

        if (score > bestScore) {
          bestScore = score;
          move = i;
        }
      }
    }
    return move;
  }

  // Algoritma minimax klasik untuk Tic Tac Toe (ruang state kecil, cepat)
  function minimax(currentBoard, depth, isMaximizing) {
    const winnerInfo = checkWinnerForBoard(currentBoard);
    if (winnerInfo === "O") return 10 - depth;
    if (winnerInfo === "X") return depth - 10;
    if (currentBoard.every((c) => c !== null)) return 0;

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (currentBoard[i] === null) {
          currentBoard[i] = "O";
          best = Math.max(best, minimax(currentBoard, depth + 1, false));
          currentBoard[i] = null;
        }
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (currentBoard[i] === null) {
          currentBoard[i] = "X";
          best = Math.min(best, minimax(currentBoard, depth + 1, true));
          currentBoard[i] = null;
        }
      }
      return best;
    }
  }

  function checkWinnerForBoard(b) {
    for (const [a, b1, c] of WIN_LINES) {
      if (b[a] && b[a] === b[b1] && b[a] === b[c]) return b[a];
    }
    return null;
  }

  /* ---------------------------------------------------------
     RESET / RESTART
     --------------------------------------------------------- */
  function resetBoardOnly() {
    board = Array(9).fill(null);
    currentPlayer = "X";
    gameOver = false;
  }

  function restart() {
    window.closeEndModal();
    resetBoardOnly();
    render();
  }

  /* ---------------------------------------------------------
     LIFECYCLE (dipanggil oleh script.js)
     --------------------------------------------------------- */
  function init(containerEl) {
    container = containerEl;
    scores = { X: 0, O: 0, draw: 0 }; // reset skor tiap kali game dibuka dari menu
    resetBoardOnly();
    render();
  }

  function destroy() {
    window.closeEndModal();
    container = null;
  }

  // Daftarkan modul ini ke registry global
  window.Games = window.Games || {};
  window.Games.tictactoe = { init, restart, destroy };
})();
