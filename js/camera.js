// カメラクラス（プレイヤー追従）
class Camera {
  constructor(canvasWidth, canvasHeight) {
    this.x = 0;
    this.y = 0;
    this.width = canvasWidth;
    this.height = canvasHeight;
    this.lerp = CONFIG.CAMERA_LERP;
  }

  follow(target, mapWidth, mapHeight) {
    // ターゲットの中心を追従
    const targetX = target.x + target.width / 2 - this.width / 2;
    const targetY = target.y + target.height / 2 - this.height / 2;

    // 滑らかに追従（線形補間）
    this.x += (targetX - this.x) * this.lerp;
    this.y += (targetY - this.y) * this.lerp;

    // マップ境界にクランプ
    const maxX = mapWidth * CONFIG.TILE_SIZE - this.width;
    const maxY = mapHeight * CONFIG.TILE_SIZE - this.height;
    this.x = Math.max(0, Math.min(this.x, maxX));
    this.y = Math.max(0, Math.min(this.y, maxY));
  }

  apply(ctx) {
    ctx.translate(-Math.round(this.x), -Math.round(this.y));
  }

  reset(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
