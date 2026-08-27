from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from offer_harvester_skills.adapters import (  # noqa: E402
    LocalMockAdapter,
    OfferHarvesterHTTPAdapter,
    RunRequest,
    build_request_payload,
)
from offer_harvester_skills.catalog import SkillRepository  # noqa: E402
from offer_harvester_skills.fixtures import validate_all_fixtures  # noqa: E402
from offer_harvester_skills.schema import SchemaValidationError, validate_against_schema  # noqa: E402


class FakeResponse:
    def __init__(self, payload):
        self.payload = payload

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False

    def read(self):
        return json.dumps(self.payload).encode("utf-8")


class RunnerTests(unittest.TestCase):
    def setUp(self):
        self.repository = SkillRepository(ROOT)

    def test_catalog_loads_three_product_skills(self):
        skills = self.repository.product_skills()
        self.assertEqual(
            {"contact-email-coach", "advisor-due-diligence", "recommendation-letter-helper"},
            {item["skill_id"] for item in skills},
        )

    def test_fixtures_validate_against_schemas(self):
        self.assertEqual({}, validate_all_fixtures(self.repository))

    def test_payload_builder_matches_host_skill_execution_request_shape(self):
        payload = build_request_payload(
            "contact-email-coach",
            {"target_id": "target_demo", "mode": "follow_up", "ignored": "not forwarded"},
        )
        self.assertEqual(
            {
                "target_id": "target_demo",
                "advisor_id": "",
                "mode": "follow_up",
                "notes": "",
            },
            payload,
        )
        validate_against_schema(payload, self.repository.schema("contact-email-coach", "input"))

    def test_input_schema_rejects_unknown_fields(self):
        with self.assertRaises(SchemaValidationError):
            validate_against_schema(
                {"target_id": "target_demo", "unexpected": True},
                self.repository.schema("contact-email-coach", "input"),
            )

    def test_local_mock_adapter_returns_no_send_candidate(self):
        adapter = LocalMockAdapter(self.repository)
        payload = build_request_payload(
            "recommendation-letter-helper",
            {
                "target_id": "target_synthetic_rec_001",
                "recommender_name": "Synthetic Recommender",
                "relationship": "course instructor",
            },
        )
        result = adapter.run(
            RunRequest(
                skill_id="recommendation-letter-helper",
                payload=payload,
                case_id="recommendation-happy-path",
            )
        )
        self.assertEqual("local-mock", result["adapter"])
        self.assertTrue(result["result"]["no_send"])
        self.assertTrue(result["result"]["requires_user_confirmation"])
        self.assertEqual("candidate", result["result"]["candidate_status"])

    def test_http_adapter_calls_offer_harvester_plugin_candidate_endpoint(self):
        response_payload = {
            "skill_id": "advisor-due-diligence",
            "candidate_status": "candidate",
            "requires_user_confirmation": True,
            "no_send": True,
            "risk_tags": [],
            "output": {},
        }
        payload = build_request_payload("advisor-due-diligence", {"advisor_id": "advisor_demo"})
        adapter = OfferHarvesterHTTPAdapter(
            self.repository,
            "http://127.0.0.1:8000/",
            token="demo-token",
            timeout=1.0,
        )
        with patch("urllib.request.urlopen", return_value=FakeResponse(response_payload)) as mocked:
            result = adapter.run(RunRequest(skill_id="advisor-due-diligence", payload=payload))

        request = mocked.call_args[0][0]
        self.assertEqual(
            "http://127.0.0.1:8000/api/plugin/skills/advisor-due-diligence/run",
            request.full_url,
        )
        self.assertEqual("demo-token", request.headers["X-offer-harvester-plugin-token"])
        self.assertEqual("offer-harvester-http", result["adapter"])
        self.assertTrue(result["result"]["no_send"])


if __name__ == "__main__":
    unittest.main()
