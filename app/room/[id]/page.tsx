"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Board from "@/components/Board";
import type { Player, Move, BoardArray, RuleMode } from "@/lib/types";
import PartySocket from "partysocket";

type Role = Player | "S";
const BOARD_SIZE = 15;

const RAW_HOST =
  process.env.NEXT_PUBLIC_PARTYKIT_HOST ||
  (typeof location !== "undefined" ? location.host : "");
const host = RAW_HOST.startsWith("http")
  ? RAW_HOST.replace(/^https?:\/\//, "")
  : RAW_HOST;

type ServerState = {
  id: string;
  board: BoardArray;
  size: number;
  turn: Player;
  winner: Player | null;
  lastMove: Move | null;
  ruleMode: RuleMode;
  players: Array<{ name: string; role: Role }>;
  updatedAt: number;
};

export default function RoomPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const roomId = params?.id!;
  const name = search?.get("name") || "玩家";

  const [ruleMode, setRuleMode] = useState<RuleMode>("freestyle");
  const [board, setBoard] = useState<BoardArray>(() =>
    createEmptyBoard(BOARD_SIZE)
  );
  const [turn, setTurn] = useState<Player>("B");
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [winner, setWinner] = useState<Player | null>(null);

  const [yourRole, setYourRole] = useState<Role>("S");
  const [players, setPlayers] = useState<Array<{ name: string; role: Role }>>(
    []
  );

  const [connState, setConnState] = useState<"connecting" | "open" | "closed">(
    "connecting"
  );
  const [error, setError] = useState<string | null>(null);

  // 換位詢問彈條
  const [swapOffer, setSwapOffer] = useState<{
    from: string;
    fromName: string;
  } | null>(null);
  const socketRef = useRef<PartySocket | null>(null);

  useEffect(() => {
    const s = new PartySocket({ host, room: roomId, query: { name } });
    socketRef.current = s;

    const onOpen = () => {
      setConnState("open");
      s.send(JSON.stringify({ type: "sync:ask" }));
    };
    const onMessage = (ev: MessageEvent) => {
      try {
        const msg = JSON.parse(ev.data);
        switch (msg.type) {
          case "state": {
            const st = msg.payload as ServerState;
            setBoard(st.board);
            setTurn(st.turn);
            setWinner(st.winner);
            setLastMove(st.lastMove);
            setRuleMode(st.ruleMode);
            setPlayers(st.players);
            if (msg.you?.role) setYourRole(msg.you.role as Role);
            break;
          }
          case "players": {
            const { players } = msg.payload as {
              players: Array<{ name: string; role: Role }>;
            };
            setPlayers(players);
            // 若我的角色被變更（如換位），在 players 事件裡也會同步
            break;
          }
          case "move": {
            const { x, y, player, turn, winner, lastMove } = msg.payload;
            setBoard((prev) => {
              const c = prev.map((r) => r.slice());
              c[y][x] = player === "B" ? 1 : 2;
              return c;
            });
            setTurn(turn);
            setWinner(winner);
            setLastMove(lastMove);
            break;
          }
          case "rule":
            setRuleMode(msg.payload.ruleMode as RuleMode);
            break;
          case "swap:offer":
            setSwapOffer({
              from: msg.payload.from,
              fromName: msg.payload.fromName,
            });
            break;
          case "swap:result":
            // ok 或拒絕都清掉提示
            setSwapOffer(null);
            break;
          case "error":
            toast(msg.message || "發生錯誤");
            break;
        }
      } catch {
        /* ignore */
      }
    };
    const onError = () => {
      setConnState("closed");
      toast("WebSocket 連線失敗，請確認 1999 是否公開與 .env 設定");
    };
    const onClose = () => setConnState("closed");

    s.addEventListener("open", onOpen);
    s.addEventListener("message", onMessage);
    s.addEventListener("error", onError as any);
    s.addEventListener("close", onClose);

    return () => {
      s.removeEventListener("open", onOpen);
      s.removeEventListener("message", onMessage);
      s.removeEventListener("error", onError as any);
      s.removeEventListener("close", onClose);
      s.close();
    };
  }, [roomId, name]);

  const statusText = useMemo(() => {
    if (connState !== "open")
      return connState === "connecting" ? "連線中…" : "已離線";
    if (winner) return winner === "B" ? "黑方勝利 🎉" : "白方勝利 🎉";
    return turn === "B" ? "黑方落子" : "白方落子";
  }, [connState, turn, winner]);

  // ────────────────── UI actions ──────────────────
  function handleCellClick(x: number, y: number) {
    if (!socketRef.current || connState !== "open") return;
    if (winner) return;
    if (yourRole === "S") return toast("你目前是觀戰者");
    if (yourRole !== turn) return toast("還沒輪到你");
    socketRef.current.send(JSON.stringify({ type: "move", x, y }));
  }

  function backHome() {
    router.push("/");
  }
  function sit(role: Player) {
    socketRef.current?.send(JSON.stringify({ type: "seat:join", role }));
  }
  function leaveSeat() {
    socketRef.current?.send(JSON.stringify({ type: "seat:leave" }));
  }
  function askSwap() {
    socketRef.current?.send(JSON.stringify({ type: "swap:ask" }));
  }
  function acceptSwap() {
    socketRef.current?.send(
      JSON.stringify({ type: "swap:accept", from: swapOffer?.from })
    );
    setSwapOffer(null);
  }
  function declineSwap() {
    socketRef.current?.send(JSON.stringify({ type: "swap:decline" }));
    setSwapOffer(null);
  }
  function rematch() {
    socketRef.current?.send(JSON.stringify({ type: "rematch" }));
  }

  // 目前兩座位的占用情況
  const blackName = players.find((p) => p.role === "B")?.name || "（空）";
  const whiteName = players.find((p) => p.role === "W")?.name || "（空）";
  const canAskSwap =
    (yourRole === "B" && whiteName !== "（空）") ||
    (yourRole === "W" && blackName !== "（空）");
  const canLeave = yourRole === "B" || yourRole === "W";

  return (
    <main className="container" style={{ display: "grid", gap: 16 }}>
      {/* 頂部列：狀態、返回 */}
      <header
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <h1 style={{ margin: 0 }}>對戰模式</h1>
        <span>房間：{roomId}</span>
        <span>你是：{roleLabel(yourRole)}</span>
        <span
          title={`WebSocket host: ${host}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            marginLeft: 8,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: 9999,
              background:
                connState === "open"
                  ? "#22c55e"
                  : connState === "connecting"
                  ? "#f59e0b"
                  : "#ef4444",
              border: "1px solid rgba(255,255,255,0.25)",
            }}
          />
          <small style={{ opacity: 0.8 }}>
            {connState === "open"
              ? "已連線"
              : connState === "connecting"
              ? "連線中"
              : "離線"}
          </small>
        </span>
        <div style={{ marginLeft: "auto" }}>
          <button onClick={backHome} className="btn">
            回主畫面
          </button>
        </div>
      </header>

      {/* 座位區 */}
      <section
        className="card"
        style={{ padding: 16, display: "grid", gap: 12 }}
      >
        <h3 style={{ margin: 0 }}>座位</h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 12,
          }}
        >
          {/* 黑子座位 */}
          <div
            className="card"
            style={{ padding: 12, border: "1px solid var(--border)" }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
              }}
            >
              <strong>黑子（先手）</strong>
              <span
                className="stone black"
                aria-hidden
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 9999,
                  display: "inline-block",
                }}
              />
            </div>
            <div style={{ opacity: 0.9, marginBottom: 8 }}>{blackName}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                className="btn"
                onClick={() => sit("B")}
                disabled={yourRole === "B"}
              >
                坐黑子
              </button>
              <button className="btn" onClick={leaveSeat} disabled={!canLeave}>
                離開座位
              </button>
            </div>
          </div>

          {/* 白子座位 */}
          <div
            className="card"
            style={{ padding: 12, border: "1px solid var(--border)" }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
              }}
            >
              <strong>白子</strong>
              <span
                className="stone white"
                aria-hidden
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 9999,
                  display: "inline-block",
                  background: "#e9edf5",
                }}
              />
            </div>
            <div style={{ opacity: 0.9, marginBottom: 8 }}>{whiteName}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                className="btn"
                onClick={() => sit("W")}
                disabled={yourRole === "W"}
              >
                坐白子
              </button>
              <button className="btn" onClick={leaveSeat} disabled={!canLeave}>
                離開座位
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn" onClick={askSwap} disabled={!canAskSwap}>
            詢問是否換座位
          </button>
          {winner && (
            <button className="btn" onClick={rematch}>
              再拚一次
            </button>
          )}
        </div>

        {/* 換位詢問條 */}
        {swapOffer && (
          <div
            className="card"
            style={{ padding: 10, border: "1px solid var(--border)" }}
          >
            <span style={{ marginRight: 12 }}>
              {swapOffer.fromName} 希望與你交換座位，是否同意？
            </span>
            <button
              className="btn"
              onClick={acceptSwap}
              style={{ marginRight: 8 }}
            >
              同意
            </button>
            <button className="btn" onClick={declineSwap}>
              拒絕
            </button>
          </div>
        )}
      </section>

      {/* 頂部工具列 */}
      <section className="toolbar">
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <label>規則：</label>
          <select
            value={ruleMode}
            onChange={(e) => {
              const next = e.target.value as RuleMode;
              setRuleMode(next);
              socketRef.current?.send(
                JSON.stringify({ type: "rule:set", rule: next })
              );
            }}
            className="select"
          >
            <option value="freestyle">普規（連五即勝）</option>
            <option value="renju" disabled>
              日規（禁手）— 之後實作
            </option>
          </select>
        </div>
        <div className="status">{statusText}</div>
      </section>

      {/* 棋盤 */}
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

      <p className="hint">
        已連線主機：<code>{host}</code>。若顯示「離線」，請檢查 1999 埠是否
        Public 及 <code>NEXT_PUBLIC_PARTYKIT_HOST</code> 設定。
      </p>
    </main>
  );
}

function roleLabel(r: Role) {
  if (r === "B") return "黑子";
  if (r === "W") return "白子";
  return "觀戰";
}
function createEmptyBoard(size: number): BoardArray {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0)
  );
}
function toast(msg: string) {
  // 簡單提示：你可換成自己的全域訊息 UI
  alert(msg);
}
