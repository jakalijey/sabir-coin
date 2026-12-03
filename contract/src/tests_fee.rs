//! The service fee: a fixed amount of NEAR for the creator on every entry and every exit.
use super::*;
use crate::tests::{acc, collect, ctx, enter, join, params, D as DAY, FEE, NEAR, START, TOKEN};
use near_sdk::mock::MockAction;
use near_sdk::test_utils::get_created_receipts;

/// 0.00583 NEAR: one Turkish lira when the fee was chosen.
const SF: u128 = 5_830_000_000_000_000_000_000;
const CREATOR: &str = "creator.testnet";

fn fresh_fee() -> Sabir {
    ctx("deployer.testnet", START, 0);
    let mut p = params();
    p.service_fee = U128(SF);
    Sabir::new(p)
}

/// NEAR leaving the contract in the call that just ran.
fn transfers() -> Vec<(String, u128)> {
    let mut out = Vec::new();
    for r in get_created_receipts() {
        for a in r.actions {
            if let MockAction::Transfer { deposit, .. } = a {
                out.push((r.receiver_id.to_string(), deposit.as_yoctonear()));
            }
        }
    }
    out
}

fn paid_to(who: &str) -> u128 {
    transfers().iter().filter(|(to, _)| to == who).map(|(_, n)| n).sum()
}

#[test]
fn the_fee_is_part_of_the_launch_parameters() {
    let c = fresh_fee();
    assert_eq!(c.get_params().service_fee.0, SF);
    assert_eq!(c.get_state().service_fees.0, 0);
}

#[test]
fn entry_pays_the_fee_and_keeps_the_rest_in_the_soul() {
    let mut c = fresh_fee();
    enter(&mut c, "a.testnet", START);
    assert_eq!(paid_to(CREATOR), SF);
    ctx("a.testnet", START + 300, 0);
    let out = c.pass_gate(None);
    assert_eq!(out.deposit.0, FEE - ENTRY_STORAGE - SF);
    assert_eq!(c.get_state().deposits.0, FEE - ENTRY_STORAGE - SF);
    assert_eq!(c.get_state().service_fees.0, SF);
    assert_eq!(c.get_state().vault.0, 0, "the fee never touches the vault");
}

#[test]
fn breaking_a_soul_pays_the_fee_from_the_refund_and_the_view_says_so() {
    let mut c = fresh_fee();
    let id = join(&mut c, "a.testnet", START);
    let deposit = FEE - ENTRY_STORAGE - SF;
    let at = START + 300 + 20 * DAY;
    ctx("a.testnet", at, 0);
    let shown = c.get_soul(id.clone()).unwrap().break_value.0;
    ctx("a.testnet", at, 1);
    let b = c.break_soul(id, None);
    let tax = deposit * 2500 / 10_000;
    assert_eq!(b.tax.0, tax);
    assert_eq!(b.service.0, SF);
    assert_eq!(b.refund.0, deposit - tax - SF);
    assert_eq!(shown, b.refund.0, "the page shows what really comes back");
    assert_eq!(paid_to("a.testnet"), deposit - tax - SF);
    assert_eq!(paid_to(CREATOR), SF);
    assert_eq!(c.get_state().vault.0, tax, "the tax goes to the vault, the fee does not");
    assert_eq!(c.get_state().service_fees.0, 2 * SF);
}

#[test]
fn forty_days_bring_back_the_deposit_less_only_the_fee() {
    let mut c = fresh_fee();
    let id = join(&mut c, "a.testnet", START);
    let deposit = FEE - ENTRY_STORAGE - SF;
    assert_eq!(deposit, 978_170_000_000_000_000_000_000);
    ctx("a.testnet", START + 40 * DAY, 1);
    let b = c.break_soul(id, None);
    assert_eq!(b.tax.0, 0);
    assert_eq!(b.refund.0, deposit - SF);
    assert_eq!(b.refund.0, 972_340_000_000_000_000_000_000);
    assert_eq!(c.get_state().vault.0, 0);
}

#[test]
fn leaving_through_the_vault_pays_the_fee_from_the_payout() {
    let mut c = fresh_fee();
    // A walker who skips at once leaves a full toll in the vault.
    enter(&mut c, "s.testnet", START);
    ctx("s.testnet", START, NEAR);
    c.pass_gate(None);
    let id = join(&mut c, "w.testnet", START);
    let at = START + 300 + 100 * DAY;
    let earned = collect(&mut c, "w.testnet", at, &id);
    assert!(earned > 0);
    ctx("w.testnet", at, 0);
    let shown = c.get_holder(acc("w.testnet")).exit_value.0;
    let vault_before = c.get_state().vault.0;
    let fees_before = c.get_state().service_fees.0;
    ctx("w.testnet", at, 1);
    let _ = c.leave(U128(earned));
    let gross = vault_before - c.get_state().vault.0;
    assert!(gross > 2 * SF);
    assert_eq!(paid_to("w.testnet"), gross - SF);
    assert_eq!(paid_to(CREATOR), SF);
    assert_eq!(shown, gross - SF, "the page shows what really comes back");
    assert_eq!(c.get_state().service_fees.0, fees_before + SF);
}

#[test]
fn a_small_exit_is_never_eaten_by_the_fee() {
    let mut c = fresh_fee();
    enter(&mut c, "s.testnet", START);
    ctx("s.testnet", START, NEAR);
    c.pass_gate(None);
    let id = join(&mut c, "w.testnet", START);
    let at = START + 300 + 100 * DAY;
    collect(&mut c, "w.testnet", at, &id);
    let fees_before = c.get_state().service_fees.0;
    let vault_before = c.get_state().vault.0;
    ctx("w.testnet", at, 1);
    let _ = c.leave(U128(TOKEN / 1000));
    let gross = vault_before - c.get_state().vault.0;
    assert!(gross > 0 && gross <= 2 * SF);
    assert_eq!(paid_to("w.testnet"), gross, "all of a small exit goes to the walker");
    assert_eq!(paid_to(CREATOR), 0);
    assert_eq!(c.get_state().service_fees.0, fees_before);
}

#[test]
fn without_a_fee_nothing_changes() {
    ctx("deployer.testnet", START, 0);
    let mut c = Sabir::new(params());
    enter(&mut c, "a.testnet", START);
    assert_eq!(paid_to(CREATOR), 0);
    ctx("a.testnet", START + 300, 0);
    assert_eq!(c.pass_gate(None).deposit.0, FEE - ENTRY_STORAGE);
    assert_eq!(c.get_state().service_fees.0, 0);
}

#[test]
#[should_panic(expected = "service_fee is too large")]
fn a_fee_above_a_tenth_of_the_entry_is_refused() {
    ctx("deployer.testnet", START, 0);
    let mut p = params();
    p.service_fee = U128(FEE / 10 + 1);
    Sabir::new(p);
}
