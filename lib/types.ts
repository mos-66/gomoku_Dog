// 型別集中地（Player/RuleMode/Board/Move/RoomState/Message...）
export type Player = "B" | "W"; // B=黑, W=白
export type RuleMode = "freestyle" | "renju";

export type BoardArray = number[][]; // 0=空, 1=黑, 2=白

export type Move = {
  x: number;
  y: number;
  player: Player;
};
