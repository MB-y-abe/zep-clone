// メインゲームループ
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  canvas.width = CONFIG.CANVAS_WIDTH;
  canvas.height = CONFIG.CANVAS_HEIGHT;

  const input = new InputManager();
  const player = new Player(MAP_DATA.spawnX, MAP_DATA.spawnY);
  const camera = new Camera(CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
  const network = new Network();
  const chatUI = new ChatUI(network);
  input.chatUI = chatUI; // チャット入力中は移動キーを無効化

  // サーバーに接続
  network.connect();

  // サーバーから初期化情報を受けたらプレイヤーに反映
  const waitInit = setInterval(() => {
    if (network.myId) {
      player.name = network.myName;
      player.color = network.myColor;
      clearInterval(waitInit);
    }
  }, 100);

  // カメラを初期位置に即座にセット
  camera.x = player.x + player.width / 2 - camera.width / 2;
  camera.y = player.y + player.height / 2 - camera.height / 2;

  let lastTime = 0;

  // マップの地面レイヤーを描画
  function drawFloorLayer() {
    const ts = CONFIG.TILE_SIZE;
    const startCol = Math.max(0, Math.floor(camera.x / ts));
    const endCol = Math.min(MAP_DATA.width - 1, Math.ceil((camera.x + camera.width) / ts));
    const startRow = Math.max(0, Math.floor(camera.y / ts));
    const endRow = Math.min(MAP_DATA.height - 1, Math.ceil((camera.y + camera.height) / ts));

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const tile = MAP_DATA.layers.floor[row * MAP_DATA.width + col];
        TileRenderer.drawTile(ctx, tile, col * ts, row * ts, ts);
      }
    }
  }

  // マップのオブジェクトレイヤーを描画
  function drawObjectLayer() {
    const ts = CONFIG.TILE_SIZE;
    const startCol = Math.max(0, Math.floor(camera.x / ts));
    const endCol = Math.min(MAP_DATA.width - 1, Math.ceil((camera.x + camera.width) / ts));
    const startRow = Math.max(0, Math.floor(camera.y / ts));
    const endRow = Math.min(MAP_DATA.height - 1, Math.ceil((camera.y + camera.height) / ts));

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const tile = MAP_DATA.layers.objects[row * MAP_DATA.width + col];
        if (tile !== 0) {
          TileRenderer.drawTile(ctx, tile, col * ts, row * ts, ts);
        }
      }
    }
  }

  // リモートプレイヤーを描画
  function drawRemotePlayers() {
    network.remotePlayers.forEach((p) => {
      SpriteRenderer.draw(
        ctx, p.x, p.y, CONFIG.TILE_SIZE,
        p.direction, p.animFrame, p.color, p.name
      );
    });
  }

  // ミニマップを描画
  function drawMinimap() {
    const scale = 4;
    const padding = 10;
    const mx = CONFIG.CANVAS_WIDTH - MAP_DATA.width * scale - padding;
    const my = padding;

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(mx - 2, my - 2, MAP_DATA.width * scale + 4, MAP_DATA.height * scale + 4);

    // タイル
    for (let row = 0; row < MAP_DATA.height; row++) {
      for (let col = 0; col < MAP_DATA.width; col++) {
        const tile = MAP_DATA.layers.floor[row * MAP_DATA.width + col];
        ctx.fillStyle = TILE_COLORS[tile] || '#000';
        ctx.fillRect(mx + col * scale, my + row * scale, scale, scale);

        const obj = MAP_DATA.layers.objects[row * MAP_DATA.width + col];
        if (obj !== 0) {
          ctx.fillStyle = TILE_COLORS[obj] || '#000';
          ctx.fillRect(mx + col * scale, my + row * scale, scale, scale);
        }
      }
    }

    // 自分の位置
    const px = mx + (player.x / CONFIG.TILE_SIZE) * scale;
    const py = my + (player.y / CONFIG.TILE_SIZE) * scale;
    ctx.fillStyle = '#ff4444';
    ctx.fillRect(px, py, scale + 1, scale + 1);

    // リモートプレイヤーの位置
    network.remotePlayers.forEach((p) => {
      const rpx = mx + (p.x / CONFIG.TILE_SIZE) * scale;
      const rpy = my + (p.y / CONFIG.TILE_SIZE) * scale;
      ctx.fillStyle = p.color;
      ctx.fillRect(rpx, rpy, scale + 1, scale + 1);
    });
  }

  // UI描画
  function drawUI() {
    // 接続状態
    const status = network.connected ? `${network.myName} - 接続中` : '接続中...';
    const statusColor = network.connected ? '#8f8' : '#ff8';
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(8, CONFIG.CANVAS_HEIGHT - 30, 200, 22);
    ctx.fillStyle = statusColor;
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(status, 14, CONFIG.CANVAS_HEIGHT - 14);

    // オンライン人数
    const count = network.remotePlayers.size + (network.connected ? 1 : 0);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(CONFIG.CANVAS_WIDTH - 100, CONFIG.CANVAS_HEIGHT - 30, 92, 22);
    ctx.fillStyle = '#ccc';
    ctx.textAlign = 'right';
    ctx.fillText(`Online: ${count}`, CONFIG.CANVAS_WIDTH - 16, CONFIG.CANVAS_HEIGHT - 14);
  }

  function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    // チャット入力中はプレイヤーを動かさない
    if (!chatUI.isInputActive()) {
      player.update(dt, input, MAP_DATA);
    }

    camera.follow(player, MAP_DATA.width, MAP_DATA.height);
    network.sendMove(player, dt);
    network.updateRemotePlayers(dt);

    // 描画
    ctx.clearRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    camera.apply(ctx);

    drawFloorLayer();
    drawObjectLayer();
    drawRemotePlayers();
    player.draw(ctx);

    camera.reset(ctx);
    drawMinimap();
    chatUI.draw(ctx, CONFIG.CANVAS_HEIGHT);
    drawUI();

    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
})();
