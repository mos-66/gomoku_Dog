"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Board from "@/components/Board";
import { Player, Move, BoardArray, RuleMode } from "@/lib/types";
import { validateMove, checkWin } from "@/lib/judge";

const BOARD_SIZE = 15;

export default function SoloPage() {
  const router = useRouter();

  const [ruleMode, setRuleMode] = useState<RuleMode>("freestyle");
  const [board, setBoard] = useState<BoardArray>(() =>
    createEmptyBoard(BOARD_SIZE)
  );
  const [turn, setTurn] = useState<Player>("B");
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [winner, setWinner] = useState<Player | null>(null);

  const statusText = useMemo(() => {
    if (winner) return winner === "B" ? "黑方勝利 🎉" : "白方勝利 🎉";
    return turn === "B" ? "黑方落子" : "白方落子";
  }, [turn, winner]);

  function handleCellClick(x: number, y: number) {
    if (winner) return;
    if (!validateMove(board, x, y)) return;

    const next = board.map((row) => row.slice());
    next[y][x] = turn === "B" ? 1 : 2;

    const mv: Move = { x, y, player: turn };
    const win = checkWin(next, mv, ruleMode);

    setBoard(next);
    setLastMove(mv);
    if (win) {
      setWinner(turn);
    } else {
      setTurn(turn === "B" ? "W" : "B");
    }
  }

  function reset() {
    setBoard(createEmptyBoard(BOARD_SIZE));
    setTurn("B");
    setWinner(null);
    setLastMove(null);
  }

  return (
    <main className="container" style={{ display: "grid", gap: 16 }}>
      <header
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <button onClick={() => router.push("/")} className="btn">
          ← 回主畫面
        </button>
        <h1 style={{ margin: 0 }}>AI 模式</h1>
        <div className="status" style={{ marginLeft: "auto" }}>
          {statusText}
        </div>
      </header>

      <section className="toolbar">
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <label>規則：</label>
          <select
            value={ruleMode}
            onChange={(e) => setRuleMode(e.target.value as RuleMode)}
            className="select"
          >
            <option value="freestyle">普規（連五即勝）</option>
            <option value="renju" disabled>
              日規（禁手）— 之後實作
            </option>
          </select>
        </div>

        <button onClick={reset} className="btn">
          重置棋局
        </button>
      </section>

      <div
        className="card"
        style={{ padding: 16, display: "grid", placeItems: "center" }}
      >
        <Board
          size={BOARD_SIZE}
          board={board}
          lastMove={lastMove}
          winner={winner}
          onPlay={handleCellClick}
        />
      </div>

      <p className="hint">提示：滑鼠（或手指）點交叉點落子。黑先、連五即勝。</p>
    </main>
  );
}

function createEmptyBoard(size: number): BoardArray {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0)
  );
}
