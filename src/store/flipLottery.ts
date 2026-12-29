import { defineStore } from 'pinia'

export interface FlipCard {
    id: string
    amount: number
}

export interface FlipRound {
    id: string
    name: string
    cards: FlipCard[]
}

export const FLIP_MIN_CARDS = 2
export const FLIP_MAX_CARDS = 12

const DEFAULT_AMOUNTS = [3888, 688, 188, 888, 66, 520, 1314, 200]

function uid() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function createCards(count: number, amounts: number[] = []): FlipCard[] {
    return Array.from({ length: count }, (_, index) => ({
        id: uid(),
        amount: amounts[index] ?? 0,
    }))
}

function createDefaultRounds(): FlipRound[] {
    return [
        {
            id: uid(),
            name: '',
            cards: createCards(8, DEFAULT_AMOUNTS),
        },
        {
            id: uid(),
            name: '',
            cards: createCards(8, [88, 188, 288, 388, 588, 688, 888, 1888]),
        },
    ]
}

export const useFlipLottery = defineStore('flipLottery', {
    state() {
        return {
            rounds: createDefaultRounds() as FlipRound[],
        }
    },
    actions: {
        addRound() {
            this.rounds.push({
                id: uid(),
                name: '',
                cards: createCards(8),
            })
        },
        removeRound(roundId: string) {
            if (this.rounds.length <= 1)
                return
            this.rounds = this.rounds.filter(round => round.id !== roundId)
        },
        setRoundName(roundId: string, name: string) {
            const round = this.rounds.find(item => item.id === roundId)
            if (round)
                round.name = name
        },
        setCardCount(roundId: string, count: number) {
            const round = this.rounds.find(item => item.id === roundId)
            if (!round)
                return
            const next = Math.min(FLIP_MAX_CARDS, Math.max(FLIP_MIN_CARDS, Math.round(count)))
            if (next === round.cards.length)
                return
            round.cards = createCards(next, round.cards.map(card => card.amount))
        },
        addCard(roundId: string) {
            const round = this.rounds.find(item => item.id === roundId)
            if (round && round.cards.length < FLIP_MAX_CARDS)
                round.cards.push({ id: uid(), amount: 0 })
        },
        removeCard(roundId: string, cardId: string) {
            const round = this.rounds.find(item => item.id === roundId)
            if (round && round.cards.length > FLIP_MIN_CARDS)
                round.cards = round.cards.filter(card => card.id !== cardId)
        },
        setCardAmount(roundId: string, cardId: string, amount: number) {
            const round = this.rounds.find(item => item.id === roundId)
            const card = round?.cards.find(item => item.id === cardId)
            if (card)
                card.amount = Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : 0
        },
        shuffleRound(roundId: string) {
            const round = this.rounds.find(item => item.id === roundId)
            if (!round)
                return
            for (let i = round.cards.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1))
                const temp = round.cards[i]
                round.cards[i] = round.cards[j]
                round.cards[j] = temp
            }
        },
        resetDefault() {
            this.rounds = createDefaultRounds()
        },
    },
    persist: {
        enabled: true,
        strategies: [
            {
                storage: localStorage,
                key: 'flipLotteryConfig',
            },
        ],
    },
})
