# SABIR

A NEAR memecoin only patience can earn. A five-minute walk draws your soul, an NFT that keeps your deposit. From then on every soul earns one SABIR a day, and whoever leaves early pays whoever stays.

Tracks: Memecoins With Mechanics, NFTs That Do Something, Games With Real Economies. Built at NEAR HACKATHON.

## Play

The bridge runs on NEAR mainnet, in the contract [`sabircoin.near`](https://nearblocks.io/address/sabircoin.near). The NEAR you put in is real.

- Front page: https://sabir.heylogram.com
- App: https://dapp.sabir.heylogram.com (any NEAR wallet that works with NEAR Connect)
- Through the contract's own name: https://sabircoin.near.page, or `sabircoin.near` in a web4 browser (the contract points them at the site)

## The name

*Sabır* (said "sah-bur") is Turkish for **patience**. The ticker drops the dotless ı and becomes SABIR.

- *Sabrın sonu selamettir*: "the end of patience is safety". Here the end of patience is the deposit back without tax, and a share of the vault.
- *Sabreden derviş muradına ermiş*: "the dervish who waited got his wish". Here the one who waits crosses for free.

## The problem

Most memecoins pay whoever arrives first. Holding is a promise that nothing enforces, and a newcomer's money goes to the people who came before. SABIR takes arrival order out of the contract: only time earns, the money you put in stays yours, and the only money anyone can win is what the impatient leave behind.

## The mechanic

1. **The Walk.** `enter_gate` takes 1 NEAR and starts five minutes on a bridge. The game reads how you behave. `pass_gate` is free once the wait is over; before that it costs a toll that melts from 1 NEAR to zero and goes to the vault. The walk pays no coin. How long you lasted decides the layer you are born on: Chaos, Middle, Threshold or Builder. Each account can cross once, so walking gives one soul per account; souls cannot be copied, and more of them can only be bought.
2. **The Soul.** Crossing mints a NEP-171 token drawn from the chain's random seed and your walk. It holds your deposit (0.97817 NEAR; 0.016 pays for storage and 0.00583 is the creator's service fee) and earns **1 SABIR per day** from that moment. The rate is the same for every soul. `collect` moves what it earned to your wallet. The picture changes as the soul ages: at 1, 7, 40, 100, 365 and 1,001 days.
3. **The Vault.** It holds tolls, exit taxes, 2% of every soul sale and anything people choose to add with `feed_vault`. Entry money never goes in, so a newcomer never pays the people who came earlier. `leave` burns SABIR for a share of the vault.
4. **The Exit.** `break_soul` burns the NFT and returns the deposit minus a tax that falls from 50% to zero over 40 days of the soul's age. From day 40 nothing is taxed. The tax stays in the vault, so whoever leaves early pays those still there. `leave` and transfers cost the same tax on the coin's own age; a `ft_transfer_call` pays it only on what the receiver really keeps. An exit worth more than twice the service fee also pays the fee. A broken soul's NFT is burned: the Exit Book keeps its day, reason and layer, not its picture.
5. **The Market.** `list_soul` and `buy_soul` sell a soul inside the contract: 1% to the creator, 2% to the vault, the rest to the seller, all at the moment of sale. The deposit goes with the soul. What it earned so far stays with the seller. Every sale halves its age, so the last forms of a soul cannot be bought. `buy_soul` takes the price the buyer saw, so a seller cannot change it under them. This is the only way a soul changes hands: `nft_transfer` and `nft_transfer_call` are closed, so a free transfer cannot stand in for a sale. The cut is taken from the listed price, and a soul cannot be listed for less than breaking it returns at that moment, so the cut is always paid on at least what the soul holds. A listing keeps its price while the soul ages; if breaking it later returns more, a stranger can buy it for less than it holds.
6. **The Exit Book.** `break_soul` takes a reason. `get_exit_book` returns, for anyone, how many souls were broken, on which day, for which reason, and from which layer. The five-minute reading of a person is checked against what they really did with money at stake.

## What the numbers mean

| Number | Meaning |
| --- | --- |
| 1 SABIR | One day a soul has waited. Supply is the sum of those days. |
| 40 days | *Çile*, the traditional forty-day ordeal. The tax reaches zero. |
| 1,001 days | The length of the Mevlevi novice's ordeal. The bridge closes: nobody can enter and no soul earns any more. A soul can earn at most 1,001 SABIR. |

## What the contract guarantees

- NEP-141, NEP-145, NEP-171, NEP-177 and NEP-181, with NFT transfers closed on purpose. The mechanic lives in `contract/src`, with no backend.
- No owner field. Parameters are set in `new` and readable through `get_params`. One has changed since, once, before anyone but the creator had entered: see [The one change](#the-one-change). `creator` receives the service fee and its cut of sales, and can do one other thing: `set_media_base`, which moves the address pictures are served from, so that they do not die with a domain name. It touches no money and no rule.
- A soul's earnings depend only on the seconds it has lived. Arrival order, the size of the crowd and paying the toll change nothing.
- The vault and the deposits are separate books. Paying out of one can never touch the other. A payment that cannot be delivered, because the receiving account no longer exists, goes to the vault.
- `leave` counts every SABIR earned so far, collected or not, so collecting early cannot take a larger share.
- A soul changes hands only through `buy_soul`, which registers the buyer, so its earnings can always be paid. Listing and selling cannot strand a soul or its deposit.
- Events follow NEP-297. `get_log` returns the latest 64 entries.
- `web4_get` points every path at the site, so the contract's own name opens the front page. It reads no state and moves no money.

What it does not guarantee: the account `sabircoin.near` keeps a full access key, held by Heylogram, so the code can be upgraded. The current code gives no one a way to take someone else's deposit, but a new version of the code could. Watch the account's code hash on any explorer. The key has been used once since launch, for [the one change](#the-one-change).

## The one change

At launch the exit tax stopped at 5%. Whoever waited the forty days still lost 5% of the deposit, and if nobody gave up early, everyone lost. On 3 December 2026, before anyone but the creator had entered, the code was replaced once to fix this. The new code adds `migrate_v2`, which sets `min_tax_bps` from 500 to 0 and does nothing else: only the contract account can call it, only once, and only while no soul is listed. It ran in the same transaction as the upgrade, [`Atw2E7qSU7ZWNT2yQwtcUC7jiXYxu6eBZ9rr865VabRU`](https://nearblocks.io/txns/Atw2E7qSU7ZWNT2yQwtcUC7jiXYxu6eBZ9rr865VabRU). Code hash before: `9gc1r4B2WiwDbgJTxpVfEEvkNa4bD1GZhyPCh3Rst6hQ`. After: `2TZURu3dBW6f8huQ5amhE3bmqd4bmsrPN4DGDNqxZtMC`. The test `the_live_state_takes_the_new_rule` runs the change on a copy of the contract's state read at block 227344716.

## Parameters

| Parameter | Value |
| --- | --- |
| Entry | 1 NEAR: 0.97817 stays inside the soul, 0.016 pays for storage, 0.00583 is the service fee |
| Walk | 300 seconds |
| Toll | 1 NEAR, melting to 0 over the walk |
| Earning | 1 SABIR per soul per day |
| Bridge | Open for 1,001 days, until 27 August 2029 |
| Tax | 50% falling to 0 over 40 days (5% floor until `migrate_v2`) |
| Service fee | 0.00583 NEAR to the creator on entry and on each exit worth more than twice that |
| Soul sale | 1% creator, 2% vault |
| Locked seed | 40 SABIR |

Launch arguments of `sabircoin.near`:

```json
{"params":{"gate_secs":300,"toll_start":"1000000000000000000000000","entry_fee":"1000000000000000000000000","daily_sabir":"1000000000000000000","bridge_secs":86486400,"max_tax_bps":5000,"min_tax_bps":500,"full_patience_secs":3456000,"seed":"40000000000000000000","sale_vault_bps":200,"sale_creator_bps":100,"creator":"9fee4f9551f73d6400dbcc07db9a112f5b3603ab786ccc41c796f5a1ab29df76","service_fee":"5830000000000000000000","media_base":"https://api.heylogram.com/sabir/souls/"}}
```

`migrate_v2` later set `min_tax_bps` to 0. `get_params` returns the live values.

Read it without a wallet:

```sh
near contract call-function as-read-only sabircoin.near get_state json-args {} network-config mainnet now
near contract call-function as-read-only sabircoin.near get_exit_book json-args {} network-config mainnet now
```

## Soul pages

Every soul has a page: `https://dapp.sabir.heylogram.com/?ruh=<number>`. The picture comes from the chain. The texts of the walk (what the bridge read in you, the trials, the moments second by second) are kept only if the walker signs them with their wallet (NEP-413: `SABIR walk <number> <sha256 of the record>` for `sabircoin.near`). Signing moves no money and writes nothing to the chain; the service checks that the key belongs to the account that crossed and that the record draws the same sketch the chain keeps. A shared link, `https://sabir.heylogram.com/?ruh=<number>`, shows the soul as a card on X.

## Simulation

`node sim/simulate.mjs` runs the contract's formulas for one year: 1,000 people arrive over 30 days and leave on random days, except where noted. The figures are the average NEAR each person gets back for the 1 NEAR they put in, breaking the soul and burning all it earned, after storage and the service fee. The full table is in `sim/results.json`.

| Scenario | Gave up inside 40 days | Back: gave up early | Back: first quarter to leave | Back: last quarter to leave | Back: last 1% |
| --- | --- | --- | --- | --- | --- |
| Nobody leaves early | 0 |  | 0.972 | 0.972 | 0.972 |
| Some run early | 235 | 0.743 | 1.037 | 1.035 | 1.033 |
| Paper hands | 616 | 0.824 | 1.201 | 1.194 | 1.187 |
| Bank run on day 30 | 538 | 0.752 | 1.219 | 1.217 | 1.209 |
| A tenth pay the toll | 40 | 0.754 | 1.026 | 1.025 | 1.024 |
| All in the same second | 0 |  | 0.972 | 0.972 | 0.972 |
| 100 people | 6 | 0.704 | 0.984 | 0.984 | 0.983 |

The behaviour of the crowd is an assumption in the script, not a measurement. Measuring it is what the Exit Book is for.

## Limits

- **Winners and losers.** The only money that moves between players is what those who break early leave behind. If nobody gives up early, nobody wins: whoever waits the forty days gets back the deposit less the service fee, 0.97234 NEAR of every 1 NEAR put in. This is a game, not a yield product.
- **The seed.** The 40 locked SABIR count in every share of the vault, so a newcomer holding a few seconds of SABIR cannot claim a vault that others filled. The seed never leaves, so its share of each payout stays in the vault for those who come later; once nobody comes any more, it stays for good.
- **Many accounts.** One person can open many accounts. Each costs a full deposit, 0.016 NEAR of storage and the service fee, so it earns exactly what the same money would earn spread across other people.
- **Patience is time.** A wallet with lost keys looks like a saint, and its deposit stays inside its soul.
- **No DEX pool in v1.** A pool would pay the tax on every trade, so the vault is the exit.
- **The walk is self-reported.** The chain measures how long you waited. The sketch of how you behaved comes from the game and a bot can write its own. It shapes the picture and barely moves the odds of a rare one (Legendary 5.1% to 6.1% across extreme walks).
- **Two clocks.** The tax counts a soul's age from the moment its walker stepped on the bridge. The exit book counts days from the moment the soul crossed. Someone who waits on the bridge for days before crossing pays the lower tax but is booked as leaving early.
- **Coins in transit.** Coins sent with `ft_transfer_call` reach the receiver's balance at once, but they move its clock and pay their tax only when the receiver answers, and only for what it keeps.
- **Dust.** A balance whose share of the vault rounds down to zero cannot `leave`. It can still be sent.
- **Storage.** Each entry keeps 0.016 NEAR for its records; the worst case measured is 1,568 bytes, 0.0157 NEAR. The contract account also holds the storage of its own code, about 3.4 NEAR.
- **Pictures.** The picture of a soul comes from the chain's seed and the sketch of the walk. The game draws it in the browser. Wallets get the same drawing from `media/server.mjs`, which also renders the share cards and keeps the signed walk records; `media_base` points at it.

## Develop

- Contract: `cd contract && cargo test --lib`. There are 163 unit tests. One of them runs a random crowd for 9,000 steps with the contract reloaded from storage at every step, counting NEAR, tokens and seconds from the outside. Build the wasm with `cargo near build non-reproducible-wasm`.
- Page: `web/` is static and has no build step. `web/vendor/src` rebuilds the wallet bundle.
- Soul service: `cd media && npm ci`, make a folder for the records, then `CONTRACT=sabircoin.near RPC=https://rpc.mainnet.fastnear.com RECORDS=./records node server.mjs`.

## Built with

- Contract: `near-sdk` 5.30.1, `near-contract-standards` 5.30.1, `uint` 0.10.
- Page: `@hot-labs/near-connect` 0.12.0, bundled into `web/vendor`. The list of wallets and each wallet's connector come from NEAR Connect at run time and run in an isolated frame.
- Soul service: Node.js and `@resvg/resvg-js` 2.6.2 for the share cards.
- Simulation: Node.js.

## Background

The walk comes from an earlier prototype by the same author, in which a player pays to skip a five-minute intro. That prototype has no chain code and is not part of this repository. The contract, the game and the site were written during the hackathon window; the service fee, the mainnet launch, web4, the soul pages, the share cards and the signed walk records came after it.

## License

MIT
