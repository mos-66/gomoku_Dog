// 裁判：validateMove / checkWin（前後端共用）
import type { BoardArray, Move, RuleMode } from "./types";

function inBounds(board: BoardArray, x: number, y: number) {
  return y >= 0 && y < board.length && x >= 0 && x < board[0].length;
}

export function validateMove(board: BoardArray, x: number, y: number) {
  return inBounds(board, x, y) && board[y][x] === 0;
}

/**
 * 檢查是否連五（普規）。
 * 之後擴充 renju（日規）時，在這裡加禁手過濾。
 */
export function checkWin(
  board: BoardArray,
  last: Move,
  rule: RuleMode
): boolean {
  // 將玩家轉成數字
  const target = last.player === "B" ? 1 : 2;

  // 四個方向：水平、垂直、斜下、斜上
  const directions: Array<[dx: number, dy: number]> = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];

  for (const [dx, dy] of directions) {
    let count = 1;

    // 正向
    for (let step = 1; step <= 4; step++) {
      const nx = last.x + dx * step;
      const ny = last.y + dy * step;
      if (!inBounds(board, nx, ny) || board[ny][nx] !== target) break;
      count++;
    }

    // 反向
    for (let step = 1; step <= 4; step++) {
      const nx = last.x - dx * step;
      const ny = last.y - dy * step;
      if (!inBounds(board, nx, ny) || board[ny][nx] !== target) break;
      count++;
    }

    if (count >= 5) return true;
  }

  return false;
}
