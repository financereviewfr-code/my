from scoring import is_rare_domain, score_domain


def test_score_domain_basic():
    result = score_domain("example.com", {"backlinks": 12})
    assert result.score != 0
    assert "length" in result.reason


def test_rare_domain_rule():
    assert is_rare_domain("ai.com", 10)
    assert is_rare_domain("longdomain.com", 120)
