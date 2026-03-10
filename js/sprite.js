// プロシージャルなキャラクタースプライト描画
const SpriteRenderer = {
  // キャラクターを描画
  // direction: 0=下, 1=左, 2=右, 3=上
  // frame: アニメーションフレーム（0 or 1）
  draw(ctx, x, y, size, direction, frame, color, name) {
    const s = size;
    const cx = x + s / 2;
    const cy = y + s / 2;

    // 影
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(cx, y + s * 0.9, s * 0.3, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // 体
    const bodyColor = color || '#4a90d9';
    ctx.fillStyle = bodyColor;
    ctx.fillRect(cx - s * 0.2, cy - s * 0.05, s * 0.4, s * 0.35);

    // 足のアニメーション
    const legOffset = frame === 1 ? s * 0.06 : 0;
    ctx.fillStyle = '#333';
    // 左足
    ctx.fillRect(cx - s * 0.15 - legOffset, cy + s * 0.3, s * 0.12, s * 0.15);
    // 右足
    ctx.fillRect(cx + s * 0.03 + legOffset, cy + s * 0.3, s * 0.12, s * 0.15);

    // 頭
    ctx.fillStyle = '#ffd5a0';
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.15, s * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // 髪
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.22, s * 0.2, Math.PI, Math.PI * 2);
    ctx.fill();

    // 目の描画（方向に応じて）
    ctx.fillStyle = '#333';
    switch (direction) {
      case 0: // 下向き
        ctx.fillRect(cx - s * 0.1, cy - s * 0.15, s * 0.05, s * 0.05);
        ctx.fillRect(cx + s * 0.05, cy - s * 0.15, s * 0.05, s * 0.05);
        break;
      case 1: // 左向き
        ctx.fillRect(cx - s * 0.15, cy - s * 0.15, s * 0.05, s * 0.05);
        break;
      case 2: // 右向き
        ctx.fillRect(cx + s * 0.1, cy - s * 0.15, s * 0.05, s * 0.05);
        break;
      case 3: // 上向き（目なし）
        break;
    }

    // 名前タグ
    const displayName = name || 'Player';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    const nameWidth = Math.max(ctx.measureText(displayName).width + 8, 30);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(cx - nameWidth / 2, y - 14, nameWidth, 14);
    ctx.fillStyle = '#fff';
    ctx.fillText(displayName, cx, y - 4);
  },
};
