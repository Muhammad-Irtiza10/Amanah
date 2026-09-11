"""LangGraph state graph for the Amanah orchestration agent.

transaction -> decide_signals (LLM) -> fetch_signals (NaC + cache fallback)
-> run_risk_engine (ml/risk_engine.py) -> check_velocity (structuring/
smurfing escalation, agent/nodes.py) -> decision.

Per PROJECT_BRIEF.md section 4 step 4.

Run with: python agent/graph.py to process one sample transaction end-to-end.
Requires GROQ_API_KEY (and GEMINI_API_KEY as fallback) in .env.
"""

import sys
from pathlib import Path
from typing import TypedDict

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.stdout.reconfigure(encoding="utf-8")

from langgraph.graph import END, StateGraph

from agent.nodes import check_velocity, decide_signals, fetch_signals, run_risk_engine


class AgentState(TypedDict, total=False):
    transaction: dict
    signals_to_check: list[str]
    signal_reasoning: str
    signals: dict
    signal_provenance: dict[str, str]
    result: dict


def build_graph():
    graph = StateGraph(AgentState)
    graph.add_node("decide_signals", decide_signals)
    graph.add_node("fetch_signals", fetch_signals)
    graph.add_node("run_risk_engine", run_risk_engine)
    graph.add_node("check_velocity", check_velocity)

    graph.set_entry_point("decide_signals")
    graph.add_edge("decide_signals", "fetch_signals")
    graph.add_edge("fetch_signals", "run_risk_engine")
    graph.add_edge("run_risk_engine", "check_velocity")
    graph.add_edge("check_velocity", END)

    return graph.compile()


def process_transaction(transaction: dict) -> dict:
    """transaction: {"phone_number": str, "amount": float, "hour_of_day": int,
    "beneficiary_novelty": float}"""
    app = build_graph()
    return app.invoke({"transaction": transaction})


def main() -> None:
    sample_transaction = {
        "phone_number": "+99999991000",
        "amount": 2500,
        "hour_of_day": 2,
        "beneficiary_novelty": 0.95,
    }

    final_state = process_transaction(sample_transaction)

    print("signals_to_check:", final_state["signals_to_check"])
    print("reasoning:", final_state["signal_reasoning"])
    print("collected signals:", final_state["signals"])
    result = final_state["result"]
    print(f"\ndecision={result['decision']}  risk_score={result['risk_score']:.3f}")


if __name__ == "__main__":
    main()
