"""Pydantic request/response models for the transaction webhook."""

from typing import Literal

from pydantic import BaseModel, Field


class TransactionRequest(BaseModel):
    phone_number: str = Field(..., description="Sender's phone number, E.164 format")
    amount: float = Field(..., gt=0)
    hour_of_day: int = Field(..., ge=0, le=23)
    beneficiary_novelty: float = Field(
        ..., ge=0, le=1, description="0 = long-established beneficiary, 1 = brand new"
    )


class EnsembleExplanation(BaseModel):
    base_value: float
    contributions: dict[str, float]
    ranked_features: list[tuple[str, float]]


class AutoencoderExplanation(BaseModel):
    total_error: float
    threshold: float
    is_anomaly: bool
    contributions: dict[str, float]
    ranked_features: list[tuple[str, float]]


class Explanation(BaseModel):
    ensemble: EnsembleExplanation
    autoencoder: AutoencoderExplanation


class VelocityInfo(BaseModel):
    """Structuring/smurfing check: this phone number's own recent activity.
    See agent/nodes.py::check_velocity."""

    count: int
    window_minutes: int
    total_amount: float
    escalated: bool
    note: str | None
    status: str = "available"


SignalSource = Literal["live_nac", "simulated_fallback", "unavailable"]


class DecisionResponse(BaseModel):
    # Populated when the Supabase write succeeds — lets the caller (the
    # /verify page) link straight to this transaction's full reasoning
    # trace instead of the explanation only existing in this one response.
    # None on the rare Supabase-write-failed path (see api/main.py).
    id: str | None = None
    decision: Literal["approve", "step-up", "block"]
    risk_score: float
    ensemble_proba: float
    anomaly_score: float
    driving_branch: Literal["ensemble", "autoencoder", "none", "velocity"]
    signals_checked: list[str]
    signal_reasoning: str
    features: dict[str, float]
    explanation: Explanation
    velocity: VelocityInfo
    signal_provenance: dict[str, SignalSource] = Field(default_factory=dict)


class TransactionRecord(DecisionResponse):
    """A DecisionResponse plus the row's identity/storage fields, as read
    back from Supabase for the dashboard (list feed + detail view)."""

    id: str
    created_at: str
    phone_number: str
    amount: float
    hour_of_day: int
    beneficiary_novelty: float
