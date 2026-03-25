import confetti from "canvas-confetti";
import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_KEY = "tic-tac-toe-token";
const avatarOptions = ["🐱", "🐼", "🦊", "🐸", "🐵", "🐯", "🐧", "🦄"];
const winningLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function getWinner(board) {
  for (const [a, b, c] of winningLines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line: [a, b, c] };
    }
  }

  return null;
}

async function apiRequest(path, options = {}) {
  const { headers, ...restOptions } = options;

  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(headers || {}),
    },
    ...restOptions,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || "Something went wrong.");
  }

  return payload;
}

function App() {
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem("tic-tac-toe-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  const [mode, setMode] = useState("login");
  const [authView, setAuthView] = useState("login");
  const [profileMode, setProfileMode] = useState("setup");
  const [authForm, setAuthForm] = useState({ email: "", password: "" });
  const [profileForm, setProfileForm] = useState({
    profileName: "",
    avatar: avatarOptions[0],
  });
  const [token, setToken] = useState(() => window.localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBooting, setIsBooting] = useState(true);
  const [isSavingHistory, setIsSavingHistory] = useState(false);
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [score, setScore] = useState({ X: 0, O: 0, draws: 0 });
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const celebratedWinnerRef = useRef("");
  const submittedResultRef = useRef("");
  const menuRef = useRef(null);

  const winner = getWinner(board);
  const isDraw = !winner && board.every(Boolean);
  const status = winner
    ? `Player ${winner.player} wins`
    : isDraw
      ? "It is a draw"
      : `Player ${isXNext ? "X" : "O"} turn`;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("tic-tac-toe-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setMode("login");
      setIsBooting(false);
      return;
    }

    let ignore = false;

    async function loadUser() {
      try {
        const data = await apiRequest("/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (ignore) {
          return;
        }

        setUser(data.user);
        setProfileForm({
          profileName: data.user.profileName || "",
          avatar: data.user.avatar || avatarOptions[0],
        });
        setMode(data.user.profileComplete ? "game" : "profile");
        setProfileMode(data.user.profileComplete ? "edit" : "setup");
      } catch {
        if (!ignore) {
          handleLogout();
        }
      } finally {
        if (!ignore) {
          setIsBooting(false);
        }
      }
    }

    loadUser();

    return () => {
      ignore = true;
    };
  }, [token]);

  useEffect(() => {
    if (!winner) {
      celebratedWinnerRef.current = "";
      return;
    }

    const winnerKey = `${winner.player}-${winner.line.join("-")}`;
    if (celebratedWinnerRef.current === winnerKey) {
      return;
    }

    celebratedWinnerRef.current = winnerKey;

    const burstDefaults = {
      particleCount: 120,
      spread: 82,
      startVelocity: 34,
      origin: { y: 0.65 },
    };

    confetti({ ...burstDefaults, origin: { x: 0.25, y: 0.65 } });
    confetti({ ...burstDefaults, origin: { x: 0.75, y: 0.65 } });
  }, [winner]);

  useEffect(() => {
    if (!token) {
      submittedResultRef.current = "";
      return;
    }

    const result = winner ? (winner.player === "X" ? "win" : "loss") : isDraw ? "draw" : "";
    const boardKey = board.join("");

    if (!result || submittedResultRef.current === boardKey) {
      return;
    }

    submittedResultRef.current = boardKey;
    setIsSavingHistory(true);

    async function saveResult() {
      try {
        const data = await apiRequest("/game/result", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ result }),
        });

        setUser(data.user);
      } catch {
        setError("Could not save match history.");
      } finally {
        setIsSavingHistory(false);
      }
    }

    saveResult();
  }, [board, isDraw, token, winner]);

  useEffect(() => {
    if (!feedback) {
      return undefined;
    }

    const timer = window.setTimeout(() => setFeedback(""), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!error) {
      return undefined;
    }

    const timer = window.setTimeout(() => setError(""), 3000);
    return () => window.clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!isMenuOpen) {
      return undefined;
    }

    function handlePointerDown(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        setIsHistoryOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    if (!isHistoryOpen) {
      return undefined;
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setIsHistoryOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isHistoryOpen]);

  function resetRound() {
    celebratedWinnerRef.current = "";
    submittedResultRef.current = "";
    setBoard(Array(9).fill(null));
    setIsXNext(true);
  }

  function resetMatch() {
    resetRound();
    setScore({ X: 0, O: 0, draws: 0 });
  }

  function toggleTheme() {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }

  function openProfileEditor() {
    setProfileMode("edit");
    setProfileForm({
      profileName: user?.profileName || "",
      avatar: user?.avatar || avatarOptions[0],
    });
    setIsMenuOpen(false);
    setMode("profile");
  }

  function closeProfileEditor() {
    setMode("game");
    setProfileMode("edit");
    setError("");
  }

  function handleAuthFieldChange(event) {
    const { name, value } = event.target;
    setAuthForm((current) => ({ ...current, [name]: value }));
  }

  function handleProfileFieldChange(event) {
    const { name, value } = event.target;
    setProfileForm((current) => ({ ...current, [name]: value }));
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();
    setError("");
    setFeedback("");
    setIsSubmitting(true);

    try {
      const endpoint = authView === "login" ? "/auth/login" : "/auth/register";
      const data = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(authForm),
      });

      window.localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      setProfileForm({
        profileName: data.user.profileName || "",
        avatar: data.user.avatar || avatarOptions[0],
      });
      setIsMenuOpen(false);
      setIsHistoryOpen(false);
      setProfileMode(data.user.profileComplete ? "edit" : "setup");
      setMode(data.user.profileComplete ? "game" : "profile");
      setFeedback(authView === "login" ? "Login successful." : "Account created.");
      setAuthForm((current) => ({ ...current, password: "" }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setError("");
    setFeedback("");
    setIsSubmitting(true);

    try {
      const data = await apiRequest("/auth/profile", {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(profileForm),
      });

      setUser(data.user);
      setMode("game");
      setProfileMode("edit");
      setIsMenuOpen(false);
      setIsHistoryOpen(false);
      setFeedback(profileMode === "setup" ? "Profile saved." : "Profile updated.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSquareClick(index) {
    if (board[index] || winner) {
      return;
    }

    const nextBoard = [...board];
    nextBoard[index] = isXNext ? "X" : "O";

    const result = getWinner(nextBoard);
    const filledBoard = nextBoard.every(Boolean);

    setBoard(nextBoard);
    setIsXNext((current) => !current);

    if (result) {
      setScore((current) => ({
        ...current,
        [result.player]: current[result.player] + 1,
      }));
      return;
    }

    if (filledBoard) {
      setScore((current) => ({
        ...current,
        draws: current.draws + 1,
      }));
    }
  }

  function handleLogout() {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setUser(null);
    setMode("login");
    setAuthView("login");
    setFeedback("You have been logged out.");
    setError("");
    setBoard(Array(9).fill(null));
    setIsXNext(true);
    setScore({ X: 0, O: 0, draws: 0 });
    setIsMenuOpen(false);
    setIsHistoryOpen(false);
    setProfileMode("setup");
    setProfileForm({ profileName: "", avatar: avatarOptions[0] });
    setAuthForm((current) => ({ email: current.email, password: "" }));
  }

  function renderAuth() {
    return (
      <section className="panel auth-panel">
        <div className="panel-copy">
          <p className="eyebrow">Welcome</p>
          <h1>Play Tic-Tac-Toe</h1>
          <p className="lead">
            Create an account or log in first. Your user data is stored by the Node server in a
            local JSON database.
          </p>
        </div>

        <div className="auth-switcher" role="tablist" aria-label="Authentication screens">
          <button
            type="button"
            className={`segment ${authView === "login" ? "active" : ""}`}
            onClick={() => setAuthView("login")}
          >
            Login
          </button>
          <button
            type="button"
            className={`segment ${authView === "register" ? "active" : ""}`}
            onClick={() => setAuthView("register")}
          >
            Sign up
          </button>
        </div>

        <form className="form" onSubmit={handleAuthSubmit}>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              value={authForm.email}
              onChange={handleAuthFieldChange}
              placeholder="you@example.com"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              value={authForm.password}
              onChange={handleAuthFieldChange}
              placeholder="Minimum 4 characters"
              minLength={4}
              required
            />
          </label>

          <button type="submit" className="action-button primary submit-button" disabled={isSubmitting}>
            {isSubmitting ? "Please wait..." : authView === "login" ? "Login" : "Create account"}
          </button>
        </form>
      </section>
    );
  }

  function renderProfileSetup() {
    const isEditMode = profileMode === "edit";

    return (
      <section className="panel profile-panel">
        <div className="panel-copy">
          <p className="eyebrow">{isEditMode ? "Profile Details" : "Create Profile"}</p>
          <h1>{isEditMode ? "Update your player card" : "Set up your player card"}</h1>
          <p className="lead">
            {isEditMode
              ? "Change your display name or avatar any time from the menu."
              : "Choose a display name and an avatar before entering the game."}
          </p>
        </div>

        <form className="form" onSubmit={handleProfileSubmit}>
          <label className="field">
            <span>Name</span>
            <input
              type="text"
              name="profileName"
              value={profileForm.profileName}
              onChange={handleProfileFieldChange}
              placeholder="Enter your display name"
              maxLength={24}
              required
            />
          </label>

          <div className="field">
            <span>Choose an avatar</span>
            <div className="avatar-grid">
              {avatarOptions.map((avatar) => (
                <button
                  key={avatar}
                  type="button"
                  className={`avatar-option ${profileForm.avatar === avatar ? "selected" : ""}`}
                  onClick={() => setProfileForm((current) => ({ ...current, avatar }))}
                  aria-label={`Select avatar ${avatar}`}
                >
                  {avatar}
                </button>
              ))}
            </div>
          </div>

          <div className="actions profile-actions">
            <button type="submit" className="action-button primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : isEditMode ? "Update Profile" : "Save profile"}
            </button>
            {isEditMode ? (
              <button type="button" className="action-button secondary" onClick={closeProfileEditor}>
                Back to Game
              </button>
            ) : null}
          </div>
        </form>
      </section>
    );
  }

  function renderHistoryModal() {
    return (
      <div className="modal-overlay" onClick={() => setIsHistoryOpen(false)}>
        <section className="modal-card history-modal" onClick={(event) => event.stopPropagation()}>
          <div className="modal-header">
            <div>
              <p className="eyebrow">All-Time History</p>
              <h2>Your record</h2>
            </div>
            <button type="button" className="modal-close" onClick={() => setIsHistoryOpen(false)}>
              Close
            </button>
          </div>

          <div className="history-summary">
            <div className="history-stat">
              <span>Wins</span>
              <strong>{user?.history?.wins ?? 0}</strong>
            </div>
            <div className="history-stat">
              <span>Losses</span>
              <strong>{user?.history?.losses ?? 0}</strong>
            </div>
            <div className="history-stat">
              <span>Draws</span>
              <strong>{user?.history?.draws ?? 0}</strong>
            </div>
          </div>

          <div className="history-list">
            {user?.history?.matches?.length ? (
              user.history.matches.map((match) => (
                <div key={match.playedAt} className="history-item">
                  <div>
                    <strong className={`history-result ${match.result}`}>{match.result}</strong>
                    <p>{new Date(match.playedAt).toLocaleString()}</p>
                  </div>
                  <span className="history-badge">{match.result}</span>
                </div>
              ))
            ) : (
              <p className="history-empty">No completed matches yet.</p>
            )}
          </div>
        </section>
      </div>
    );
  }

  function renderGame() {
    return (
      <section className="panel game-panel">
        <div className="game-header">
          <div className="player-card">
            <div className="player-avatar">{user?.avatar || "🙂"}</div>
            <div>
              <p className="eyebrow">Ready to play</p>
              <h1>{user?.profileName || "Player"}</h1>
              <p className="subtle-text">{user?.email}</p>
            </div>
          </div>

          <div className="menu-shell" ref={menuRef}>
            <button
              type="button"
              className="hamburger-button"
              aria-label="Open navigation menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((current) => !current)}
            >
              <span />
              <span />
              <span />
            </button>

            {isMenuOpen ? (
              <div className="hamburger-menu">
                <button type="button" className="menu-profile-button" onClick={openProfileEditor}>
                  <div className="menu-profile">
                    <div className="menu-avatar">{user?.avatar || "🙂"}</div>
                    <div>
                      <strong>{user?.profileName || "Player"}</strong>
                      <p>{user?.email}</p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  className="menu-link"
                  onClick={() => {
                    setIsHistoryOpen(true);
                    setIsMenuOpen(false);
                  }}
                >
                  <span>History</span>
                  <small>Wins, losses and draws</small>
                </button>

                <button type="button" className="menu-link" onClick={openProfileEditor}>
                  <span>Profile Details</span>
                  <small>Edit your name and avatar</small>
                </button>

                <button type="button" className="menu-link" onClick={toggleTheme}>
                  <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                  <small>Current theme: {theme}</small>
                </button>

                <button type="button" className="menu-link danger" onClick={handleLogout}>
                  <span>Logout</span>
                  <small>End this session</small>
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="status-row">
          <p className="status">{status}</p>
          <span className="saving-indicator">{isSavingHistory ? "Saving history..." : "History synced"}</span>
        </div>

        <div className="scoreboard-header">
          <p className="eyebrow">Current Session</p>
          <button type="button" className="link-button" onClick={() => setIsHistoryOpen(true)}>
            View all-time history
          </button>
        </div>

        <div className="scoreboard" aria-label="Current session score">
          <div className="score-pill">
            <span className="score-label">Player X</span>
            <strong>{score.X}</strong>
          </div>
          <div className="score-pill">
            <span className="score-label">Draws</span>
            <strong>{score.draws}</strong>
          </div>
          <div className="score-pill">
            <span className="score-label">Player O</span>
            <strong>{score.O}</strong>
          </div>
        </div>

        <div className="board" role="grid" aria-label="Tic tac toe board">
          {board.map((value, index) => {
            const isWinningSquare = winner?.line.includes(index);

            return (
              <button
                key={index}
                type="button"
                className={`square ${isWinningSquare ? "winning" : ""}`}
                onClick={() => handleSquareClick(index)}
                aria-label={`Square ${index + 1}${value ? `, ${value}` : ""}`}
              >
                {value}
              </button>
            );
          })}
        </div>

        <div className="actions">
          <button type="button" className="action-button primary" onClick={resetRound}>
            New Round
          </button>
          <button type="button" className="action-button secondary" onClick={resetMatch}>
            Reset Session Score
          </button>
        </div>
      </section>
    );
  }

  return (
    <main className="game-shell">
      <div className="shell-topbar">
        <div className="brand-mark">XO</div>
        {mode !== "game" ? (
          <button type="button" className="theme-toggle" onClick={toggleTheme}>
            <span className="theme-icon" aria-hidden="true">
              {theme === "dark" ? "☀️" : "🌙"}
            </span>
            <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>
        ) : null}
      </div>

      {feedback ? <p className="banner success">{feedback}</p> : null}
      {error ? <p className="banner error">{error}</p> : null}

      {isBooting ? (
        <section className="panel loading-panel">
          <p className="eyebrow">Loading</p>
          <h1>Preparing your game</h1>
        </section>
      ) : null}

      {!isBooting && mode === "login" ? renderAuth() : null}
      {!isBooting && mode === "profile" ? renderProfileSetup() : null}
      {!isBooting && mode === "game" ? renderGame() : null}
      {!isBooting && isHistoryOpen ? renderHistoryModal() : null}
    </main>
  );
}

export default App;
