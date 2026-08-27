from __future__ import annotations

import json
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any, Dict, Optional

from .catalog import SkillRepository
from .schema import validate_against_schema


class AdapterError(RuntimeError):
    pass


@dataclass
class RunRequest:
    skill_id: str
    payload: Dict[str, Any]
    case_id: str = "happy-path"


def ensure_candidate_boundary(result: Dict[str, Any]) -> None:
    if result.get("no_send") is not True:
        raise AdapterError("host result must preserve no_send=true")
    if result.get("requires_user_confirmation") is not True:
        raise AdapterError("host result must require user confirmation")
    if result.get("candidate_status") not in {"candidate", "needs_review", "blocked"}:
        raise AdapterError("host result has invalid candidate_status")


class LocalMockAdapter:
    def __init__(self, repository: SkillRepository):
        self.repository = repository

    def run(self, request: RunRequest) -> Dict[str, Any]:
        fixture = self.repository.load_fixture(request.skill_id, request.case_id)
        validate_against_schema(request.payload, self.repository.schema(request.skill_id, "input"))
        expected = fixture["expected_output"]
        validate_against_schema(expected, self.repository.schema(request.skill_id, "output"))
        ensure_candidate_boundary(expected)
        return {
            "adapter": "local-mock",
            "skill_id": request.skill_id,
            "request_payload": request.payload,
            "result": expected,
        }


class OfferHarvesterHTTPAdapter:
    def __init__(self, repository: SkillRepository, base_url: str, token: str = "", timeout: float = 30.0):
        self.repository = repository
        self.base_url = base_url.rstrip("/")
        self.token = token
        self.timeout = timeout

    def run(self, request: RunRequest) -> Dict[str, Any]:
        validate_against_schema(request.payload, self.repository.schema(request.skill_id, "input"))
        body = json.dumps(request.payload).encode("utf-8")
        http_request = urllib.request.Request(
            "{}/api/plugin/skills/{}/run".format(self.base_url, request.skill_id),
            data=body,
            headers=self._headers(),
            method="POST",
        )
        try:
            with urllib.request.urlopen(http_request, timeout=self.timeout) as response:
                result = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            raise AdapterError("Offer Harvester host returned HTTP {}".format(exc.code)) from exc
        except urllib.error.URLError as exc:
            raise AdapterError("Offer Harvester host is not reachable: {}".format(exc.reason)) from exc
        ensure_candidate_boundary(result)
        return {
            "adapter": "offer-harvester-http",
            "skill_id": request.skill_id,
            "request_payload": request.payload,
            "result": result,
        }

    def _headers(self) -> Dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if self.token:
            headers["X-Offer-Harvester-Plugin-Token"] = self.token
            headers["X-Offer-Harvester-Plugin-Scopes"] = "advisor:report,skill:run"
        return headers


def build_request_payload(skill_id: str, raw: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    payload = dict(raw or {})
    if skill_id == "contact-email-coach":
        return {
            "target_id": payload.get("target_id", ""),
            "advisor_id": payload.get("advisor_id", ""),
            "mode": payload.get("mode", "new"),
            "notes": payload.get("notes", ""),
        }
    if skill_id == "advisor-due-diligence":
        return {
            "advisor_id": payload.get("advisor_id", ""),
            "target_id": payload.get("target_id", ""),
            "mode": payload.get("mode", ""),
            "notes": payload.get("notes", ""),
        }
    if skill_id == "recommendation-letter-helper":
        return {
            "target_id": payload.get("target_id", ""),
            "mode": payload.get("mode", "request_and_packet"),
            "recommender_name": payload.get("recommender_name", ""),
            "relationship": payload.get("relationship", ""),
            "notes": payload.get("notes", ""),
        }
    raise AdapterError("unknown skill id: {}".format(skill_id))
