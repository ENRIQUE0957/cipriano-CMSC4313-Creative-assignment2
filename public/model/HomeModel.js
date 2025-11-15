// model/HomeModel.js

export const marking = {
  X: 'X',
  O: 'O',
  U: 'U', // Unmarked
};

export const images = {
  X: '/images/X.png',
  O: '/images/O.png',
  U: '/images/U.png',
};

export const GameState = {
  INIT: 0,
  PLAYING: 1,
  DONE: 2,
};

export const GamePlayStrategy = {
  VS_HUMAN: 'vsHuman',
  VS_RANDOM: 'vsRandom',
  VS_AI: 'vsAI', // <-- new smart AI mode
};

export class HomeModel {
  constructor() {
    this.gameBoard = new Array(9).fill(marking.U);
    this.turn = marking.X;
    this.gameState = GameState.INIT;
    this.progressMessage = 'Click New Game to start';
    this.playStrategy = GamePlayStrategy.VS_HUMAN;
    this.winner = marking.U;
    this.moves = 0;
    this.winningLine = [];
  }

  // Called when New Game is clicked
  startNewGame() {
    this.gameBoard = new Array(9).fill(marking.U);
    this.turn = marking.X;
    this.gameState = GameState.PLAYING;
    this.progressMessage = `Player ${this.turn}'s turn`;
    this.winner = marking.U;
    this.moves = 0;
    this.winningLine = [];
  }
  

  isCellEmpty(index) {
    return this.gameBoard[index] === marking.U;
  }

  /**
   * Place mark at index if valid; update winner/draw.
   * Returns true if move applied.
   */
  applyMove(index, mark) {
    if (this.gameState !== GameState.PLAYING) return false;
    if (!this.isCellEmpty(index)) return false;

    this.gameBoard[index] = mark;
    this.moves += 1;

    const winner = this.checkWinner();
    if (winner !== marking.U) {
      this.setGameOver(winner);
    } else if (this.isBoardFull()) {
      this.setGameOver(marking.U); // draw
    }

    return true;
  }

  setGameOver(winner) {
    this.gameState = GameState.DONE;
    this.winner = winner;
    if (winner === marking.U) {
      this.progressMessage = 'Game over: Draw!';
    } else {
      this.progressMessage = `Game over: ${winner} wins!`;
    }
  }

  isBoardFull() {
    return this.gameBoard.every((c) => c !== marking.U);
  }

  /**
   * Sets this.winningLine when there is a winner.
   * Returns X, O, or U (no winner).
   */
  checkWinner() {
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];

    for (const [a, b, c] of lines) {
      const v = this.gameBoard[a];
      if (v !== marking.U && v === this.gameBoard[b] && v === this.gameBoard[c]) {
        this.winningLine = [a, b, c];
        return v;
      }
    }

    this.winningLine = [];
    return marking.U;
  }

  switchTurn() {
    this.turn = this.turn === marking.X ? marking.O : marking.X;
    if (this.gameState === GameState.PLAYING) {
      this.progressMessage = `Player ${this.turn}'s turn`;
    }
  }

  toFirestoreObject(email) {
    return {
      email: email,
      timestamp: Date.now(),
      winner: this.winner,
      moves: this.moves,
      gameStrategy: this.playStrategy,
    };
  }
}
