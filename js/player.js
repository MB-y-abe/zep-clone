// プレイヤークラス
class Player {
  constructor(tileX, tileY) {
    this.x = tileX * CONFIG.TILE_SIZE;
    this.y = tileY * CONFIG.TILE_SIZE;
    this.width = CONFIG.TILE_SIZE;
    this.height = CONFIG.TILE_SIZE;
    this.speed = CONFIG.PLAYER_SPEED;
    this.direction = 0; // 0=下, 1=左, 2=右, 3=上
    this.moving = false;
    this.animFrame = 0;
    this.animTimer = 0;
    this.color = '#4a90d9';
    this.name = 'Player';
  }

  update(dt, input, map) {
    let dx = 0;
    let dy = 0;

    if (input.isDown('ArrowUp') || input.isDown('KeyW')) { dy = -1; this.direction = 3; }
    if (input.isDown('ArrowDown') || input.isDown('KeyS')) { dy = 1; this.direction = 0; }
    if (input.isDown('ArrowLeft') || input.isDown('KeyA')) { dx = -1; this.direction = 1; }
    if (input.isDown('ArrowRight') || input.isDown('KeyD')) { dx = 1; this.direction = 2; }

    // 斜め移動の正規化
    if (dx !== 0 && dy !== 0) {
      const len = Math.sqrt(dx * dx + dy * dy);
      dx /= len;
      dy /= len;
    }

    this.moving = dx !== 0 || dy !== 0;

    if (this.moving) {
      const newX = this.x + dx * this.speed * dt;
      const newY = this.y + dy * this.speed * dt;

      // X軸の当たり判定
      if (!this.checkCollision(newX, this.y, map)) {
        this.x = newX;
      }
      // Y軸の当たり判定
      if (!this.checkCollision(this.x, newY, map)) {
        this.y = newY;
      }

      // 歩行アニメーション
      this.animTimer += dt;
      if (this.animTimer > 0.2) {
        this.animTimer = 0;
        this.animFrame = this.animFrame === 0 ? 1 : 0;
      }
    } else {
      this.animFrame = 0;
      this.animTimer = 0;
    }
  }

  checkCollision(x, y, map) {
    const ts = CONFIG.TILE_SIZE;
    // プレイヤーの当たり判定を少し小さくする（余裕を持たせる）
    const margin = 4;
    const left = Math.floor((x + margin) / ts);
    const right = Math.floor((x + this.width - margin - 1) / ts);
    const top = Math.floor((y + margin) / ts);
    const bottom = Math.floor((y + this.height - margin - 1) / ts);

    for (let ty = top; ty <= bottom; ty++) {
      for (let tx = left; tx <= right; tx++) {
        if (tx < 0 || tx >= map.width || ty < 0 || ty >= map.height) return true;
        if (map.collision[ty * map.width + tx] === 1) return true;
      }
    }
    return false;
  }

  draw(ctx) {
    SpriteRenderer.draw(
      ctx, this.x, this.y, this.width,
      this.direction, this.animFrame, this.color, this.name
    );
  }
}
