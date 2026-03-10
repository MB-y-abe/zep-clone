// 入力管理
class InputManager {
  constructor() {
    this.keys = {};
    this.chatUI = null; // ChatUIへの参照（後からセット）

    window.addEventListener('keydown', (e) => {
      // チャット入力中はキー記録しない
      if (this.chatUI && this.chatUI.isInputActive()) return;

      this.keys[e.code] = true;
      // 矢印キーのスクロール防止
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // タブ切り替え時にキー状態をリセット
    window.addEventListener('blur', () => {
      this.keys = {};
    });
  }

  isDown(code) {
    return this.keys[code] === true;
  }
}
