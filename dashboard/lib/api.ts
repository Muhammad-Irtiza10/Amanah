// Typed client for the Amanah FastAPI backend (api/main.py).

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Decision = "approve" | "step-up" | "block";
export type DrivingBranch = "ensemble" | "autoencoder" | "none" | "velocity";

export interface FeatureExplanation {
  contributions: Record<string, number>;
  ranked_features: [string, number][];
  // Ensemble-only:
  base_value?: number;
  // Autoencoder-only:
  total_error?: number;
  threshold?: number;
  is_anomaly?: boolean;
}

export interface Explanation {
  ensemble: FeatureExplanation;
  autoencoder: FeatureExplanation;
}

// Structuring/smurfing check: this phone number's own recent activity.
// See agent/nodes.py::check_velocity.
export interface VelocityInfo {
  count: number;
  window_minutes: number;
  total_amount: number;
  escalated: boolean;
  note: string | null;
  status?: string;
}

export type SignalSource = "live_nac" | "simulated_fallback" | "unavailable";

export interface DecisionResponse {
  // Populated when the Supabase write succeeded — lets the caller link to
  // this transaction's full reasoning trace. Null on the rare write-failed
  // path.
  id: string | null;
  decision: Decision;
  risk_score: number;
  ensemble_proba: number;
  anomaly_score: number;
  driving_branch: DrivingBranch;
  signals_checked: string[];
  signal_reasoning: string;
  features: Record<string, number>;
  explanation: Explanation;
  velocity: VelocityInfo;
  signal_provenance?: Record<string, SignalSource>;
}

export interface TransactionRecord extends DecisionResponse {
  id: string;
  created_at: string;
  phone_number: string;
  amount: number;
  hour_of_day: number;
  beneficiary_novelty: number;
}

export interface TransactionRequest {
  phone_number: string;
  amount: number;
  hour_of_day: number;
  beneficiary_novelty: number;
}

export async function fetchTransactions(limit = 50): Promise<TransactionRecord[]> {
  const res = await fetch(`${API_BASE_URL}/transactions?limit=${limit}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to fetch transactions: ${res.status}`);
  return res.json();
}

export async function fetchTransaction(id: string): Promise<TransactionRecord> {
  const res = await fetch(`${API_BASE_URL}/transactions/${id}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to fetch transaction ${id}: ${res.status}`);
  return res.json();
}

export async function submitTransaction(
  payload: TransactionRequest
): Promise<DecisionResponse> {
  const res = await fetch(`${API_BASE_URL}/transactions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Failed to submit transaction: ${res.status}`);
  return res.json();
}

// Demo/testing utility: clears one phone number's transaction history, so
// the velocity/structuring check starts fresh instead of seeing leftover
// transactions from an earlier test run.
export async function clearPhoneNumberHistory(phoneNumber: string): Promise<number> {
  const res = await fetch(
    `${API_BASE_URL}/transactions/by-phone?phone_number=${encodeURIComponent(phoneNumber)}`,
    { method: "DELETE" }
  );
  if (!res.ok) throw new Error(`Failed to clear history: ${res.status}`);
  const data = await res.json();
  return data.deleted;
}

// Operational health check: probes backend GET /health to determine server connectivity.
export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      cache: "no-store",
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data?.status === "ok";
  } catch {
    return false;
  }
}
