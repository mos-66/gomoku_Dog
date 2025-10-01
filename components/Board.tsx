import { BoardArray, Move, Player } from "@/lib/types";
import { useMemo, useState } from "react";

type Props = {
  size: number; // 盤面尺寸（例：15）
  board: BoardArray; // 0=空, 1=黑, 2=白
  lastMove: Move | null;
  winner: Player | null;
  onPlay: (x: number, y: number) => void;
};

/**
 * ★ 想調整座標「大小、距離」→ 改這些常數：
 * - LABEL_FONT_PX        → 英文 A~O、數字 1~15 的字體大小
 * - GUTTER_LEFT_PX       → 左側給數字的留白（越大越「往外」）
 * - GUTTER_BOTTOM_PX     → 下方給字母的留白（越大越「往外」）
 * - GUTTER_RIGHT_PX      → 右側對稱留白（用來保持水平置中，建議 = 左側）
 * - GUTTER_TOP_PX        → 上方對稱留白（用來保持垂直置中，建議 = 下方）
 * - LABEL_OFFSET_X/Y_PX  → 文字相對棋盤邊的微調（不動棋盤，只動字）
 */
const LABEL_FONT_PX = 18;

const GUTTER_LEFT_PX = 40;
const GUTTER_BOTTOM_PX = 36;

// ✅ 對稱留白：確保棋盤網格永遠在容器正中間
const GUTTER_RIGHT_PX = GUTTER_LEFT_PX; // 如果想更緊湊，可以設成比左側小一些
const GUTTER_TOP_PX = GUTTER_BOTTOM_PX; // 同理，想更緊湊可調小

const LABEL_OFFSET_X_PX = 25; // 左側數字離棋盤邊的距離（越大越靠左）
const LABEL_OFFSET_Y_PX = 34; // 下方字母離棋盤邊的距離（越大越靠下）

/**
 * 扁平棋盤（整塊木頭背景；座標在木頭上；無立體陰影）
 */
export default function Board({
  size,
  board,
  lastMove,
  winner,
  onPlay,
}: Props) {
  // === 尺寸設定 ===
  const cellPx = 44; // 格距
  const padAround = 14; // 木頭整塊與外容器的邊緣留白
  const stoneR = 15; // 棋子半徑（配合 30px 棋子）

  // 棋盤內邊：四邊對稱留白 + 座標留白
  const innerLen = cellPx * (size - 1);

  // 棋盤網格左上角（把棋盤往右/下推開，空出左/下座標區；上/右用對稱 gutter 保持置中）
  const startX = padAround + GUTTER_LEFT_PX;
  const startY = padAround + GUTTER_TOP_PX;

  // 整個元件寬高（包含四邊 gutter）
  const boardW =
    padAround + GUTTER_LEFT_PX + innerLen + GUTTER_RIGHT_PX + padAround;
  const boardH =
    padAround + GUTTER_TOP_PX + innerLen + GUTTER_BOTTOM_PX + padAround;

  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);

  // A..O（目前包含 I；要跳過 I 再說）
  const letters = useMemo(
    () => Array.from({ length: size }, (_, i) => String.fromCharCode(65 + i)),
    [size]
  );
  // 1..15（左側，從下往上）
  const numbers = useMemo(
    () => Array.from({ length: size }, (_, i) => i + 1),
    [size]
  );

  // 格點 -> 像素
  function posToPx(x: number, y: number) {
    return { cx: startX + x * cellPx, cy: startY + y * cellPx };
  }

  // 滑鼠事件（僅棋面區域）
  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const ox = e.clientX - rect.left - startX;
    const oy = e.clientY - rect.top - startY;

    const gx = Math.round(ox / cellPx);
    const gy = Math.round(oy / cellPx);

    if (gx < 0 || gy < 0 || gx >= size || gy >= size) {
      setHover(null);
      return;
    }
    if (!winner && board[gy][gx] === 0) setHover({ x: gx, y: gy });
    else setHover(null);
  }
  function handleLeave() {
    setHover(null);
  }
  function handleClick() {
    if (!hover || winner) return;
    onPlay(hover.x, hover.y);
  }

  return (
    <div
      className="board-root"
      style={{ width: boardW, height: boardH }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={handleClick}
      role="application"
      aria-label="Gomoku Board"
    >
      {/* 網格 + 星位 + 座標（SVG 疊在木頭色背景上） */}
      <svg
        width={boardW}
        height={boardH}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {/* 外框（圍住棋面，不含座標區） */}
        <rect
          x={startX - 1}
          y={startY - 1}
          width={innerLen + 2}
          height={innerLen + 2}
          fill="none"
          stroke="var(--grid-bold)"
          strokeWidth="2"
          rx="6"
        />

        {/* 垂直線 */}
        {Array.from({ length: size }, (_, i) => {
          const x = startX + i * cellPx;
          return (
            <line
              key={`v${i}`}
              x1={x}
              y1={startY}
              x2={x}
              y2={startY + innerLen}
              stroke="var(--grid)"
              strokeWidth="1"
            />
          );
        })}

        {/* 水平線 */}
        {Array.from({ length: size }, (_, i) => {
          const y = startY + i * cellPx;
          return (
            <line
              key={`h${i}`}
              x1={startX}
              y1={y}
              x2={startX + innerLen}
              y2={y}
              stroke="var(--grid)"
              strokeWidth="1"
            />
          );
        })}

        {/* 星位（15x15：5 點） */}
        {size === 15 &&
          [
            [3, 3],
            [11, 3],
            [3, 11],
            [11, 11],
            [7, 7],
          ].map(([gx, gy], idx) => {
            const { cx, cy } = posToPx(gx, gy);
            return (
              <circle key={idx} cx={cx} cy={cy} r={3.2} fill="var(--star)" />
            );
          })}

        {/* 下方 A~O（左→右） */}
        {letters.map((ch, i) => {
          const { cx } = posToPx(i, 0);
          return (
            <text
              key={`b${i}`}
              x={cx}
              y={startY + innerLen + LABEL_OFFSET_Y_PX}
              textAnchor="middle"
              fontSize={LABEL_FONT_PX}
              fill="#4d4d4d"
            >
              {ch}
            </text>
          );
        })}

        {/* 左側 1~15（由下往上） */}
        {numbers.map((n, i) => {
          const gy = size - 1 - i; // 1 在最底行
          const { cy } = posToPx(0, gy);
          return (
            <text
              key={`l${i}`}
              x={startX - LABEL_OFFSET_X_PX}
              y={cy + Math.round(LABEL_FONT_PX / 3)}
              textAnchor="end"
              fontSize={LABEL_FONT_PX}
              fill="#4d4d4d"
            >
              {n}
            </text>
          );
        })}

        {/* 十字瞄準（淡） */}
        {hover && (
          <>
            <line
              x1={startX}
              y1={startY + hover.y * cellPx}
              x2={startX + innerLen}
              y2={startY + hover.y * cellPx}
              stroke="var(--crosshair)"
              strokeOpacity="0.16"
              strokeWidth="1"
            />
            <line
              x1={startX + hover.x * cellPx}
              y1={startY}
              x2={startX + hover.x * cellPx}
              y2={startY + innerLen}
              stroke="var(--crosshair)"
              strokeOpacity="0.16"
              strokeWidth="1"
            />
            <circle
              cx={startX + hover.x * cellPx}
              cy={startY + hover.y * cellPx}
              r={4}
              fill="var(--crosshair)"
              fillOpacity="0.5"
            />
          </>
        )}
      </svg>

      {/* 棋子層（可點擊） */}
      {board.flatMap((row, y) =>
        row.map((cell, x) => {
          if (cell === 0) return null;
          const { cx, cy } = posToPx(x, y);
          const isLast = !!(lastMove && lastMove.x === x && lastMove.y === y);
          return (
            <div
              key={`${x}-${y}`}
              className={`stone ${cell === 1 ? "black" : "white"} ${
                isLast ? "last" : ""
              }`}
              style={{
                left: cx - stoneR,
                top: cy - stoneR,
                position: "absolute" as const,
              }}
              title={`${cell === 1 ? "黑" : "白"} (${x}, ${y})`}
            />
          );
        })
      )}

      {winner && (
        <div className="win-overlay">
          <div>{winner === "B" ? "黑方勝利 🎉" : "白方勝利 🎉"}</div>
        </div>
      )}
    </div>
  );
}
