import { useMemo } from "react";

import { usePersistedPageState } from "../../../store/usePersistedPageState";

import type { Card, GameStatus } from "../types/blackjack";

import { createDeck, createHand, drawCard, isPair } from "../utils/blackjack";

import PlayerHand from "./PlayerHand";
import DealerHand from "./DealerHand";
import GameControls from "./GameControls";

export default function BlackjackTable() {
  const [deck, setDeck] = usePersistedPageState<Card[]>("blackjack.deck", []);
  const [playerHands, setPlayerHands] = usePersistedPageState<Card[][]>(
    "blackjack.playerHands",
    [],
  );
  const [legacyPlayerCards, setLegacyPlayerCards] = usePersistedPageState<
    Card[]
  >("blackjack.playerCards", []);
  const [handBets, setHandBets] = usePersistedPageState<number[]>(
    "blackjack.handBets",
    [],
  );
  const [activeHandIndex, setActiveHandIndex] = usePersistedPageState(
    "blackjack.activeHandIndex",
    0,
  );
  const [handsComplete, setHandsComplete] = usePersistedPageState<boolean[]>(
    "blackjack.handsComplete",
    [],
  );

  const [dealerCards, setDealerCards] = usePersistedPageState<Card[]>(
    "blackjack.dealerCards",
    [],
  );

  const [balance, setBalance] = usePersistedPageState("blackjack.balance", 1000);
  const [bet, setBet] = usePersistedPageState("blackjack.bet", 10);

  const [status, setStatus] = usePersistedPageState<GameStatus>(
    "blackjack.status",
    "betting",
  );

  const [message, setMessage] = usePersistedPageState(
    "blackjack.message",
    "Place your bet and deal your cards!",
  );

  const [doubledDown, setDoubledDown] = usePersistedPageState(
    "blackjack.doubledDown",
    false,
  );

  const resolvedHands = useMemo(() => {
    if (playerHands.length > 0) {
      return playerHands;
    }
    if (legacyPlayerCards.length > 0) {
      return [legacyPlayerCards];
    }
    return [];
  }, [playerHands, legacyPlayerCards]);

  const dealer = createHand(dealerCards);

  const gameOver = ["player-wins", "dealer-wins", "push", "blackjack"].includes(
    status,
  );

  function betsForHandCount(handCount: number): number[] {
    if (handBets.length === handCount && handBets.length > 0) {
      return handBets;
    }

    return Array.from({ length: handCount }, () => bet);
  }

  function persistHands(hands: Card[][]) {
    setPlayerHands(hands);
    setLegacyPlayerCards([]);
  }

  function restartGame() {
    setDeck([]);
    persistHands([]);
    setHandBets([]);
    setHandsComplete([]);
    setActiveHandIndex(0);
    setDealerCards([]);
    setBalance(1000);
    setBet(10);
    setStatus("betting");
    setDoubledDown(false);
    setMessage("Place your bet and deal your cards!");
  }

  function settleAllHands(
    finalDealerCards: Card[],
    finalHands: Card[][],
    bets: number[],
  ) {
    const dealerHand = createHand(finalDealerCards);

    setDealerCards(finalDealerCards);
    persistHands(finalHands);
    setHandsComplete(finalHands.map(() => true));

    let balanceDelta = 0;
    let wins = 0;
    let losses = 0;
    let pushes = 0;

    finalHands.forEach((cards, index) => {
      const playerHand = createHand(cards);
      const handBet = bets[index] ?? bet;

      if (playerHand.isBust) {
        losses++;
        return;
      }

      if (dealerHand.isBust) {
        wins++;
        balanceDelta += handBet * 2;
        return;
      }

      if (playerHand.score > dealerHand.score) {
        wins++;
        balanceDelta += handBet * 2;
      } else if (playerHand.score < dealerHand.score) {
        losses++;
      } else {
        pushes++;
        balanceDelta += handBet;
      }
    });

    if (balanceDelta > 0) {
      setBalance((prev) => prev + balanceDelta);
    }

    const handCount = finalHands.length;

    if (wins === handCount) {
      setStatus("player-wins");
      setMessage(
        handCount > 1 ? `You win all ${handCount} hands!` : "You win!",
      );
    } else if (losses === handCount) {
      setStatus("dealer-wins");
      setMessage(
        handCount > 1 ? "Dealer wins all hands." : "Dealer wins!",
      );
    } else if (pushes === handCount) {
      setStatus("push");
      setMessage("Push on all hands.");
    } else {
      setStatus("player-wins");
      setMessage(`Round over — ${wins} win(s), ${losses} loss(es), ${pushes} push(es).`);
    }
  }

  function playDealer(
    currentDeck: Card[],
    currentHands: Card[][],
    currentDealerCards: Card[],
    bets: number[],
  ) {
    let workingDeck = [...currentDeck];
    let workingDealer = [...currentDealerCards];

    while (createHand(workingDealer).score < 17) {
      const result = drawCard(workingDeck);

      workingDeck = result.deck;
      workingDealer = [...workingDealer, result.card];
    }

    setDeck(workingDeck);
    settleAllHands(workingDealer, currentHands, bets);
  }

  function normalizedComplete(handCount: number, complete: boolean[]) {
    if (complete.length === handCount) {
      return [...complete];
    }

    return Array.from({ length: handCount }, (_, index) => complete[index] ?? false);
  }

  function markHandComplete(
    index: number,
    handCount: number,
    complete: boolean[],
  ) {
    const next = normalizedComplete(handCount, complete);
    next[index] = true;
    setHandsComplete(next);
    return next;
  }

  function advanceToNextHandOrDealer(
    currentHands: Card[][],
    complete: boolean[],
    bets: number[],
    currentDeck: Card[],
    currentDealer: Card[],
  ) {
    const nextIndex = complete.findIndex((done) => !done);

    if (nextIndex >= 0) {
      setActiveHandIndex(nextIndex);
      setMessage(
        currentHands.length > 1
          ? `Hand ${nextIndex + 1} — hit or stand`
          : "Your turn! Hit or Stand?",
      );
      return;
    }

    setStatus("dealer");
    setMessage("Dealer's turn...");
    playDealer(currentDeck, currentHands, currentDealer, bets);
  }

  function newRound() {
    if (balance < bet) {
      setMessage("Not enough chips to place this bet!");
      return;
    }

    let workingDeck = createDeck();

    const draw = () => {
      const result = drawCard(workingDeck);
      workingDeck = result.deck;
      return result.card;
    };

    const initialPlayer = [draw(), draw()];
    const initialDealer = [draw(), draw()];

    setDeck(workingDeck);
    persistHands([initialPlayer]);
    setHandBets([bet]);
    setHandsComplete([false]);
    setActiveHandIndex(0);
    setDealerCards(initialDealer);
    setBalance((prev) => prev - bet);
    setDoubledDown(false);

    const playerHand = createHand(initialPlayer);
    const dealerHand = createHand(initialDealer);

    if (playerHand.isBlackjack || dealerHand.isBlackjack) {
      if (playerHand.isBlackjack && dealerHand.isBlackjack) {
        setStatus("push");
        setMessage("Both have Blackjack! Push.");
        setBalance((prev) => prev + bet);
      } else if (playerHand.isBlackjack) {
        setStatus("blackjack");
        setMessage("BLACKJACK! You win 3:2!");
        setBalance((prev) => prev + bet * 2.5);
      } else {
        setStatus("dealer-wins");
        setMessage("Dealer has Blackjack!");
      }

      return;
    }

    setStatus("playing");
    setMessage("Your turn! Hit, Stand, Double, or Split a pair.");
  }

  function split() {
    if (status !== "playing") {
      return;
    }

    const idx = activeHandIndex;
    const hand = resolvedHands[idx];

    if (!hand || resolvedHands.length !== 1 || !isPair(hand)) {
      return;
    }

    const splitBet = handBets[0] ?? bet;

    if (balance < splitBet) {
      setMessage("Not enough chips to split!");
      return;
    }

    setBalance((prev) => prev - splitBet);
    setDoubledDown(false);

    let workingDeck = [...deck];
    const drawOne = () => {
      const result = drawCard(workingDeck);
      workingDeck = result.deck;
      return result.card;
    };

    const handOne = [hand[0], drawOne()];
    const handTwo = [hand[1], drawOne()];

    const nextHands = [handOne, handTwo];
    const nextBets = [splitBet, splitBet];
    const nextComplete = [false, false];

    setDeck(workingDeck);
    persistHands(nextHands);
    setHandBets(nextBets);
    setHandsComplete(nextComplete);
    setActiveHandIndex(0);
    setMessage("Hand 1 — hit or stand (split)");
  }

  function hit() {
    if (status !== "playing") {
      return;
    }

    const idx = activeHandIndex;
    const hand = resolvedHands[idx];

    if (!hand || handsComplete[idx]) {
      return;
    }

    const result = drawCard(deck);
    const nextHands = resolvedHands.map((cards, handIndex) =>
      handIndex === idx ? [...cards, result.card] : cards,
    );

    setDeck(result.deck);
    persistHands(nextHands);

    const newHand = createHand(nextHands[idx]);

    if (newHand.isBust) {
      setMessage(`Hand ${idx + 1} bust!`);
      const complete = markHandComplete(
        idx,
        nextHands.length,
        handsComplete,
      );
      advanceToNextHandOrDealer(
        nextHands,
        complete,
        betsForHandCount(nextHands.length),
        result.deck,
        dealerCards,
      );
    } else if (newHand.score === 21) {
      const complete = markHandComplete(
        idx,
        nextHands.length,
        handsComplete,
      );
      advanceToNextHandOrDealer(
        nextHands,
        complete,
        betsForHandCount(nextHands.length),
        result.deck,
        dealerCards,
      );
    }
  }

  function stand() {
    if (status !== "playing") {
      return;
    }

    const idx = activeHandIndex;

    if (handsComplete[idx]) {
      return;
    }

    const complete = markHandComplete(
      idx,
      resolvedHands.length,
      handsComplete,
    );

    advanceToNextHandOrDealer(
      resolvedHands,
      complete,
      betsForHandCount(resolvedHands.length),
      deck,
      dealerCards,
    );
  }

  function doubleDown() {
    if (status !== "playing") {
      return;
    }

    const idx = activeHandIndex;
    const hand = resolvedHands[idx];
    const currentHandBet = handBets[idx] ?? bet;

    if (!hand || hand.length !== 2 || balance < currentHandBet) {
      return;
    }

    setBalance((prev) => prev - currentHandBet);

    const newBets = [...handBets];
    newBets[idx] = currentHandBet * 2;
    setHandBets(newBets);
    setDoubledDown(true);

    const result = drawCard(deck);
    const nextHands = resolvedHands.map((cards, handIndex) =>
      handIndex === idx ? [...cards, result.card] : cards,
    );

    setDeck(result.deck);
    persistHands(nextHands);

    const newHand = createHand(nextHands[idx]);

    const complete = markHandComplete(
      idx,
      nextHands.length,
      handsComplete,
    );

    if (newHand.isBust) {
      setMessage(`Hand ${idx + 1} bust on double!`);
    }

    advanceToNextHandOrDealer(
      nextHands,
      complete,
      newBets,
      result.deck,
      dealerCards,
    );
  }

  function adjustBet(amount: number) {
    if (status !== "betting") {
      return;
    }

    setBet((prev) => {
      const next = prev + amount;

      if (next < 10 || next > balance) {
        return prev;
      }

      return next;
    });
  }

  const activeHand = resolvedHands[activeHandIndex] ?? [];
  const activeHandBet = handBets[activeHandIndex] ?? bet;

  const canDouble =
    status === "playing" &&
    activeHand.length === 2 &&
    !handsComplete[activeHandIndex] &&
    balance >= activeHandBet;

  const canSplit =
    status === "playing" &&
    resolvedHands.length === 1 &&
    resolvedHands[0]?.length === 2 &&
    isPair(resolvedHands[0]) &&
    !handsComplete[0] &&
    balance >= (handBets[0] ?? bet);

  const totalBetInPlay = betsForHandCount(resolvedHands.length).reduce(
    (sum, amount) => sum + amount,
    0,
  );

  return (
    <div
      className="min-h-screen bg-neutral-950 text-white
      flex flex-col items-center p-4"
    >
      <h1
        className="text-4xl font-extrabold mb-6
        text-yellow-400 tracking-wider"
      >
        BLACKJACK 21
      </h1>

      <div
        className="w-full max-w-5xl min-h-[600px]
        rounded-[100px] border-[12px] border-yellow-900
        bg-green-800 shadow-2xl p-8 md:p-12
        flex flex-col justify-between"
      >
        <DealerHand
          cards={dealerCards}
          score={dealer.score}
          hideFirstCard={status === "playing"}
        />

        <div className="text-center my-6">
          <div className="text-2xl font-bold text-yellow-300">{message}</div>

          {gameOver && (
            <div className="text-sm text-white/80 mt-2">Round complete</div>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-6">
          {resolvedHands.map((cards, index) => (
            <PlayerHand
              key={index}
              cards={cards}
              score={createHand(cards).score}
              title={
                resolvedHands.length > 1 ? `Hand ${index + 1}` : "Your Hand"
              }
              active={status === "playing" && index === activeHandIndex}
              complete={handsComplete[index]}
              bet={betsForHandCount(resolvedHands.length)[index]}
            />
          ))}
        </div>
      </div>

      <div
        className="w-full max-w-3xl mt-8
        flex flex-wrap justify-around items-center gap-6"
      >
        <div className="text-center">
          <div className="text-gray-400 text-sm">CHIP BALANCE</div>

          <div className="text-3xl font-bold text-yellow-400">
            ${balance.toFixed(2)}
          </div>
        </div>

        <div className="text-center">
          <div className="text-gray-400 text-sm">
            {status === "playing" && handBets.length > 1
              ? "TOTAL BET"
              : "CURRENT BET"}
          </div>

          <div className="text-3xl font-bold">
            $
            {(status === "playing" && handBets.length > 0
              ? totalBetInPlay
              : bet
            ).toFixed(2)}
          </div>

          {status === "betting" && (
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={() => adjustBet(-10)}
                className="bg-gray-700 px-4 py-2 rounded-lg"
              >
                -10
              </button>

              <button
                type="button"
                onClick={() => adjustBet(10)}
                className="bg-gray-700 px-4 py-2 rounded-lg"
              >
                +10
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-8">
        <GameControls
          status={status}
          onHit={hit}
          onStand={stand}
          onDouble={doubleDown}
          onSplit={split}
          onNewGame={restartGame}
          onNewRound={newRound}
          canDouble={canDouble}
          canSplit={canSplit}
        />
      </div>

      {doubledDown && (
        <p className="text-yellow-400 text-sm mt-4">Double Down Active</p>
      )}
    </div>
  );
}