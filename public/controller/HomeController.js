// controller/HomeController.js

import {
  GameState,
  HomeModel,
  marking,
  GamePlayStrategy,
} from '../model/HomeModel.js';
import { startSpinner, stopSpinner } from '../view/util.js';
import { addPlayRecord } from './firebase_controller.js';
import { currentUser } from './firebase_auth.js';

export const glHomeModel = new HomeModel();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class HomeController {
  model = null;
  view = null;

  constructor() {
    this.model = glHomeModel;
  }

  setView(view) {
    this.view = view;
  }

  /**
   * New Game button
   */
  
  onClickNewGameButton = async () => {
    this.model.startNewGame(); // <-- uses your startNewGame()
    if (this.view) {
      await this.view.render();
    }
  };

  /**
   * Board click (index 0..8)
   */
  onClickBoardImage = async (index) => {
    // If game already over, ignore clicks
    if (this.model.gameState === GameState.DONE) {
      return;
    }

    // If we are in INIT state and the user clicks a cell first,
    // treat that as starting a new game.
    if (this.model.gameState === GameState.INIT) {
      this.model.startNewGame();
    }

    const humanMark = marking.X;
    const computerMark = marking.O;

    // Human move
    if (!this.model.isCellEmpty(index)) {
      return;
    }

    this.model.applyMove(index, this.model.turn);

    // Did this move finish the game?
    if (this.model.gameState === GameState.DONE) {
      await this.#finishGameAndSave();
      return;
    }

    // Switch turn
    this.model.switchTurn();

    // Check if we are in a computer mode and it's the computer's turn
    const isComputerMode =
      this.model.playStrategy === GamePlayStrategy.VS_RANDOM ||
      this.model.playStrategy === GamePlayStrategy.VS_AI;

    if (
      isComputerMode &&
      this.model.turn === computerMark &&
      this.model.gameState === GameState.PLAYING
    ) {
      await sleep(300); // small delay to make it visible

      if (this.model.playStrategy === GamePlayStrategy.VS_RANDOM) {
        this.#makeRandomMove(computerMark);
      } else {
        this.#makeSmartMove(computerMark, humanMark);
      }

      if (this.model.gameState === GameState.DONE) {
        await this.#finishGameAndSave();
        return;
      }

      // Switch back to human
      this.model.switchTurn();
    }

    if (this.view) {
      await this.view.render();
    }
  };

  /**
   * Radio button: change game strategy
   */
  onChangeGameStrategy = (e) => {
    this.model.playStrategy = e.target.value;
    // reset to ready state for the new strategy
    this.model.gameState = GameState.INIT;
    this.model.progressMessage = 'Click New Game to start';
    this.model.winner = marking.U;
    this.model.moves = 0;
    this.model.winningLine = [];

    if (this.view) {
      this.view.render();
    }
  };

  /**
   * Computer: random move
   */
  #makeRandomMove(computerMark) {
    const empties = [];
    for (let i = 0; i < this.model.gameBoard.length; i++) {
      if (this.model.isCellEmpty(i)) {
        empties.push(i);
      }
    }
    if (empties.length === 0) return;
    const idx = empties[Math.floor(Math.random() * empties.length)];
    this.model.applyMove(idx, computerMark);
  }

  /**
   * Smart AI:
   * 1. If AI can win now, do it.
   * 2. Else, if human can win next, block it.
   * 3. Else, take center.
   * 4. Else, take a corner.
   * 5. Else, random.
   */
  #makeSmartMove(computerMark, humanMark) {
    const board = this.model.gameBoard;

    const emptyIndices = () => {
      const res = [];
      for (let i = 0; i < board.length; i++) {
        if (board[i] === marking.U) res.push(i);
      }
      return res;
    };

    const wouldWin = (idx, mark) => {
      const old = board[idx];
      board[idx] = mark;
      const tmpWinner = this.model.checkWinner();
      board[idx] = old;
      return tmpWinner === mark;
    };

    // 1. Winning move for AI
    for (const i of emptyIndices()) {
      if (wouldWin(i, computerMark)) {
        this.model.applyMove(i, computerMark);
        return;
      }
    }

    // 2. Block human's winning move
    for (const i of emptyIndices()) {
      if (wouldWin(i, humanMark)) {
        this.model.applyMove(i, computerMark);
        return;
      }
    }

    // 3. Center
    if (board[4] === marking.U) {
      this.model.applyMove(4, computerMark);
      return;
    }

    // 4. Corner
    const corners = [0, 2, 6, 8].filter((i) => board[i] === marking.U);
    if (corners.length > 0) {
      const idx = corners[Math.floor(Math.random() * corners.length)];
      this.model.applyMove(idx, computerMark);
      return;
    }

    // 5. Fallback: random
    this.#makeRandomMove(computerMark);
  }

  /**
   * After the game ends, save to Firestore
   */
  async #finishGameAndSave() {
    if (currentUser) {
      startSpinner();
      try {
        const record = this.model.toFirestoreObject(currentUser.email);
        await addPlayRecord(record);
        stopSpinner();
      } catch (e) {
        stopSpinner();
        console.error('Error saving game record:', e);
        alert('Error saving game record: ' + e);
      }
    }

    if (this.view) {
      await this.view.render();
    }
  }
}

