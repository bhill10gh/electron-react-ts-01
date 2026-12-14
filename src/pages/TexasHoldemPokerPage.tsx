//TexasHoldemPokerPage

import { useEffect, useMemo } from "react";
import { usePersistedPageState } from "../store/usePersistedPageState";

import {
  createDeck,
  dealCards,
} from "../components/TexasHoldemPoker/utils/deck";
import {
  describeBestHand,
  determineWinnerDetails,
  type WinnerInfo,
} from "../components/TexasHoldemPoker/utils/poker";

import PokerTable from "../components/TexasHoldemPoker/components/PokerTable";
import PokerControls from "../components/TexasHoldemPoker/components/PokerControls";
import type {
  Card,
  Player,
  GameStage,
  PokerAction,
} from "../components/TexasHoldemPoker/models/pokerTypes";
import HandRanks from "../components/TexasHoldemPoker/components/HandRanks";
import Modal from "../components/Modal";

const initialPlayers: Player[] = [
  {
    id: 1,
    name: "You",
    cards: [],
    chips: 1000,
    bet: 0,
    folded: false,
    isDealer: false,
    isHuman: true,
  },
  {
    id: 2,
    name: "Computer 1",
    cards: [],
    chips: 1000,
    bet: 0,
    folded: false,
    isDealer: true,
    isHuman: false,
  },
  {
    id: 3,
    name: "Computer 2",
    cards: [],
    chips: 1000,
    bet: 0,
    folded: false,
    isDealer: false,
    isHuman: false,
  },
  {
    id: 4,
    name: "Computer 3",
    cards: [],
    chips: 1000,
    bet: 0,
    folded: false,
    isDealer: false,
    isHuman: false,
  },
];

const stageNames: Record<GameStage, string> = {
  preflop: "Pre-Flop",
  flop: "Flop",
  turn: "Turn",
  river: "River",
  showdown: "Showdown",
};

const COMMUNITY_BY_STAGE: Record<GameStage, number> = {
  preflop: 0,
  flop: 3,
  turn: 4,
  river: 5,
  showdown: 5,
};

function isActiveHandStateValid(
  gameStarted: boolean,
  stage: GameStage,
  players: Player[],
  deck: Card[],
  communityCards: Card[],
): boolean {
  if (!gameStarted || stage === "showdown") {
    return true;
  }

  if (players.length !== initialPlayers.length) {
    return false;
  }

  if (!players.every((player) => player.cards.length === 2)) {
    return false;
  }

  const expectedBoard = COMMUNITY_BY_STAGE[stage];
  if (communityCards.length !== expectedBoard) {
    return false;
  }

  const expectedDeck =
    52 - players.length * 2 - communityCards.length;
  if (deck.length !== expectedDeck) {
    return false;
  }

  return true;
}

export default function TexasHoldemPokerPage() {
  const [players, setPlayers] = usePersistedPageState<Player[]>(
    "texas-holdem.players",
    initialPlayers,
  );

  const [deck, setDeck] = usePersistedPageState<Card[]>("texas-holdem.deck", []);

  const [communityCards, setCommunityCards] = usePersistedPageState<Card[]>(
    "texas-holdem.communityCards",
    [],
  );

  const [pot, setPot] = usePersistedPageState("texas-holdem.pot", 0);

  const [stage, setStage] = usePersistedPageState<GameStage>(
    "texas-holdem.stage",
    "showdown",
  );

  const [message, setMessage] = usePersistedPageState(
    "texas-holdem.message",
    "Start a new game!",
  );

  const [winnerHandsRaw, setWinnerHands] = usePersistedPageState<
    WinnerInfo[] | null
  >("texas-holdem.winnerHands", []);

  const winnerHands = Array.isArray(winnerHandsRaw) ? winnerHandsRaw : [];

  const [gameStarted, setGameStarted] = usePersistedPageState(
    "texas-holdem.gameStarted",
    false,
  );

  const [handRanksModalOpen, setHandRanksModalOpen] = usePersistedPageState(
    "texas-holdem.handRanksModalOpen",
    false,
  );

  const safePlayers =
    players.length === initialPlayers.length ? players : initialPlayers;
  const humanPlayer = safePlayers[0] ?? initialPlayers[0];

  const yourBestHand = useMemo(() => {
    if (!gameStarted || humanPlayer.folded || communityCards.length === 0) {
      return null;
    }
    return describeBestHand(humanPlayer.cards, communityCards);
  }, [gameStarted, humanPlayer.folded, humanPlayer.cards, communityCards]);

  // --------------------------------
  // Start a new hand
  // --------------------------------

  function startNewHand() {
    let workingDeck = createDeck();

    const newPlayers = players.map((player) => {
      const { dealt, remaining } = dealCards(workingDeck, 2);
      workingDeck = remaining;

      return {
        ...player,
        cards: dealt,
        bet: 0,
        folded: false,
      };
    });

    setDeck(workingDeck);
    setPlayers(newPlayers);
    setCommunityCards([]);
    setPot(0);
    setStage("preflop");
    setWinnerHands([]);
    setMessage("Your turn! Choose an action.");
    setGameStarted(true);
  }

  // --------------------------------
  // Finish hand
  // --------------------------------

  function finishHand(
    currentPlayers: Player[],
    currentBoard: Card[],
    currentPot: number,
  ) {
    const winnerDetails = determineWinnerDetails(currentPlayers, currentBoard);
    const winningNames = winnerDetails.map((winner) => winner.name);

    const winningPlayers = currentPlayers.filter((player) =>
      winningNames.includes(player.name),
    );

    const share = winningPlayers.length
      ? Math.floor(currentPot / winningPlayers.length)
      : 0;

    const updatedPlayers = currentPlayers.map((player) => {
      if (winningNames.includes(player.name)) {
        return {
          ...player,
          chips: player.chips + share,
        };
      }

      return player;
    });

    setPlayers(updatedPlayers);
    setWinnerHands(winnerDetails);
    setStage("showdown");

    setMessage(
      winningNames.length > 0
        ? `${winningNames.join(", ")} won $${currentPot}!`
        : "Hand complete.",
    );
  }

  // --------------------------------
  // Player action
  // --------------------------------

  function dealCommunityCards(
    currentDeck: Card[],
    currentBoard: Card[],
    count: number,
  ): { deck: Card[]; board: Card[] } {
    const { dealt, remaining } = dealCards(currentDeck, count);
    return { deck: remaining, board: [...currentBoard, ...dealt] };
  }

  function handleAction(action: PokerAction) {
    if (stage === "showdown") return;

    const updatedPlayers = players.map((player) => ({
      ...player,
    }));

    const human = updatedPlayers[0];

    let addedToPot = 0;

    if (action === "fold") {
      human.folded = true;

      setMessage("You folded.");
    } else if (action === "call") {
      const amount = Math.min(10, human.chips);

      human.chips -= amount;
      human.bet += amount;
      addedToPot += amount;

      setMessage("You called.");
    } else if (action === "raise") {
      const amount = Math.min(30, human.chips);

      human.chips -= amount;
      human.bet += amount;
      addedToPot += amount;

      setMessage("You raised!");
    } else {
      setMessage("You checked.");
    }

    // Simulate computer players.
    updatedPlayers.slice(1).forEach((player) => {
      if (player.folded || player.chips <= 0) return;

      // Simple computer decision.
      if (Math.random() < 0.12) {
        player.folded = true;
        return;
      }

      const amount = Math.min(10, player.chips);

      player.chips -= amount;
      player.bet += amount;
      addedToPot += amount;
    });

    const newPot = pot + addedToPot;

    const activePlayers = updatedPlayers.filter((player) => !player.folded);

    setPlayers(updatedPlayers);
    setPot(newPot);

    // Only one player remains.
    if (activePlayers.length === 1) {
      finishHand(updatedPlayers, communityCards, newPot);
      return;
    }

    // You folded — reveal the board and go to showdown.
    if (human.folded) {
      const cardsNeeded = 5 - communityCards.length;
      let nextDeck = deck;
      let board = communityCards;

      if (cardsNeeded > 0) {
        const dealt = dealCommunityCards(deck, communityCards, cardsNeeded);
        nextDeck = dealt.deck;
        board = dealt.board;
        setDeck(nextDeck);
        setCommunityCards(board);
      }

      finishHand(updatedPlayers, board, newPot);
      return;
    }

    // Advance one betting street.
    if (stage === "preflop") {
      const { deck: nextDeck, board } = dealCommunityCards(deck, communityCards, 3);
      setDeck(nextDeck);
      setCommunityCards(board);
      setStage("flop");
    } else if (stage === "flop") {
      const { deck: nextDeck, board } = dealCommunityCards(deck, communityCards, 1);
      setDeck(nextDeck);
      setCommunityCards(board);
      setStage("turn");
    } else if (stage === "turn") {
      const { deck: nextDeck, board } = dealCommunityCards(deck, communityCards, 1);
      setDeck(nextDeck);
      setCommunityCards(board);
      setStage("river");
    } else if (stage === "river") {
      finishHand(updatedPlayers, communityCards, newPot);
    }
  }

  const winnerHandsByPlayer = useMemo(() => {
    const map: Record<string, { name: string; descr: string }> = {};
    for (const winner of winnerHands) {
      if (winner.hand) {
        map[winner.name] = winner.hand;
      }
    }
    return map;
  }, [winnerHands]);

  const winnerNameSet = useMemo(
    () => new Set(winnerHands.map((w) => w.name)),
    [winnerHands],
  );

  const unfoldedHandRanks = useMemo(() => {
    if (stage !== "showdown" || !gameStarted) {
      return [];
    }

    return safePlayers
      .filter((player) => !player.folded)
      .map((player) => ({
        name: player.name,
        isWinner: winnerNameSet.has(player.name),
        hand:
          communityCards.length > 0
            ? describeBestHand(player.cards, communityCards)
            : null,
      }));
  }, [stage, gameStarted, safePlayers, communityCards, winnerNameSet]);

  const handStateInvalid =
    gameStarted &&
    !isActiveHandStateValid(
      gameStarted,
      stage,
      players,
      deck,
      communityCards,
    );

  const showdownHandsByPlayer = useMemo(() => {
    const map: Record<string, { name: string; descr: string }> = {};
    for (const entry of unfoldedHandRanks) {
      if (entry.hand) {
        map[entry.name] = entry.hand;
      }
    }
    return map;
  }, [unfoldedHandRanks]);

  useEffect(() => {
    if (
      !gameStarted ||
      stage === "showdown" ||
      handStateInvalid ||
      !humanPlayer.folded
    ) {
      return;
    }

    const activePlayers = players.filter((player) => !player.folded);

    if (activePlayers.length === 1) {
      finishHand(players, communityCards, pot);
      return;
    }

    const cardsNeeded = 5 - communityCards.length;
    let board = communityCards;

    if (cardsNeeded > 0) {
      const dealt = dealCommunityCards(deck, communityCards, cardsNeeded);
      board = dealt.board;
      setDeck(dealt.deck);
      setCommunityCards(board);
    }

    finishHand(players, board, pot);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resume once when fold was saved mid-hand
  }, [gameStarted, stage, handStateInvalid, humanPlayer.folded]);

  // --------------------------------
  // Render
  // --------------------------------

  if (handStateInvalid) {
    return (
      <div className="min-h-screen bg-gray-950 p-4 text-white md:p-8">
        <div className="mx-auto max-w-lg text-center">
          <h1 className="mb-4 text-3xl font-bold text-yellow-400">
            Texas Hold&apos;em
          </h1>
          <p className="mb-6 text-gray-300">
            Saved hand data is out of sync (often after an app update). Start a
            new hand to continue.
          </p>
          <button
            type="button"
            onClick={startNewHand}
            className="rounded-lg bg-green-600 px-8 py-3 font-bold hover:bg-green-700"
          >
            Start New Hand
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-gray-950
      text-white p-4 md:p-8"
    >
      <div className="max-w-6xl mx-auto">
        {/* Header */}

        <div
          className="flex justify-between
          items-center mb-8"
        >
          <h1
            className="text-3xl md:text-4xl
            font-bold text-yellow-400"
          >
            Texas Hold'em
          </h1>

          <button
            onClick={startNewHand}
            className="bg-yellow-500 hover:bg-yellow-600
              text-black px-5 py-3 rounded-lg
              font-bold"
          >
            New Hand
          </button>
        </div>

        {/* Game Stage */}

        <div className="text-center mb-4">
          <div
            className="text-yellow-300
            text-xl font-bold"
          >
            {stageNames[stage]}
          </div>

          <div className="text-gray-300 mt-2">{message}</div>
        </div>

        {/* Poker Table */}

        <PokerTable
          players={safePlayers}
          communityCards={communityCards}
          pot={pot}
          revealCards={stage === "showdown"}
          yourBestHand={yourBestHand}
          showdownHands={showdownHandsByPlayer}
          winnerHands={winnerHandsByPlayer}
        />

        {/* Game Controls */}

        <div className="mt-8">
          {stage !== "showdown" && gameStarted && !humanPlayer.folded && (
            <PokerControls onAction={handleAction} />
          )}

          {stage !== "showdown" && gameStarted && humanPlayer.folded && (
            <p className="text-center text-gray-400">
              You folded — resolving the hand…
            </p>
          )}

          {stage === "showdown" && gameStarted && (
            <div className="text-center">
              <div
                className="text-xl
                text-yellow-400 font-bold mb-4"
              >
                {winnerHands.length > 0
                  ? `Winner: ${winnerHands.map((w) => w.name).join(", ")}`
                  : "Hand finished"}
              </div>

              {unfoldedHandRanks.length > 0 && (
                <>
                  <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-400">
                    Hand ranks (did not fold)
                  </p>
                  <div className="mx-auto mb-6 grid max-w-2xl gap-3 sm:grid-cols-2">
                    {unfoldedHandRanks.map((entry) => (
                      <div
                        key={entry.name}
                        className={`rounded-lg border px-4 py-3 text-left ${
                          entry.isWinner
                            ? "border-yellow-400/60 bg-yellow-950/30"
                            : "border-gray-600 bg-black/30"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-yellow-300">
                            {entry.name}
                          </span>
                          {entry.isWinner && (
                            <span
                              className="rounded px-2 py-0.5 text-xs font-bold
                              uppercase tracking-wide text-black bg-yellow-400"
                            >
                              Winner
                            </span>
                          )}
                        </div>

                        {entry.hand ? (
                          <>
                            <div className="mt-1 text-lg font-bold text-cyan-100">
                              {entry.hand.name}
                            </div>
                            <div className="text-sm text-cyan-200/90">
                              {entry.hand.descr}
                            </div>
                          </>
                        ) : (
                          <div className="mt-1 text-sm text-gray-400">
                            No board — won after others folded.
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}

              <button
                onClick={startNewHand}
                className="bg-green-600
                  hover:bg-green-700 px-8 py-3
                  rounded-lg font-bold"
              >
                Deal Again
              </button>
            </div>
          )}

          {!gameStarted && (
            <div className="text-center">
              <button
                onClick={startNewHand}
                className="bg-green-600 hover:bg-green-700
                  px-8 py-3 rounded-lg font-bold"
              >
                Start Game
              </button>
              <button
                onClick={() => setHandRanksModalOpen(true)}
                className="bg-blue-600 hover:bg-blue-700
                  px-8 py-3 rounded-lg font-bold"
              >
                Rules
              </button>
            </div>
          )}
        </div>

        {/* Player Balances */}

        <div
          className="mt-10 bg-gray-900
          rounded-xl p-5"
        >
          <h2 className="text-xl font-bold mb-4">Player Balances</h2>

          <div
            className="grid grid-cols-2
            md:grid-cols-4 gap-4"
          >
            {players.map((player) => (
              <div key={player.id} className="bg-gray-800 rounded-lg p-4">
                <div className="text-gray-300">{player.name}</div>

                <div
                  className="text-yellow-400
                  text-xl font-bold"
                >
                  ${player.chips}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-10">
          <Modal
            title="Poker Hand Ranks"
            isOpen={handRanksModalOpen}
            onClose={() => setHandRanksModalOpen(false)}
          >
            <HandRanks />
          </Modal>
        </div>
      </div>
    </div>
  );
}
