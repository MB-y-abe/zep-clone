const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = 3000;

// MIMEタイプ
const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

// 静的ファイル配信
const server = http.createServer((req, res) => {
  let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url);
  const ext = path.extname(filePath);
  const contentType = MIME[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

// WebSocketサーバー
const wss = new WebSocketServer({ server });

// プレイヤー名のプリセット
const NAMES = [
  'タヌキ', 'キツネ', 'ウサギ', 'パンダ', 'ネコ',
  'イヌ', 'トリ', 'クマ', 'サル', 'リス',
  'ペンギン', 'コアラ', 'ハムスター', 'カワウソ', 'フクロウ',
  'シカ', 'ヒツジ', 'アヒル', 'カメ', 'イルカ',
];

// アバター色のプリセット
const COLORS = [
  '#4a90d9', '#d94a4a', '#4ad98a', '#d9c04a', '#9a4ad9',
  '#d9764a', '#4ad9d9', '#d94a90', '#7ad94a', '#4a5ad9',
];

// 接続中のプレイヤー
const players = new Map();
let nextId = 1;

function broadcast(data, excludeWs) {
  const msg = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client !== excludeWs && client.readyState === 1) {
      client.send(msg);
    }
  });
}

wss.on('connection', (ws) => {
  const id = nextId++;
  const name = NAMES[Math.floor(Math.random() * NAMES.length)];
  const color = COLORS[id % COLORS.length];

  const playerData = {
    id,
    name,
    color,
    x: 10 * 32, // spawnX * TILE_SIZE
    y: 7 * 32,  // spawnY * TILE_SIZE
    direction: 0,
    moving: false,
    animFrame: 0,
  };

  players.set(id, { ws, data: playerData });

  // 自分のID・名前・色を通知
  ws.send(JSON.stringify({
    type: 'init',
    id,
    name,
    color,
    players: Array.from(players.values())
      .filter((p) => p.data.id !== id)
      .map((p) => p.data),
  }));

  // 他のプレイヤーに参加を通知
  broadcast({ type: 'player_join', player: playerData }, ws);

  console.log(`[JOIN] ${name} (id:${id})`);

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    switch (msg.type) {
      case 'move': {
        const p = players.get(id);
        if (!p) break;
        p.data.x = msg.x;
        p.data.y = msg.y;
        p.data.direction = msg.direction;
        p.data.moving = msg.moving;
        p.data.animFrame = msg.animFrame;
        broadcast({
          type: 'player_move',
          id,
          x: msg.x,
          y: msg.y,
          direction: msg.direction,
          moving: msg.moving,
          animFrame: msg.animFrame,
        }, ws);
        break;
      }
      case 'chat': {
        const p = players.get(id);
        if (!p) break;
        const text = String(msg.text).slice(0, 200); // 最大200文字
        broadcast({ type: 'chat', id, name: p.data.name, text }, null);
        break;
      }
    }
  });

  ws.on('close', () => {
    const p = players.get(id);
    if (p) {
      console.log(`[LEAVE] ${p.data.name} (id:${id})`);
    }
    players.delete(id);
    broadcast({ type: 'player_leave', id });
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
