import pytest
from app.services.demo_service import DEMO_REST_ID


def test_health_endpoint(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_auth_login(client):
    response = client.post("/api/auth/login", json={"email": "demo@payoutguard.ai"})
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "demo@payoutguard.ai"
    assert len(data["restaurants"]) >= 1

def test_analytics_summary(client):
    response = client.get(f"/api/analytics/summary?restaurant_id={DEMO_REST_ID}")
    assert response.status_code == 200
    data = response.json()
    assert data["total_orders_audited"] == 10
    assert float(data["total_gross_volume"]) > 0
    assert data["total_flagged_discrepancies"] > 0


def test_discrepancies_and_money_trail(client):
    response = client.get(f"/api/discrepancies?restaurant_id={DEMO_REST_ID}")
    assert response.status_code == 200
    discrepancies = response.json()
    assert len(discrepancies) == 10
    
    # Check prioritization ranking (highest score first)
    scores = [float(d["priority_score"]) for d in discrepancies]
    assert scores == sorted(scores, reverse=True)
    
    # Check signature feature: Money Trail
    disc_id = discrepancies[0]["id"]
    trail_res = client.get(f"/api/discrepancies/{disc_id}/money-trail")
    assert trail_res.status_code == 200
    trail_data = trail_res.json()
    assert len(trail_data["money_trail_steps"]) == 10
    assert len(trail_data["evidence_items"]) >= 1

def test_disputes_lifecycle_and_export(client):
    # 1. List disputes
    res = client.get(f"/api/disputes?restaurant_id={DEMO_REST_ID}")
    assert res.status_code == 200
    disputes = res.json()
    assert len(disputes) >= 1
    
    dispute_id = disputes[0]["id"]
    
    # 2. Update status to 'ready_for_submission'
    patch_res = client.patch(f"/api/disputes/{dispute_id}", json={
        "status": "ready_for_submission",
        "change_notes": "Audited by lead accountant and verified ready."
    })
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "ready_for_submission"
    
    # 3. Export dispute text letter
    export_res = client.get(f"/api/disputes/{dispute_id}/export")
    assert export_res.status_code == 200
    assert "OFFICIAL SETTLEMENT DISCREPANCY DISPUTE CLAIM" in export_res.text
    assert "SUPPORTING SOURCE EVIDENCE" in export_res.text

def test_copilot_grounded_query(client):
    # Query for specific order
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "Explain the Money Trail for ORD-DEMO-002"
    })
    assert res.status_code == 200
    data = res.json()
    assert "ORD-DEMO-002" in data["referenced_order_ids"]
    assert len(data["evidence_trail"]) >= 5
    assert data["generated_dispute_draft"] is not None

def test_copilot_largest_discrepancies(client):
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "Show the largest discrepancies this month"
    })
    assert res.status_code == 200
    data = res.json()
    assert "Highest Variance Discrepancies" in data["response"]
    assert len(data["referenced_order_ids"]) >= 1

def test_copilot_multilingual_hindi_and_marathi(client):
    # Test Hindi Query
    res_hi = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "मेरा भुगतान कम क्यों है?",
        "lang": "hi"
    })
    assert res_hi.status_code == 200
    data_hi = res_hi.json()
    assert "कमीशन" in data_hi["response"] or "पेआउट" in data_hi["response"]
    assert any("पैसा" in b["label"] or "दावे" in b["label"] for b in data_hi["action_buttons"])

    # Test Marathi Query
    res_mr = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "माझे पेमेंट कमी का आहे?",
        "lang": "mr"
    })
    assert res_mr.status_code == 200
    data_mr = res_mr.json()
    assert "कमिशन" in data_mr["response"] or "पेआउट" in data_mr["response"]
    assert any("पैसे" in b["label"] or "दावे" in b["label"] for b in data_mr["action_buttons"])


