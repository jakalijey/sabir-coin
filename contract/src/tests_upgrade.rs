//! The one change of rules since launch, `migrate_v2`: the tax at full patience went from 5% to
//! zero. Tested on the launch rules and on a copy of the state of `sabircoin.near` itself.
use super::*;
use crate::tests::{acc, ctx, fresh_with_floor, join, D, NEAR, SEED, START};
use near_contract_standards::non_fungible_token::core::NonFungibleTokenCore;
use near_contract_standards::non_fungible_token::NonFungibleTokenEnumeration;
use near_sdk::test_utils::{get_logs, VMContextBuilder};
use near_sdk::testing_env;

const ME: &str = "sabir.testnet";

fn migrate(c: &mut Sabir, at: u64) {
    ctx(ME, at, 0);
    c.migrate_v2();
}

#[test]
fn the_floor_goes_and_forty_days_bring_the_deposit_back() {
    let mut c = fresh_with_floor();
    let id = join(&mut c, "a.testnet", START);
    ctx("a.testnet", START + 40 * D, 0);
    assert_eq!(c.get_soul(id.clone()).unwrap().tax_bps, 500);
    migrate(&mut c, START + D);
    assert_eq!(c.get_params().min_tax_bps, 0);
    assert!(get_logs().iter().any(|l| l.contains("\"rules_changed\"")));
    ctx("a.testnet", START + 20 * D, 0);
    assert_eq!(c.get_soul(id.clone()).unwrap().tax_bps, 2500);
    ctx("a.testnet", START + 40 * D, 0);
    let soul = c.get_soul(id).unwrap();
    assert_eq!(soul.tax_bps, 0);
    assert_eq!(soul.break_value.0, soul.deposit.0);
}

#[test]
#[should_panic(expected = "only the contract itself")]
fn only_the_contract_can_change_the_rules() {
    let mut c = fresh_with_floor();
    ctx("creator.testnet", START, 0);
    c.migrate_v2();
}

#[test]
#[should_panic(expected = "already migrated")]
fn the_rules_change_only_once() {
    let mut c = fresh_with_floor();
    migrate(&mut c, START);
    migrate(&mut c, START + 1);
}

#[test]
#[should_panic(expected = "a soul is listed")]
fn the_rules_do_not_change_under_a_listing() {
    let mut c = fresh_with_floor();
    let id = join(&mut c, "a.testnet", START);
    ctx("a.testnet", START + 400, 1);
    c.list_soul(id, U128(NEAR));
    migrate(&mut c, START + 500);
}

// ---------- On a copy of the live state ----------

/// The 12 storage keys of `sabircoin.near`, key and value in hex, read with `view_state` at block
/// 227344716 on 3 December 2026, when only its creator had entered.
const LIVE: &str = include_str!("../testdata/sabircoin-near-227344716.hex");
const LIVE_ME: &str = "sabircoin.near";
const OWNER: &str = "9fee4f9551f73d6400dbcc07db9a112f5b3603ab786ccc41c796f5a1ab29df76";
/// `now` in `get_state` when the keys were read.
const LIVE_NOW: u64 = 1_796_289_453;
const SVC: u128 = 5_830_000_000_000_000_000_000;
const DEPOSIT: u128 = 978_170_000_000_000_000_000_000;

fn unhex(h: &str) -> Vec<u8> {
    (0..h.len() / 2).map(|i| u8::from_str_radix(&h[2 * i..2 * i + 2], 16).unwrap()).collect()
}

fn live_ctx(who: &str, secs: u64, deposit: u128) {
    let mut b = VMContextBuilder::new();
    b.current_account_id(acc(LIVE_ME))
        .predecessor_account_id(acc(who))
        .signer_account_id(acc(who))
        .block_timestamp(secs * 1_000_000_000)
        .attached_deposit(NearToken::from_yoctonear(deposit))
        .account_balance(NearToken::from_near(10_000));
    testing_env!(b.build());
}

fn load_live() -> Sabir {
    live_ctx("viewer.near", LIVE_NOW, 0);
    let mut keys = 0;
    for line in LIVE.lines().filter(|l| !l.trim().is_empty()) {
        let (k, v) = line.trim().split_once(' ').unwrap();
        env::storage_write(&unhex(k), &unhex(v));
        keys += 1;
    }
    assert_eq!(keys, 12);
    env::state_read().expect("the live state reads with this source's layout")
}

fn flush(c: &mut Sabir) {
    c.holders.flush();
    c.tickets.flush();
    c.log.flush();
    c.souls.flush();
    c.listings.flush();
    env::state_write(c);
}

/// Every view the page and the wallets call, at a given moment. None of them may panic.
fn look_at_everything(c: &Sabir, at: u64) {
    live_ctx("viewer.near", at, 0);
    let _ = c.get_state();
    let _ = c.get_params();
    let _ = c.get_exit_book();
    let _ = c.get_log(64);
    let _ = c.get_holder(acc(OWNER));
    let _ = c.get_holder(acc("viewer.near"));
    let _ = c.get_holder(acc(LIVE_ME));
    let _ = c.get_soul("1".to_string());
    let _ = c.get_soul("2".to_string());
    let _ = c.get_listings(None, None);
    let _ = c.nft_token("1".to_string());
    let _ = c.nft_tokens(None, None);
    let _ = c.nft_tokens_for_owner(acc(OWNER), None, None);
    let _ = c.nft_supply_for_owner(acc(OWNER));
    let _ = c.ft_balance_of(acc(OWNER));
    let _ = c.ft_total_supply();
}

#[test]
fn the_live_state_takes_the_new_rule() {
    let mut c = load_live();
    assert_eq!(c.params.min_tax_bps, 500);
    assert_eq!(c.params.max_tax_bps, 5000);
    assert_eq!(c.params.full_patience_secs, 3_456_000);
    assert_eq!(c.params.seed.0, SEED);
    assert_eq!(c.params.service_fee.0, SVC);
    assert_eq!(c.params.creator, acc(OWNER));
    assert_eq!(c.ft_balance_of(acc(LIVE_ME)).0, SEED, "the contract holds the seed and nothing else");
    let st = c.get_state();
    assert_eq!(st.deposits.0, DEPOSIT);
    assert_eq!((st.souls_minted, st.souls_broken, st.souls_listed, st.entrants), (1, 0, 0, 1));
    assert_eq!((st.vault.0, st.waiting.0, st.burned.0), (0, 0, 0));
    let soul = c.get_soul("1".to_string()).unwrap();
    assert_eq!(soul.owner_id, acc(OWNER));
    let day40 = soul.clock + 40 * D;
    let moments = [LIVE_NOW, day40 - 1, day40, st.bridge_closes + 5, LIVE_NOW + 3000 * D];
    for at in moments {
        look_at_everything(&c, at);
    }
    live_ctx(OWNER, day40, 0);
    assert_eq!(c.get_soul("1".to_string()).unwrap().break_value.0, DEPOSIT - DEPOSIT * 500 / 10_000 - SVC);

    // The change, written to storage and read back.
    live_ctx(LIVE_ME, LIVE_NOW, 0);
    c.migrate_v2();
    flush(&mut c);
    c = env::state_read().expect("the state reads back after the change");
    assert_eq!(c.params.min_tax_bps, 0);
    assert_eq!(c.params.creator, acc(OWNER));
    assert_eq!(c.params.media_base, "https://api.heylogram.com/sabir/souls/");
    let st2 = c.get_state();
    assert_eq!((st2.deposits.0, st2.total_supply.0, st2.service_fees.0), (st.deposits.0, st.total_supply.0, st.service_fees.0));
    assert_eq!(c.get_log(64).len(), 2);
    for at in moments {
        look_at_everything(&c, at);
    }

    // Forty days on: the owner collects, a gift arrives, the owner leaves and breaks the soul.
    live_ctx(OWNER, day40, 0);
    let got = c.collect("1".to_string()).0;
    live_ctx("fan.near", day40, NEAR);
    c.feed_vault();
    live_ctx(OWNER, day40, 1);
    let h = c.get_holder(acc(OWNER));
    assert_eq!(h.tax_bps, 0);
    let share = mul_div(got, NEAR, SEED + got);
    assert_eq!(h.exit_value.0, share - SVC, "the seed keeps its weight in the vault");
    let _ = c.leave(h.balance);
    live_ctx(OWNER, day40, 1);
    let out = c.break_soul("1".to_string(), None);
    assert_eq!(out.tax.0, 0);
    assert_eq!(out.refund.0, DEPOSIT - SVC);
    let end = c.get_state();
    assert_eq!((end.vault.0, end.deposits.0, end.total_supply.0), (NEAR - share, 0, SEED));
    look_at_everything(&c, day40 + 1);

    live_ctx(LIVE_ME, day40, 0);
    let twice = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| c.migrate_v2()));
    assert!(twice.is_err(), "the change runs once");
}
