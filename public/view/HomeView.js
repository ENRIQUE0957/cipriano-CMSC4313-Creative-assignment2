// view/HomeView.js

import { AbstractView } from './AbstractView.js';
import { currentUser } from '../controller/firebase_auth.js';
import { images, GameState, marking } from '../model/HomeModel.js';

export class HomeView extends AbstractView {
  controller = null;

  constructor(controller) {
    super();
    this.controller = controller;
    this.controller.setView(this);
  }

  async onMount() {
    if (!currentUser) {
      this.parentElement.innerHTML = '<h1>Access Denied</h1>';
      return;
    }
    console.log('HomeView.onMount() called');
  }

  async updateView() {
    console.log('HomeView.updateView() called');
    const viewWrapper = document.createElement('div');
    const response = await fetch('/view/templates/home.html', {
      cache: 'no-store',
    });
    viewWrapper.innerHTML = await response.text();

    const model = this.controller.model;

    // message + current turn
    viewWrapper.querySelector('#message').innerText = model.progressMessage;
    viewWrapper.querySelector('#turn').src = images[model.turn];

    // radio buttons (game modes)
    const radioButtons = viewWrapper.querySelectorAll('input[type="radio"]');
    for (let i = 0; i < radioButtons.length; i++) {
      radioButtons[i].checked = radioButtons[i].value === model.playStrategy;
    }

    // game board images
    const boardImages = viewWrapper.querySelectorAll('table img');
    for (let i = 0; i < model.gameBoard.length; i++) {
      boardImages[i].src = images[model.gameBoard[i]];
      // reset animation class (in case of re-render)
      boardImages[i].classList.remove('winning-cell');
      const cell = boardImages[i].closest('td');
      if (cell) cell.classList.remove('winning-cell');
    }

    // Enable/disable clicks depending on game state
    switch (model.gameState) {
      case GameState.INIT:
      case GameState.DONE:
        for (const img of boardImages) {
          img.noClick = true;
        }
        radioButtons.forEach((radio) => (radio.disabled = false));
        viewWrapper.querySelector('#button-new-game').disabled = false;
        break;

      case GameState.PLAYING:
        for (let i = 0; i < model.gameBoard.length; i++) {
          boardImages[i].noClick = model.gameBoard[i] !== marking.U;
        }
        radioButtons.forEach((radio) => (radio.disabled = true));
        viewWrapper.querySelector('#button-new-game').disabled = false;
        break;
    }

    // Highlight winning line (creative feature)
    if (
      model.gameState === GameState.DONE &&
      model.winningLine &&
      model.winningLine.length === 3
    ) {
      for (const idx of model.winningLine) {
        const img = boardImages[idx];
        img.classList.add('winning-cell');
        const cell = img.closest('td');
        if (cell) cell.classList.add('winning-cell');
      }
    }

    return viewWrapper;
  }

  attachEvents() {
    // New game button
    document.getElementById('button-new-game').onclick =
      this.controller.onClickNewGameButton;

    // Board clicks
    const boardImages = document.querySelectorAll('table img');
    for (let i = 0; i < boardImages.length; i++) {
      if (boardImages[i].noClick) continue;
      boardImages[i].onclick = () => {
        this.controller.onClickBoardImage(i);
      };
    }

    // Radio buttons (game modes)
    const radioButtons = document.querySelectorAll('input[type="radio"]');
    for (let i = 0; i < radioButtons.length; i++) {
      radioButtons[i].onchange = (e) =>
        this.controller.onChangeGameStrategy(e);
      radioButtons[i].onclick = (e) =>
        this.controller.onChangeGameStrategy(e);
    }
  }

  async onLeave() {
    if (!currentUser) {
      this.parentElement.innerHTML = '<h1>Access Denied</h1>';
      return;
    }
    console.log('HomeView.onLeave() called');
  }
}
