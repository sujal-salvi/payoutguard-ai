import pytest
from app.services.demo_service import DEMO_REST_ID


def test_copilot_greeting(client):
    """Greeting should return a brief, friendly greeting, not a financial overview."""
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "Hello"
    })
    assert res.status_code == 200
    data = res.json()
    assert "Hi!" in data["response"]
    assert "help you check payments" in data["response"]
    assert len(data["response"].split(".")) <= 3  # Short, non-verbose


def test_copilot_out_of_scope(client):
    """Out of scope query receives honest, polite refusal."""
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "What is the weather today?"
    })
    assert res.status_code == 200
    data = res.json()
    assert "I'm here to help with your restaurant payments" in data["response"]
    assert "weather" not in data["response"].lower() or "can't check" in data["response"]


def test_copilot_concept_explanation(client):
    """Concept questions receive direct, clear plain-English definitions."""
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "What is commission?"
    })
    assert res.status_code == 200
    data = res.json()
    assert "Commission is the share your delivery platform charges" in data["response"]
    assert "20%" in data["response"]


def test_copilot_expected_payout_amount(client):
    """Expected payout questions return the actual database-backed amount."""
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "How much money should I receive?"
    })
    assert res.status_code == 200
    data = res.json()
    assert "7,479.66" in data["response"]
    assert "expected payment" in data["response"].lower()


def test_copilot_specific_order_ord_demo_003(client):
    """Specific order query retrieves verified facts and missing settlement explanation."""
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "Why is order ORD-DEMO-003 showing a difference?"
    })
    assert res.status_code == 200
    data = res.json()
    assert "580.52" in data["response"]
    assert "ORD-DEMO-003" in data["referenced_order_ids"]
    assert "later sample settlement report" in data["response"] or "missing" in data["response"].lower()


def test_copilot_conversation_context_followup_action(client):
    """Follow-up 'What should I do?' retains context of ORD-DEMO-003."""
    history = [
        {
            "role": "user",
            "content": "Why is order ORD-DEMO-003 showing a difference?"
        },
        {
            "role": "assistant",
            "content": "The expected payment is ₹580.52. We did not find its payment in the report checked.",
            "referenced_order_ids": ["ORD-DEMO-003"]
        }
    ]
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "What should I do?",
        "conversation_history": history
    })
    assert res.status_code == 200
    data = res.json()
    assert "ORD-DEMO-003" in data["referenced_order_ids"]
    assert "settlement report" in data["response"].lower() or "claim" in data["response"].lower()


def test_copilot_conversation_context_simplify(client):
    """Follow-up 'Explain in simple words' simplifies the previous order explanation."""
    history = [
        {
            "role": "user",
            "content": "Why is order ORD-DEMO-003 showing a difference?"
        },
        {
            "role": "assistant",
            "content": "The expected payment is ₹580.52. We did not find its payment in the report checked.",
            "referenced_order_ids": ["ORD-DEMO-003"]
        }
    ]
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "Explain in simple words",
        "conversation_history": history
    })
    assert res.status_code == 200
    data = res.json()
    assert "ORD-DEMO-003" in data["referenced_order_ids"]
    assert "simple words" in data["response"].lower() or "in short" in data["response"].lower()


def test_copilot_conversation_context_detail(client):
    """Follow-up 'Explain the deduction in detail' gives exact numbers."""
    history = [
        {
            "role": "user",
            "content": "Why is order ORD-DEMO-003 showing a difference?"
        },
        {
            "role": "assistant",
            "content": "The expected payment is ₹580.52. We did not find its payment in the report checked.",
            "referenced_order_ids": ["ORD-DEMO-003"]
        }
    ]
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "Explain the deduction in detail",
        "conversation_history": history
    })
    assert res.status_code == 200
    data = res.json()
    assert "850" in data["response"]
    assert "50" in data["response"]
    assert "170" in data["response"]
    assert "580.52" in data["response"]


def test_copilot_missing_order_honesty(client):
    """Non-existent orders are handled honestly without fabricating numbers."""
    res = client.post("/api/copilot/query", json={
        "restaurant_id": DEMO_REST_ID,
        "query": "Why is order ORD-99999 showing a difference?"
    })
    assert res.status_code == 200
    data = res.json()
    assert "couldn't find" in data["response"].lower() or "not find" in data["response"].lower()
    assert "ORD-99999" in data["response"]


def test_copilot_no_repetitive_answers(client):
    """Different questions receive distinctly different answers, not a shared template."""
    questions = [
        "Hello",
        "What is commission?",
        "How much money should I receive?",
        "Which orders need checking?",
        "What are my platform rates?",
        "What is the weather?"
    ]
    responses = []
    for q in questions:
        r = client.post("/api/copilot/query", json={
            "restaurant_id": DEMO_REST_ID,
            "query": q
        })
        assert r.status_code == 200
        responses.append(r.json()["response"])

    # Ensure all answers are unique
    assert len(set(responses)) == len(questions), "Copilot returned duplicate responses for different questions!"
