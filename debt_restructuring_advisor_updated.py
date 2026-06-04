import math
from dataclasses import dataclass, asdict
from typing import List, Dict, Tuple
import copy

import pandas as pd
import matplotlib.pyplot as plt
import streamlit as st


# -----------------------------
# Data model
# -----------------------------
@dataclass
class Debt:
    name: str
    balance: float
    annual_rate: float   # entered as percent, e.g. 22 for 22%
    current_payment: float
    debt_type: str = "General"
    months_overdue: int = 0

    @property
    def monthly_rate(self) -> float:
        return self.annual_rate / 100 / 12


# -----------------------------
# Core calculations
# -----------------------------
def calculate_disposable_income(income: float, expenses: float) -> float:
    return income - expenses


def total_current_payments(debts: List[Debt]) -> float:
    return sum(d.current_payment for d in debts if d.balance > 0)


def coverage_ratio(disposable_income: float, current_payments: float) -> float:
    if current_payments <= 0:
        return math.inf
    return disposable_income / current_payments


def affordability_status(ratio: float) -> str:
    if ratio < 1.0:
        return "Over-indebted / cannot cover current payments"
    elif ratio < 1.2:
        return "Fragile / can cover current payments but with little room"
    return "Stable / can cover current payments and accelerate repayment"


# -----------------------------
# Simulation engine
# -----------------------------
def clone_debts(debts: List[Debt]) -> List[Debt]:
    return copy.deepcopy(debts)


def validate_budget(debts: List[Debt], monthly_budget: float) -> Tuple[bool, str]:
    current_payments = total_current_payments(debts)
    if monthly_budget <= 0:
        return False, "Monthly budget available for debt repayment must be greater than zero."
    if current_payments > monthly_budget:
        return (
            False,
            f"Monthly budget (R{monthly_budget:,.2f}) is below total current payments "
            f"(R{current_payments:,.2f}). The current debts are not affordable under this budget."
        )
    return True, ""


def apply_interest(debts: List[Debt]) -> float:
    total_interest = 0.0
    for d in debts:
        if d.balance > 0:
            interest = d.balance * d.monthly_rate
            d.balance += interest
            total_interest += interest
    return total_interest


def pay_current_payments(debts: List[Debt], monthly_budget: float) -> float:
    remaining_budget = monthly_budget

    for d in debts:
        if d.balance <= 0:
            continue

        payment = min(d.current_payment, d.balance, remaining_budget)
        d.balance -= payment
        remaining_budget -= payment

        if remaining_budget <= 0:
            break

    return remaining_budget


def get_target_order(debts: List[Debt], strategy: str) -> List[Debt]:
    active = [d for d in debts if d.balance > 0]

    if strategy == "avalanche":
        # Highest rate first, then highest balance
        return sorted(active, key=lambda x: (x.monthly_rate, x.balance), reverse=True)

    if strategy == "snowball":
        # Smallest balance first, then highest rate
        return sorted(active, key=lambda x: (x.balance, -x.monthly_rate))

    raise ValueError(f"Unknown strategy: {strategy}")


def simulate_strategy(
    debts: List[Debt],
    monthly_budget: float,
    strategy: str,
    max_months: int = 600
) -> Dict:
    ok, msg = validate_budget(debts, monthly_budget)
    if not ok:
        return {
            "success": False,
            "message": msg,
            "months": None,
            "total_interest": None,
            "payoff_history": None,
            "balance_history": None
        }

    sim_debts = clone_debts(debts)
    month = 0
    total_interest = 0.0
    payoff_history = []
    balance_history = []

    while any(d.balance > 0.01 for d in sim_debts):
        month += 1
        if month > max_months:
            return {
                "success": False,
                "message": f"Simulation exceeded {max_months} months.",
                "months": None,
                "total_interest": None,
                "payoff_history": None,
                "balance_history": None
            }

        # 1. Add monthly interest
        total_interest += apply_interest(sim_debts)

        # 2. Pay current payments
        remaining_budget = pay_current_payments(sim_debts, monthly_budget)

        # 3. Allocate extra to target debts
        if remaining_budget > 0:
            targets = get_target_order(sim_debts, strategy)
            for d in targets:
                if remaining_budget <= 0:
                    break
                if d.balance <= 0:
                    continue

                extra_payment = min(d.balance, remaining_budget)
                d.balance -= extra_payment
                remaining_budget -= extra_payment

        # Clean tiny negatives due to floating point
        for d in sim_debts:
            if d.balance < 0:
                d.balance = 0.0

        total_balance = sum(d.balance for d in sim_debts)
        payoff_history.append({
            "Month": month,
            "Total Balance": total_balance
        })

        month_row = {"Month": month}
        for d in sim_debts:
            month_row[d.name] = d.balance # type: ignore
        balance_history.append(month_row)

    return {
        "success": True,
        "message": "Simulation completed successfully.",
        "months": month,
        "total_interest": total_interest,
        "payoff_history": pd.DataFrame(payoff_history),
        "balance_history": pd.DataFrame(balance_history)
    }


def required_budget_for_target_months(
    debts: List[Debt],
    strategy: str,
    target_months: int,
    lower_bound: float,
    upper_bound: float,
    max_iterations: int = 40
) -> Dict:
    """Find the lowest monthly repayment that clears the debts within target_months."""
    if target_months <= 0:
        return {"success": False, "monthly_payment": None, "message": "Target months must be greater than zero."}

    if upper_bound < lower_bound:
        return {"success": False, "monthly_payment": None, "message": "Upper bound is below the current payment level."}

    upper_result = simulate_strategy(debts, upper_bound, strategy)
    if not upper_result["success"] or upper_result["months"] > target_months:
        return {
            "success": False,
            "monthly_payment": None,
            "message": f"Not affordable within {target_months} months using the available budget."
        }

    low = lower_bound
    high = upper_bound

    for _ in range(max_iterations):
        mid = (low + high) / 2
        result = simulate_strategy(debts, mid, strategy)

        if result["success"] and result["months"] <= target_months:
            high = mid
        else:
            low = mid

    final_result = simulate_strategy(debts, high, strategy)

    return {
        "success": True,
        "monthly_payment": high,
        "months": final_result["months"],
        "total_interest": final_result["total_interest"],
        "message": "Required payment calculated successfully."
    }


def affordable_month_options(current_months: int, fastest_months: int, step: int = 3) -> List[int]:
    """Create dropdown options from the current payoff term down to the fastest affordable term."""
    if current_months <= 0 or fastest_months <= 0:
        return []

    options = list(range(current_months, fastest_months - 1, -step))
    if fastest_months not in options:
        options.append(fastest_months)

    return sorted(set(options), reverse=True)


# -----------------------------
# Consolidation estimate
# -----------------------------
def estimate_consolidation(
    debts: List[Debt],
    annual_rate: float,
    term_months: int
) -> Dict:
    total_balance = sum(d.balance for d in debts if d.balance > 0)
    monthly_rate = annual_rate / 100 / 12

    if total_balance <= 0:
        return {
            "monthly_payment": 0.0,
            "total_paid": 0.0,
            "total_interest": 0.0
        }

    if monthly_rate == 0:
        monthly_payment = total_balance / term_months
    else:
        monthly_payment = (
            total_balance * monthly_rate /
            (1 - (1 + monthly_rate) ** (-term_months))
        )

    total_paid = monthly_payment * term_months
    total_interest = total_paid - total_balance

    return {
        "monthly_payment": monthly_payment,
        "total_paid": total_paid,
        "total_interest": total_interest
    }


# -----------------------------
# Recommendation logic
# -----------------------------
def recommend_strategy(
    disposable_income: float,
    current_payments: float,
    avalanche_result: Dict,
    snowball_result: Dict
) -> str:
    ratio = coverage_ratio(disposable_income, current_payments)

    if ratio < 1.0:
        return (
            "You currently cannot cover all current payments. "
            "The priority should be restructuring, consolidation, or formal debt assistance."
        )

    if not avalanche_result["success"] and not snowball_result["success"]:
        return (
            "The current repayment setup does not look affordable under the entered budget. "
            "Consider restructuring or reviewing expenses."
        )

    if avalanche_result["success"] and snowball_result["success"]:
        if avalanche_result["total_interest"] <= snowball_result["total_interest"]:
            return (
                "Recommended: Avalanche strategy. "
                "It is likely to reduce total interest the most by attacking the highest-rate debt first."
            )
        return (
            "Recommended: Snowball strategy. "
            "It may give faster behavioural wins by clearing smaller debts sooner."
        )

    if avalanche_result["success"]:
        return "Recommended: Avalanche strategy."
    if snowball_result["success"]:
        return "Recommended: Snowball strategy."

    return "No recommendation available."


# -----------------------------
# Charts
# -----------------------------
def plot_total_balance(payoff_df: pd.DataFrame, title: str):
    fig, ax = plt.subplots(figsize=(8, 4.5))
    ax.plot(payoff_df["Month"], payoff_df["Total Balance"])
    ax.set_title(title)
    ax.set_xlabel("Month")
    ax.set_ylabel("Remaining Balance (R)")
    ax.grid(True, alpha=0.3)
    st.pyplot(fig)


def plot_debt_breakdown(balance_df: pd.DataFrame, title: str):
    fig, ax = plt.subplots(figsize=(8, 4.5))
    debt_columns = [c for c in balance_df.columns if c != "Month"]
    for col in debt_columns:
        ax.plot(balance_df["Month"], balance_df[col], label=col)

    ax.set_title(title)
    ax.set_xlabel("Month")
    ax.set_ylabel("Debt Balance (R)")
    ax.grid(True, alpha=0.3)
    ax.legend()
    st.pyplot(fig)


# -----------------------------
# Streamlit UI
# -----------------------------
st.set_page_config(page_title="Debt Restructuring Advisor", layout="wide")
st.title("Debt Restructuring Advisor")
st.caption("Educational MVP for debt repayment and restructuring guidance.")

with st.expander("Important disclaimer", expanded=False):
    st.write(
        "This tool is for educational planning only and does not constitute legal, credit, "
        "or regulated financial advice. For formal debt review or legal restructuring, "
        "please consult a qualified professional."
    )

st.header("1. Monthly Income and Expenses")

col1, col2 = st.columns(2)
with col1:
    income = st.number_input("Monthly income (R)", min_value=0.0, value=25000.0, step=500.0)
with col2:
    expenses = st.number_input("Monthly living expenses (R)", min_value=0.0, value=18000.0, step=500.0)

disposable = calculate_disposable_income(income, expenses)

st.header("2. Debt Capture")

num_debts = st.number_input("Number of debts", min_value=1, max_value=10, value=3, step=1)

debt_entries: List[Debt] = []

default_names = ["Credit Card", "Personal Loan", "Store Card", "Vehicle Finance", "Other"]
default_balances = [30000.0, 80000.0, 10000.0, 0.0, 0.0]
default_rates = [22.0, 17.0, 24.0, 14.0, 18.0]
default_current_payments = [900.0, 2100.0, 400.0, 0.0, 0.0]

for i in range(int(num_debts)):
    st.subheader(f"Debt {i + 1}")
    c1, c2, c3, c4, c5, c6 = st.columns(6)

    with c1:
        name = st.text_input(
            f"Name {i+1}",
            value=default_names[i] if i < len(default_names) else f"Debt {i+1}",
            key=f"name_{i}"
        )
    with c2:
        balance = st.number_input(
            f"Balance {i+1} (R)",
            min_value=0.0,
            value=default_balances[i] if i < len(default_balances) else 0.0,
            step=500.0,
            key=f"bal_{i}"
        )
    with c3:
        annual_rate = st.number_input(
            f"Annual rate {i+1} (%)",
            min_value=0.0,
            value=default_rates[i] if i < len(default_rates) else 18.0,
            step=0.5,
            key=f"rate_{i}"
        )
    with c4:
        current_payment = st.number_input(
            f"Current payment {i+1} (R)",
            min_value=0.0,
            value=default_current_payments[i] if i < len(default_current_payments) else 0.0,
            step=100.0,
            key=f"current_{i}"
        )
    with c5:
        debt_type = st.selectbox(
            f"Type {i+1}",
            ["General", "Credit Card", "Personal Loan", "Store Card", "Vehicle Finance", "Mortgage"],
            key=f"type_{i}"
        )
    with c6:
        months_overdue = st.number_input(
            f"Months overdue {i+1}",
            min_value=0,
            value=0,
            step=1,
            key=f"overdue_{i}"
        )

    debt_entries.append(
        Debt(
            name=name.strip() or f"Debt {i+1}",
            balance=balance,
            annual_rate=annual_rate,
            current_payment=current_payment,
            debt_type=debt_type,
            months_overdue=months_overdue
        )
    )

st.header("3. Optional Consolidation Scenario")

c1, c2 = st.columns(2)
with c1:
    consolidation_rate = st.number_input(
        "Consolidation annual rate (%)",
        min_value=0.0,
        value=16.0,
        step=0.5
    )
with c2:
    consolidation_term = st.number_input(
        "Consolidation term (months)",
        min_value=1,
        value=36,
        step=1
    )

st.header("4. Analyse")

if st.button("Analyse my debt", type="primary"):
    st.session_state["analysis_done"] = True

if st.session_state.get("analysis_done", False):
    current_payments = total_current_payments(debt_entries)
    ratio = coverage_ratio(disposable, current_payments)
    status = affordability_status(ratio)
    total_debt = sum(d.balance for d in debt_entries)

    st.subheader("Summary")
    s1, s2, s3, s4 = st.columns(4)
    s1.metric("Total Debt", f"R{total_debt:,.2f}")
    s2.metric("Disposable Income", f"R{disposable:,.2f}")
    s3.metric("Current Payments", f"R{current_payments:,.2f}")
    s4.metric("Coverage Ratio", f"{ratio:.2f}" if math.isfinite(ratio) else "∞")

    st.info(status)

    avalanche = simulate_strategy(debt_entries, disposable, "avalanche")
    snowball = simulate_strategy(debt_entries, disposable, "snowball")
    consolidation = estimate_consolidation(debt_entries, consolidation_rate, int(consolidation_term))

    recommendation = recommend_strategy(disposable, current_payments, avalanche, snowball)
    st.subheader("Recommendation")
    st.write(recommendation)

    comparison_rows = []

    if avalanche["success"]:
        comparison_rows.append({
            "Strategy": "Avalanche",
            "Success": "Yes",
            "Months to Debt-Free": avalanche["months"],
            "Monthly Instalment (R)": round(disposable, 2),
            "Total Interest (R)": round(avalanche["total_interest"], 2)
        })
    else:
        comparison_rows.append({
            "Strategy": "Avalanche",
            "Success": "No",
            "Months to Debt-Free": None,
            "Monthly Instalment (R)": None,
            "Total Interest (R)": None
        })

    if snowball["success"]:
        comparison_rows.append({
            "Strategy": "Snowball",
            "Success": "Yes",
            "Months to Debt-Free": snowball["months"],
            "Monthly Instalment (R)": round(disposable, 2),
            "Total Interest (R)": round(snowball["total_interest"], 2)
        })
    else:
        comparison_rows.append({
            "Strategy": "Snowball",
            "Success": "No",
            "Months to Debt-Free": None,
            "Monthly Instalment (R)": None,
            "Total Interest (R)": None
        })

    comparison_rows.append({
        "Strategy": f"Consolidation ({consolidation_rate:.1f}% for {int(consolidation_term)} months)",
        "Success": "Estimate only",
        "Months to Debt-Free": int(consolidation_term),
        "Monthly Instalment (R)": round(consolidation["monthly_payment"], 2),
        "Total Interest (R)": round(consolidation["total_interest"], 2)
    })

    comparison_df = pd.DataFrame(comparison_rows)
    st.subheader("Strategy Comparison")
    st.dataframe(comparison_df, use_container_width=True)

    st.subheader("Target Months and Instalment Sensitivity")
    st.caption(
        "The dropdown moves in 3-month steps. The coverage ratio is used as the affordability limit: "
        "the new instalment should not exceed your disposable income."
    )

    max_affordable_instalment = disposable
    headroom = max(0.0, max_affordable_instalment - current_payments)

    lim1, lim2, lim3 = st.columns(3)
    lim1.metric("Current Payments", f"R{current_payments:,.2f}")
    lim2.metric("Maximum Affordable Instalment", f"R{max_affordable_instalment:,.2f}")
    lim3.metric("Available Increase", f"R{headroom:,.2f}")

    sensitivity_rows = []

    for strategy_name, strategy_key, fastest_result in [
        ("Avalanche", "avalanche", avalanche),
        ("Snowball", "snowball", snowball),
    ]:
        if not fastest_result["success"]:
            st.warning(f"{strategy_name}: cannot calculate target-month sensitivity because the strategy simulation failed.")
            continue

        current_result = simulate_strategy(debt_entries, current_payments, strategy_key)
        baseline_months = current_result["months"] if current_result["success"] else fastest_result["months"]
        fastest_affordable_months = fastest_result["months"]
        month_options = affordable_month_options(baseline_months, fastest_affordable_months, step=3)

        if not month_options:
            st.warning(f"{strategy_name}: no valid month options available.")
            continue

        selected_months = st.selectbox(
            f"{strategy_name}: choose months to debt-free",
            options=month_options,
            index=0,
            key=f"{strategy_key}_target_months"
        )

        required = required_budget_for_target_months(
            debt_entries,
            strategy_key,
            int(selected_months),
            current_payments,
            max_affordable_instalment
        )

        if required["success"]:
            new_instalment = required["monthly_payment"]
            change = new_instalment - current_payments
            new_ratio = coverage_ratio(disposable, new_instalment)
            months_reduced = baseline_months - selected_months

            sensitivity_rows.append({
                "Strategy": strategy_name,
                "Selected Months": selected_months,
                "Months Reduced": months_reduced,
                "New Instalment (R)": round(new_instalment, 2),
                "Increase vs Current Payments (R)": round(change, 2),
                "Coverage Ratio After Change": round(new_ratio, 2),
                "Fastest Affordable Months": fastest_affordable_months,
            })
        else:
            sensitivity_rows.append({
                "Strategy": strategy_name,
                "Selected Months": selected_months,
                "Months Reduced": None,
                "New Instalment (R)": None,
                "Increase vs Current Payments (R)": None,
                "Coverage Ratio After Change": None,
                "Fastest Affordable Months": fastest_affordable_months,
            })
            st.warning(f"{strategy_name}: {required['message']}")

    if sensitivity_rows:
        st.dataframe(pd.DataFrame(sensitivity_rows), use_container_width=True)
        st.info(
            "Limit: you can only reduce the months down to the fastest affordable month shown above. "
            "Below that point, the required instalment would be higher than your disposable income."
        )

    st.subheader("Consolidation Estimate")
    cc1, cc2, cc3 = st.columns(3)
    cc1.metric("Monthly Payment", f"R{consolidation['monthly_payment']:,.2f}")
    cc2.metric("Total Paid", f"R{consolidation['total_paid']:,.2f}")
    cc3.metric("Total Interest", f"R{consolidation['total_interest']:,.2f}")

    if disposable < current_payments:
        st.warning(
            "Your disposable income is below your total current payments. "
            "This usually means a repayment strategy alone may not be enough."
        )

    tab1, tab2, tab3, tab4 = st.tabs([
        "Avalanche",
        "Snowball",
        "Balances",
        "Action Plan"
    ])

    with tab1:
        if avalanche["success"]:
            a1, a2 = st.columns(2)
            a1.metric("Months to Debt-Free", avalanche["months"])
            a2.metric("Total Interest", f"R{avalanche['total_interest']:,.2f}")
            plot_total_balance(avalanche["payoff_history"], "Avalanche: Total Balance Over Time")
        else:
            st.error(avalanche["message"])

    with tab2:
        if snowball["success"]:
            s1, s2 = st.columns(2)
            s1.metric("Months to Debt-Free", snowball["months"])
            s2.metric("Total Interest", f"R{snowball['total_interest']:,.2f}")
            plot_total_balance(snowball["payoff_history"], "Snowball: Total Balance Over Time")
        else:
            st.error(snowball["message"])

    with tab3:
        if avalanche["success"]:
            plot_debt_breakdown(avalanche["balance_history"], "Avalanche: Individual Debt Balances")
        if snowball["success"]:
            plot_debt_breakdown(snowball["balance_history"], "Snowball: Individual Debt Balances")

    with tab4:
        st.write("### Suggested action plan")

        if ratio < 1.0:
            st.write(
                "You are currently not covering all current debt payments from disposable income. "
                "Your first priority is reducing monthly pressure."
            )
            st.write(
                f"- Consider restructuring or consolidation if you can secure a rate near {consolidation_rate:.1f}%."
            )
            st.write("- Review expenses for immediate cuts.")
            st.write("- Consider speaking to a formal debt counsellor if arrears are already building.")
        elif ratio < 1.2:
            st.write(
                "You can cover current payments, but your budget is tight. "
                "A small shock could push you into arrears."
            )
            st.write("- Keep a small emergency buffer if possible.")
            st.write("- Avoid taking new credit.")
            st.write("- Focus on the recommended payoff strategy consistently.")
        else:
            st.write(
                "You appear able to cover current payments and accelerate debt repayment."
            )
            st.write("- Follow the recommended strategy consistently.")
            st.write("- Increase monthly repayment whenever income improves.")
            st.write("- After debt is cleared, redirect the same amount into savings or investments.")

        st.write("### Plain-language summary")
        st.write(
            f"You entered total debt of R{total_debt:,.2f}. "
            f"Your disposable income is R{disposable:,.2f} per month, "
            f"and your current debt payments total R{current_payments:,.2f}. "
            f"This gives a coverage ratio of {ratio:.2f}."
            if math.isfinite(ratio)
            else
            f"You entered total debt of R{total_debt:,.2f}. "
            f"Your disposable income is R{disposable:,.2f} per month."
        )

        if avalanche["success"] and snowball["success"]:
            better = "Avalanche" if avalanche["total_interest"] <= snowball["total_interest"] else "Snowball"
            st.write(
                f"Between the two simulated repayment strategies, {better} looks stronger for your current numbers."
            )

# -----------------------------
# Footer
# -----------------------------
st.markdown("---")
st.caption("Version 1 MVP: affordability check, payoff simulation, comparison, and simple recommendation engine.")