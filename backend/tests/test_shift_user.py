import io
import pytest
from fastapi.testclient import TestClient

def test_shift_user_default_demo(client: TestClient):
    """Shifting to demo@payoutguard.ai gives demo workspace with seeded cases."""
    resp = client.post("/api/auth/shift-user", json={
        "email": "demo@payoutguard.ai",
        "full_name": "Sujal"
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert data["user"]["email"] == "demo@payoutguard.ai"
    assert len(data["restaurants"]) >= 1
    assert any(r["is_demo"] for r in data["restaurants"])

def test_shift_user_fresh_scratch_workspace(client: TestClient):
    """Shifting to a fresh persona provisions a clean workspace with 0 orders."""
    resp = client.post("/api/auth/shift-user", json={
        "email": "priya.fresh@testkitchen.com",
        "full_name": "Priya Sharma",
        "fresh_workspace": True,
        "restaurant_name": "Priya's Fresh Kitchen"
    })
    assert resp.status_code == 200
    data = resp.json()
    token = data["access_token"]
    assert data["user"]["full_name"] == "Priya Sharma"
    assert len(data["restaurants"]) == 1
    fresh_rest = data["restaurants"][0]
    assert fresh_rest["is_demo"] is False
    assert "Priya" in fresh_rest["name"]

    # Verify orders in fresh restaurant are 0 (clean slate from scratch)
    headers = {"Authorization": f"Bearer {token}"}
    tx_resp = client.get(f"/api/transactions?restaurant_id={fresh_rest['id']}", headers=headers)
    assert tx_resp.status_code == 200
    tx_data = tx_resp.json()
    assert tx_data["total"] == 0

def test_upload_and_reconcile_from_scratch(client: TestClient):
    """Uploading orders and settlement CSV performs end-to-end reconciliation on fresh workspace."""
    # 1. Create fresh user
    shift_resp = client.post("/api/auth/shift-user", json={
        "email": "amit.test@scratchkitchen.com",
        "full_name": "Amit Scratch",
        "fresh_workspace": True
    })
    token = shift_resp.json()["access_token"]
    rest_id = shift_resp.json()["restaurants"][0]["id"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Upload CSV files
    orders_csv = (
        "Order ID,Order Date,Gross Amount,Restaurant Discount\n"
        "ORD-SCRATCH-1,2026-10-01,1000.00,0.00\n"
        "ORD-SCRATCH-2,2026-10-02,1500.00,100.00\n"
    )
    settlements_csv = (
        "Settlement Reference,Platform Order ID,Line Type,Gross Amount,Commission Deducted,PG Fee,GST on Services,Net Allocated Payout\n"
        "UTR-TEST-1,ORD-SCRATCH-1,order_payout,1000.00,200.00,20.00,39.60,740.40\n"
        "UTR-TEST-1,ORD-SCRATCH-2,order_payout,1500.00,450.00,28.00,86.04,835.96\n"
    )

    files = {
        "order_file": ("orders.csv", io.BytesIO(orders_csv.encode("utf-8")), "text/csv"),
        "settlement_file": ("settlements.csv", io.BytesIO(settlements_csv.encode("utf-8")), "text/csv")
    }
    data = {
        "restaurant_id": rest_id,
        "tolerance_amount": "1.00"
    }

    upload_resp = client.post(
        "/api/audits/upload-and-reconcile",
        headers=headers,
        data=data,
        files=files
    )
    assert upload_resp.status_code == 200
    audit_data = upload_resp.json()
    assert audit_data["total_orders_audited"] == 2
    assert audit_data["status"] == "completed"

    # Verify orders now exist in fresh workspace
    tx_resp = client.get(f"/api/transactions?restaurant_id={rest_id}", headers=headers)
    assert tx_resp.status_code == 200
    assert tx_resp.json()["total"] == 2
