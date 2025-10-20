import { useRef, useState, useEffect, useCallback } from "react";
import axios from "axios";

// Helper function can stay outside the component
function findAllPositions(word, letter) {
  const positions = [];
  if (!word) return positions; // Guard against null/empty word
  let currentIndex = word.indexOf(letter);
  while (currentIndex !== -1) {
    positions.push(currentIndex);
    currentIndex = word.indexOf(letter, currentIndex + 1);
  }
  return positions;
}

// Component to hold all the CSS styles
const GameStyles = () => (
  <style>{`
    /* General Body and App Styling */
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
        'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
        sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      background-color: #1a1a1a; /* Dark background */
      color: #e0e0e0;
    }

    .app-background {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      text-align: center;
    }

    /* Game Container */
    .game-container {
      background-color: #242424;
      padding: 2rem 3rem;
      border-radius: 16px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
      transition: all 0.3s ease;
    }

    h1 {
      color: #ffffff;
      margin-bottom: 2rem;
      font-size: 2.5rem;
      letter-spacing: 2px;
    }

    /* Input boxes container */
    .input-container {
      display: flex;
      justify-content: center;
      gap: 10px;
      margin-bottom: 2rem;
    }

    /* Individual PIN Box */
    .pin-box {
      width: 60px;
      height: 60px;
      font-size: 2rem;
      font-weight: bold;
      text-align: center;
      background-color: #333;
      color: #fff;
      border: 2px solid #555;
      border-radius: 8px;
      outline: none;
      transition: all 0.2s ease-in-out;
      caret-color: #61dafb; /* React blue caret */
      text-transform: uppercase;
    }

    .pin-box:focus {
      border-color: #61dafb; /* Highlight color on focus */
      box-shadow: 0 0 15px rgba(97, 218, 251, 0.5);
    }

    .pin-box:disabled {
      background-color: #2a2a2a;
      color: #666;
      cursor: not-allowed;
    }

    /* Game Status Styling */
    .status-message {
      font-size: 1.2rem;
      height: 30px; /* Reserve space to prevent layout shift */
      margin-bottom: 1.5rem;
      font-weight: 500;
      transition: color 0.3s ease;
    }

    .game-container.won .status-message {
      color: #4caf50; /* Green for win */
    }
    .game-container.won .pin-box {
      border-color: #4caf50;
      animation: bounce 0.5s ease;
    }

    .game-container.lost .status-message {
      color: #f44336; /* Red for loss */
    }
    .game-container.lost .pin-box {
      border-color: #f44336;
      animation: shake 0.5s ease;
    }

    /* Restart Button */
    .restart-button {
      background-color: #61dafb;
      color: #1a1a1a;
      border: none;
      border-radius: 8px;
      padding: 12px 24px;
      font-size: 1rem;
      font-weight: bold;
      cursor: pointer;
      transition: all 0.2s ease;
      text-transform: uppercase;
    }

    .restart-button:hover {
      background-color: #fff;
      transform: translateY(-2px);
      box-shadow: 0 4px 10px rgba(97, 218, 251, 0.3);
    }

    /* Animations */
    @keyframes bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
    }

    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-5px); }
      75% { transform: translateX(5px); }
    }

    /* Responsive Design */
    @media (max-width: 600px) {
      .game-container {
        padding: 1.5rem;
      }
      h1 {
        font-size: 2rem;
      }
      .pin-box {
        width: 45px;
        height: 45px;
        font-size: 1.5rem;
      }
      .input-container {
        gap: 8px;
      }
    }
  `}</style>
);

const Input = () => {
  const [word, setWord] = useState('');
  const [loading, setLoading] = useState(true);
  const [life, setLife] = useState(3);
  const [won, setWon] = useState(false);
  const length = 5; // The length of the word to fetch
  const [input, setInput] = useState(new Array(length).fill(''));
  const Iref = useRef([]);

  const fetchWord = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get(`https://random-word-api.herokuapp.com/word?length=${length}`);
      const fetchedWord = response.data[0];
      if (fetchedWord && fetchedWord.length === length) {
          setWord(fetchedWord);
          console.log("New Word:", fetchedWord);
      } else {
        // Fallback if API fails or returns wrong length
        console.error("API returned invalid word, using fallback.");
        setWord("react"); 
      }
    } catch (error) {
      console.error("Error fetching word:", error);
      setWord("error"); // Fallback word
    } finally {
      setLoading(false);
      Iref.current[0]?.focus();
    }
  }, []);

  // Initial word fetch on component mount
  useEffect(() => {
    fetchWord();
  }, [fetchWord]);

  // All game logic is in this single onKeyDown handler
  const handleKeyDown = (e, index) => {
    if (life === 0 || won || loading) return;

    const keypressed = e.key;

    if (keypressed === 'Backspace') {
      const newinput = [...input];
      newinput[index] = '';
      setInput(newinput);
      if (index > 0) {
        Iref.current[index - 1]?.focus();
      }
      return;
    }

    if (keypressed.length > 1 || !/^[a-zA-Z]$/.test(keypressed)) {
      return; // Ignores "Shift", "Enter", "Tab", etc.
    }

    if (word.includes(keypressed)) {
      const newinput = [...input];
      const pos = findAllPositions(word, keypressed);
      for (const p of pos) {
        newinput[p] = keypressed;
      }
      setInput(newinput);

      // Check for a win *after* state has been updated
      if (newinput.join('') === word) {
        setWon(true);
        return;
      }

      // Smart focus logic
      let nextFocusIndex = -1;
      for (let i = index + 1; i < newinput.length; i++) {
        if (newinput[i] === '') {
          nextFocusIndex = i;
          break;
        }
      }
      if (nextFocusIndex === -1) {
        for (let i = 0; i < index; i++) {
          if (newinput[i] === '') {
            nextFocusIndex = i;
            break;
          }
        }
      }
      if (nextFocusIndex !== -1) {
        Iref.current[nextFocusIndex]?.focus();
      }

    } else {
      alert("Wrong guess, life loss");
      setLife(prevLife => {
        const newLife = prevLife - 1;
        if (newLife === 0) {
          alert("Game over! The word was: " + word.toUpperCase());
        }
        return newLife;
      });
    }
  };

  const handleRestart = () => {
    setInput(new Array(length).fill(''));
    setLife(3);
    setWon(false);
    fetchWord(); // Get a new word
  };
  
  // Determine the game status for styling and messages
  const getGameStatus = () => {
      if (won) return { message: "You Won!", className: 'won' };
      if (life === 0) return { message: `Game Over! Word was: ${word.toUpperCase()}`, className: 'lost'};
      return { message: `Lives Left: ${life}`, className: ''};
  }
  
  const gameStatus = getGameStatus();

  return (
    <div className={`game-container ${gameStatus.className}`}>
      <h1>Word Guess</h1>
      {loading ? <div className="status-message">Loading Word...</div> : (
        <>
          <div className='input-container'>
            {input.map((value, index) => (
              <input
                key={index}
                ref={(el) => (Iref.current[index] = el)}
                type="text"
                maxLength="1"
                value={value}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className="pin-box"
                disabled={life === 0 || won}
              />
            ))}
          </div>
          <div className="status-message">{gameStatus.message}</div>
          <button onClick={handleRestart} className="restart-button">Restart Game</button>
        </>
      )}
    </div>
  );
};

export default function App() {
  return (
    <>
      <GameStyles />
      <div className="app-background">
        <Input />
      </div>
    </>
  );
}

