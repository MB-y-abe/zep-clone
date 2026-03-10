// ネットワーク管理
class Network {
  constructor() {
    this.ws = null;
    this.myId = null;
    this.myName = '';
    this.myColor = '';
    this.remotePlayers = new Map(); // id -> PlayerData
    this.chatMessages = [];
    this.maxChatMessages = 50;
    this.onChat = null; // チャット受信コールバック
    this.connected = false;
    this.sendTimer = 0;
    this.sendInterval = 1 / 20; // 20Hz で送信
  }

  connect() {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.ws = new WebSocket(`${protocol}//${location.host}`);

    this.ws.onopen = () => {
      this.connected = true;
      console.log('Connected to server');
    };

    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      this.handleMessage(msg);
    };

    this.ws.onclose = () => {
      this.connected = false;
      console.log('Disconnected from server');
      // 3秒後に再接続
      setTimeout(() => this.connect(), 3000);
    };
  }

  handleMessage(msg) {
    switch (msg.type) {
      case 'init':
        this.myId = msg.id;
        this.myName = msg.name;
        this.myColor = msg.color;
        // 既存プレイヤーを追加
        msg.players.forEach((p) => {
          this.remotePlayers.set(p.id, {
            x: p.x, y: p.y,
            targetX: p.x, targetY: p.y,
            direction: p.direction,
            moving: p.moving,
            animFrame: p.animFrame,
            name: p.name,
            color: p.color,
          });
        });
        break;

      case 'player_join':
        this.remotePlayers.set(msg.player.id, {
          x: msg.player.x, y: msg.player.y,
          targetX: msg.player.x, targetY: msg.player.y,
          direction: msg.player.direction,
          moving: false,
          animFrame: 0,
          name: msg.player.name,
          color: msg.player.color,
        });
        this.addChatMessage('system', '', `${msg.player.name} が参加しました`);
        break;

      case 'player_move': {
        const p = this.remotePlayers.get(msg.id);
        if (p) {
          p.targetX = msg.x;
          p.targetY = msg.y;
          p.direction = msg.direction;
          p.moving = msg.moving;
          p.animFrame = msg.animFrame;
        }
        break;
      }

      case 'player_leave': {
        const p = this.remotePlayers.get(msg.id);
        if (p) {
          this.addChatMessage('system', '', `${p.name} が退出しました`);
        }
        this.remotePlayers.delete(msg.id);
        break;
      }

      case 'chat':
        this.addChatMessage('chat', msg.name, msg.text);
        break;
    }
  }

  addChatMessage(type, name, text) {
    this.chatMessages.push({ type, name, text, time: Date.now() });
    if (this.chatMessages.length > this.maxChatMessages) {
      this.chatMessages.shift();
    }
    if (this.onChat) this.onChat();
  }

  sendMove(player, dt) {
    if (!this.connected) return;
    this.sendTimer += dt;
    if (this.sendTimer < this.sendInterval) return;
    this.sendTimer = 0;

    this.ws.send(JSON.stringify({
      type: 'move',
      x: Math.round(player.x),
      y: Math.round(player.y),
      direction: player.direction,
      moving: player.moving,
      animFrame: player.animFrame,
    }));
  }

  sendChat(text) {
    if (!this.connected || !text.trim()) return;
    this.ws.send(JSON.stringify({ type: 'chat', text: text.trim() }));
  }

  // リモートプレイヤーの位置を補間
  updateRemotePlayers(dt) {
    const lerpSpeed = 10;
    this.remotePlayers.forEach((p) => {
      p.x += (p.targetX - p.x) * lerpSpeed * dt;
      p.y += (p.targetY - p.y) * lerpSpeed * dt;
    });
  }
}
