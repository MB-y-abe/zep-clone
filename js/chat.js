// チャットUI管理（隠しinput要素でIME対応）
class ChatUI {
  constructor(network) {
    this.network = network;
    this.visible = true;
    this.inputActive = false;
    this.inputText = '';

    // チャットエリアの設定
    this.x = 8;
    this.y = 0;
    this.width = 300;
    this.height = 180;
    this.inputHeight = 28;
    this.lineHeight = 16;

    // 隠しinput要素を作成（IME対応）
    this.inputEl = document.createElement('input');
    this.inputEl.type = 'text';
    this.inputEl.maxLength = 200;
    this.inputEl.style.cssText =
      'position:fixed; left:-9999px; top:-9999px; opacity:0; width:1px; height:1px;';
    document.body.appendChild(this.inputEl);

    this.composing = false; // IME変換中フラグ

    this.setupInput();
  }

  setupInput() {
    // IME変換開始
    this.inputEl.addEventListener('compositionstart', () => {
      this.composing = true;
    });

    // IME変換終了
    this.inputEl.addEventListener('compositionend', () => {
      this.composing = false;
      this.inputText = this.inputEl.value;
    });

    // 入力値の同期
    this.inputEl.addEventListener('input', () => {
      if (!this.composing) {
        this.inputText = this.inputEl.value;
      }
    });

    // Enterで送信、Escapeでキャンセル
    this.inputEl.addEventListener('keydown', (e) => {
      if (e.code === 'Enter' && !this.composing) {
        e.preventDefault();
        if (this.inputText.trim()) {
          this.network.sendChat(this.inputText);
        }
        this.deactivate();
        return;
      }
      if (e.code === 'Escape') {
        e.preventDefault();
        this.deactivate();
      }
    });

    // フォーカスが外れたら非アクティブに
    this.inputEl.addEventListener('blur', () => {
      // 少し遅延させてクリックによる再アクティベーションを許可
      setTimeout(() => {
        if (document.activeElement !== this.inputEl) {
          this.inputActive = false;
          this.inputText = '';
          this.inputEl.value = '';
        }
      }, 100);
    });

    // グローバルなEnterキーでチャット開始
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Enter' && !this.inputActive) {
        e.preventDefault();
        this.activate();
      }
    });
  }

  activate() {
    this.inputActive = true;
    this.inputText = '';
    this.inputEl.value = '';
    this.inputEl.focus();
  }

  deactivate() {
    this.inputActive = false;
    this.inputText = '';
    this.inputEl.value = '';
    this.inputEl.blur();
  }

  isInputActive() {
    return this.inputActive;
  }

  draw(ctx, canvasHeight) {
    this.y = canvasHeight - this.height - 40;

    // IME変換中のテキストも反映
    if (this.inputActive) {
      this.inputText = this.inputEl.value;
    }

    // チャット背景
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(this.x, this.y, this.width, this.height);

    // メッセージ描画
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.x, this.y, this.width, this.height - this.inputHeight);
    ctx.clip();

    const messages = this.network.chatMessages;
    const maxVisible = Math.floor((this.height - this.inputHeight) / this.lineHeight);
    const start = Math.max(0, messages.length - maxVisible);

    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';

    for (let i = start; i < messages.length; i++) {
      const msg = messages[i];
      const drawY = this.y + (i - start + 1) * this.lineHeight;

      if (msg.type === 'system') {
        ctx.fillStyle = '#aaa';
        ctx.fillText(`* ${msg.text}`, this.x + 8, drawY);
      } else {
        ctx.fillStyle = '#8cf';
        ctx.fillText(`${msg.name}:`, this.x + 8, drawY);
        const nameWidth = ctx.measureText(`${msg.name}: `).width;
        ctx.fillStyle = '#fff';
        ctx.fillText(msg.text, this.x + 8 + nameWidth, drawY);
      }
    }
    ctx.restore();

    // 入力エリア
    const iy = this.y + this.height - this.inputHeight;
    ctx.fillStyle = this.inputActive ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(this.x, iy, this.width, this.inputHeight);

    ctx.strokeStyle = this.inputActive ? '#8cf' : '#555';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.x, iy, this.width, this.inputHeight);

    ctx.fillStyle = this.inputActive ? '#fff' : '#888';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';

    if (this.inputActive) {
      const cursor = this.inputText + (Date.now() % 1000 < 500 ? '|' : '');
      ctx.fillText(cursor, this.x + 8, iy + 18);
    } else {
      ctx.fillText('Enter でチャット', this.x + 8, iy + 18);
    }
  }
}
