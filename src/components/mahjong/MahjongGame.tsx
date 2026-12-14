import { useMemo, useRef, type MouseEvent } from "react";

import { usePersistedPageState } from "../../store/usePersistedPageState";
import {
  TURTLE_LAYOUT,
  isTileFree,
  type LayoutPosition,
} from "./turtleLayout";

type Tile = LayoutPosition & {
  id: number;
  value: string;
  symbol: string;
};

type UndoSnapshot = {
  matched: number[];
  selected: number | null;
  moves: number;
  message: string;
  tiles?: Tile[];
};

function cloneTiles(tiles: Tile[]): Tile[] {
  return tiles.map((tile) => ({ ...tile }));
}

const TILE_TYPES = [
  { value: "bamboo-1", symbol: "🀐" },
  { value: "bamboo-2", symbol: "🀑" },
  { value: "bamboo-3", symbol: "🀒" },
  { value: "bamboo-4", symbol: "🀓" },
  { value: "bamboo-5", symbol: "🀔" },
  { value: "bamboo-6", symbol: "🀕" },
  { value: "bamboo-7", symbol: "🀖" },
  { value: "bamboo-8", symbol: "🀗" },
  { value: "bamboo-9", symbol: "🀘" },
  { value: "circle-1", symbol: "🀙" },
  { value: "circle-2", symbol: "🀚" },
  { value: "circle-3", symbol: "🀛" },
  { value: "circle-4", symbol: "🀜" },
  { value: "circle-5", symbol: "🀝" },
  { value: "circle-6", symbol: "🀞" },
  { value: "circle-7", symbol: "🀟" },
  { value: "circle-8", symbol: "🀠" },
  { value: "circle-9", symbol: "🀡" },
  { value: "character-1", symbol: "🀇" },
  { value: "character-2", symbol: "🀈" },
  { value: "character-3", symbol: "🀉" },
  { value: "character-4", symbol: "🀊" },
  { value: "character-5", symbol: "🀋" },
  { value: "character-6", symbol: "🀌" },
  { value: "character-7", symbol: "🀍" },
  { value: "character-8", symbol: "🀎" },
  { value: "character-9", symbol: "🀏" },
  { value: "wind-east", symbol: "🀀" },
  { value: "wind-south", symbol: "🀁" },
  { value: "wind-west", symbol: "🀂" },
  { value: "wind-north", symbol: "🀃" },
  { value: "dragon-red", symbol: "🀄" },
  { value: "dragon-green", symbol: "🀅" },
  { value: "dragon-white", symbol: "🀆" },
];

/** Four flowers + four seasons (one of each) — standard 144-tile set. */
const BONUS_TILES = [
  { value: "flower-plum", symbol: "梅" },
  { value: "flower-orchid", symbol: "兰" },
  { value: "flower-chrysanthemum", symbol: "菊" },
  { value: "flower-bamboo", symbol: "竹" },
  { value: "season-spring", symbol: "春" },
  { value: "season-summer", symbol: "夏" },
  { value: "season-autumn", symbol: "秋" },
  { value: "season-winter", symbol: "冬" },
];

function tilesMatch(valueA: string, valueB: string): boolean {
  if (valueA === valueB) return true;
  if (valueA.startsWith("flower-") && valueB.startsWith("flower-")) return true;
  if (valueA.startsWith("season-") && valueB.startsWith("season-")) return true;
  return false;
}

/** Half-tile step in pixels (one tile = 2×2 half units). */
const HALF_W = 28;
const HALF_H = 34;
const TILE_W = HALF_W * 2;
const TILE_H = HALF_H * 2;
const LAYER_DX = 8;
const LAYER_DY = 10;

/** Bottom layers (low z) use lighter stone/amber; upper layers slightly richer. */
const FREE_LAYER_STYLES = [
  "border-stone-300 bg-gradient-to-br from-stone-50 to-stone-200 text-red-800",
  "border-stone-300 bg-gradient-to-br from-stone-100 to-stone-300 text-red-800",
  "border-amber-200 bg-gradient-to-br from-amber-50 to-amber-200 text-red-800",
  "border-amber-300 bg-gradient-to-br from-amber-100 to-amber-300 text-red-900",
  "border-amber-400 bg-gradient-to-br from-amber-200 to-amber-400 text-red-900",
];

const BLOCKED_LAYER_STYLES = [
  "border-stone-400 bg-stone-200/90 text-stone-600",
  "border-stone-400 bg-stone-300/90 text-stone-600",
  "border-stone-500 bg-stone-300/90 text-stone-600",
  "border-stone-500 bg-stone-400/85 text-stone-500",
  "border-stone-600 bg-stone-500/85 text-stone-500",
];

const shuffleArray = <T,>(items: T[]): T[] => {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};

const boardSize = (() => {
  let maxX = 0;
  let maxY = 0;

  for (const pos of TURTLE_LAYOUT) {
    maxX = Math.max(maxX, pos.x + 2);
    maxY = Math.max(maxY, pos.y + 2);
  }

  return { maxX, maxY };
})();

function tileScreenRect(tile: LayoutPosition) {
  return {
    left: tile.x * HALF_W + tile.z * LAYER_DX,
    top: tile.y * HALF_H - tile.z * LAYER_DY,
    width: TILE_W,
    height: TILE_H,
  };
}

function rectsOverlapPoint(
  rect: { left: number; top: number; width: number; height: number },
  x: number,
  y: number,
): boolean {
  return (
    x >= rect.left &&
    x < rect.left + rect.width &&
    y >= rect.top &&
    y < rect.top + rect.height
  );
}

export default function MahjongGame() {
  const boardRef = useRef<HTMLDivElement>(null);
  const [tiles, setTiles] = usePersistedPageState<Tile[]>("mahjong.tiles", []);
  const [selected, setSelected] = usePersistedPageState<number | null>(
    "mahjong.selected",
    null,
  );
  const [matched, setMatched] = usePersistedPageState<number[]>(
    "mahjong.matched",
    [],
  );
  const [moves, setMoves] = usePersistedPageState("mahjong.moves", 0);
  const [message, setMessage] = usePersistedPageState(
    "mahjong.message",
    "Select two matching free tiles",
  );
  const [gameStarted, setGameStarted] = usePersistedPageState(
    "mahjong.gameStarted",
    false,
  );
  const [undoStack, setUndoStack] = usePersistedPageState<UndoSnapshot[]>(
    "mahjong.undoStack",
    [],
  );

  const remaining = tiles.length - matched.length;

  const pushUndo = (snapshot: UndoSnapshot) => {
    setUndoStack((stack) => [...stack, snapshot]);
  };

  const undo = () => {
    if (undoStack.length === 0) return;

    const previous = undoStack[undoStack.length - 1];
    setMatched(previous.matched);
    setSelected(previous.selected);
    setMoves(previous.moves);
    setMessage(previous.message);
    if (previous.tiles) {
      setTiles(previous.tiles);
    }
    setUndoStack(undoStack.slice(0, -1));
  };

  const tilesNeedRepair =
    gameStarted &&
    (tiles.length !== TURTLE_LAYOUT.length ||
      tiles.some(
        (tile, index) =>
          tile.x !== TURTLE_LAYOUT[index].x ||
          tile.y !== TURTLE_LAYOUT[index].y ||
          tile.z !== TURTLE_LAYOUT[index].z,
      ));

  const initializeGame = () => {
    const values = [
      ...TILE_TYPES.flatMap((tile) => Array(4).fill(tile)),
      ...BONUS_TILES,
    ];

    if (values.length !== TURTLE_LAYOUT.length) {
      console.error(
        `Tile count mismatch: ${values.length} faces vs ${TURTLE_LAYOUT.length} layout slots`,
      );
      return;
    }

    const shuffled = shuffleArray(values);

    const newTiles: Tile[] = TURTLE_LAYOUT.map((position, index) => ({
      ...position,
      id: index,
      value: shuffled[index].value,
      symbol: shuffled[index].symbol,
    }));

    setTiles(newTiles);
    setMatched([]);
    setSelected(null);
    setMoves(0);
    setMessage("Select two matching free tiles");
    setUndoStack([]);
    setGameStarted(true);
  };

  const freeTileIds = useMemo(() => {
    const active = tiles.filter((tile) => !matched.includes(tile.id));
    const free = active.filter((tile) => isTileFree(tile, active));
    return new Set(free.map((tile) => tile.id));
  }, [tiles, matched]);

  const isFree = (id: number) => freeTileIds.has(id);

  const sortedVisibleTiles = useMemo(() => {
    return tiles
      .filter((tile) => !matched.includes(tile.id))
      .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  }, [tiles, matched]);

  const findFreeTileAtBoardPoint = (boardX: number, boardY: number): Tile | null => {
    const hits = sortedVisibleTiles
      .filter((tile) => {
        const rect = tileScreenRect(tile);
        return rectsOverlapPoint(rect, boardX, boardY);
      })
      .sort((a, b) => b.z - a.z || b.y - a.y || b.x - a.x);

    return hits.find((tile) => isFree(tile.id)) ?? null;
  };

  const handleBoardClick = (event: MouseEvent<HTMLDivElement>) => {
    const board = boardRef.current;
    if (!board) return;

    const bounds = board.getBoundingClientRect();
    const boardX = event.clientX - bounds.left;
    const boardY = event.clientY - bounds.top;
    const tile = findFreeTileAtBoardPoint(boardX, boardY);

    if (tile) {
      handleTileClick(tile);
    }
  };

  const handleTileClick = (tile: Tile) => {
    if (!isFree(tile.id)) return;

    if (selected === null) {
      setSelected(tile.id);
      setMessage("Choose a matching tile");
      return;
    }

    if (selected === tile.id) {
      setSelected(null);
      setMessage("Tile deselected");
      return;
    }

    const firstTile = tiles.find((t) => t.id === selected);

    if (!firstTile || !isFree(firstTile.id)) {
      setSelected(null);
      setMessage("Select two matching free tiles");
      return;
    }

    setMoves((previous) => previous + 1);

    if (tilesMatch(firstTile.value, tile.value)) {
      pushUndo({
        matched,
        selected,
        moves,
        message,
      });

      const newMatched = [...matched, firstTile.id, tile.id];

      setMatched(newMatched);
      setSelected(null);

      if (newMatched.length === tiles.length) {
        setMessage("🎉 Congratulations! You won!");
      } else {
        setMessage("Match found! Keep going.");
      }
    } else {
      setSelected(tile.id);
      setMessage("Not a match. Try another tile.");
    }
  };

  const shuffleRemaining = () => {
    pushUndo({
      matched,
      selected,
      moves,
      message,
      tiles: cloneTiles(tiles),
    });

    const active = tiles.filter((tile) => !matched.includes(tile.id));

    const shuffledValues = shuffleArray(
      active.map((tile) => ({
        value: tile.value,
        symbol: tile.symbol,
      })),
    );

    const updated = tiles.map((tile) => {
      if (matched.includes(tile.id)) return tile;

      const index = active.findIndex((t) => t.id === tile.id);

      return {
        ...tile,
        value: shuffledValues[index].value,
        symbol: shuffledValues[index].symbol,
      };
    });

    setTiles(updated);
    setSelected(null);
    setMessage("Tiles shuffled");
  };

  if (tilesNeedRepair) {
    return (
      <div className="flex min-h-[500px] items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-900 to-green-950 p-6">
        <div className="text-center">
          <div className="mb-4 text-6xl">🀄</div>
          <h1 className="mb-3 text-3xl font-bold text-white">
            Mahjong Solitaire
          </h1>
          <p className="mb-6 max-w-md text-emerald-200">
            Saved board data does not match the current turtle layout. Start a
            new game to continue.
          </p>
          <button
            type="button"
            onClick={initializeGame}
            className="rounded-xl bg-amber-400 px-8 py-3 font-bold text-emerald-950 shadow-lg transition hover:bg-amber-300"
          >
            Start New Game
          </button>
        </div>
      </div>
    );
  }

  if (!gameStarted) {
    return (
      <div className="flex min-h-[500px] items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-900 to-green-950 p-6">
        <div className="text-center">
          <div className="mb-4 text-6xl">🀄</div>
          <h1 className="mb-3 text-3xl font-bold text-white">
            Mahjong Solitaire
          </h1>
          <p className="mb-6 text-emerald-200">
            Classic Turtle layout — match identical free tiles.
          </p>
          <button
            type="button"
            onClick={initializeGame}
            className="rounded-xl bg-amber-400 px-8 py-3 font-bold text-emerald-950 shadow-lg transition hover:bg-amber-300"
          >
            Start Game
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-900 to-green-950 p-4 text-white shadow-xl sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Mahjong Solitaire</h2>
          <p className="text-sm text-emerald-200">Turtle layout · {message}</p>
        </div>

        <div className="flex gap-3 text-sm">
          <div className="rounded-lg bg-black/20 px-3 py-2">
            <span className="text-emerald-200">Moves</span>
            <div className="text-xl font-bold">{moves}</div>
          </div>

          <div className="rounded-lg bg-black/20 px-3 py-2">
            <span className="text-emerald-200">Remaining</span>
            <div className="text-xl font-bold">{remaining}</div>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl bg-green-950/40 p-4">
        <div
          ref={boardRef}
          role="presentation"
          onClick={handleBoardClick}
          className="relative mx-auto cursor-default"
          style={{
            width: boardSize.maxX * HALF_W + LAYER_DX * 5 + 24,
            height: boardSize.maxY * HALF_H + LAYER_DY * 5 + 24,
          }}
        >
          {sortedVisibleTiles.map((tile) => {
            const free = isFree(tile.id);
            const isSelected = selected === tile.id;
            const layer = Math.min(tile.z, FREE_LAYER_STYLES.length - 1);
            const layerStyle = free
              ? FREE_LAYER_STYLES[layer]
              : BLOCKED_LAYER_STYLES[layer];
            const rect = tileScreenRect(tile);

            return (
              <div
                key={tile.id}
                role="button"
                tabIndex={free ? 0 : -1}
                aria-disabled={!free}
                aria-label={`Tile ${tile.value}${free ? "" : " blocked"}`}
                className={[
                  "pointer-events-none absolute flex items-center justify-center rounded-md border-2",
                  "shadow-md transition-all",
                  layerStyle,
                  free ? "cursor-pointer" : "opacity-85",
                  isSelected
                    ? "z-[5000] -translate-y-1 border-blue-500 bg-blue-100 ring-4 ring-blue-400"
                    : "",
                ].join(" ")}
                style={{
                  left: rect.left,
                  top: rect.top,
                  width: rect.width,
                  height: rect.height,
                  zIndex: tile.z * 1000 + tile.y * 10 + tile.x + (free ? 1 : 0),
                }}
              >
                <span className="pointer-events-none select-none text-[2.5rem] leading-none">
                  {tile.symbol}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={undo}
          disabled={undoStack.length === 0}
          className="rounded-lg bg-emerald-600 px-5 py-2 font-semibold transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Undo
        </button>

        <button
          type="button"
          onClick={shuffleRemaining}
          className="rounded-lg bg-amber-400 px-5 py-2 font-semibold text-emerald-950 transition hover:bg-amber-300"
        >
          Shuffle
        </button>

        <button
          type="button"
          onClick={initializeGame}
          className="rounded-lg border border-emerald-300/40 bg-emerald-800 px-5 py-2 font-semibold transition hover:bg-emerald-700"
        >
          New Game
        </button>
      </div>
    </div>
  );
}