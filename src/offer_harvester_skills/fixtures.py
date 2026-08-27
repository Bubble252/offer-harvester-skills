from __future__ import annotations

from typing import Any, Dict, List

from .catalog import SkillRepository
from .schema import collect_schema_errors


def validate_fixture(repository: SkillRepository, skill_id: str, fixture: Dict[str, Any]) -> List[str]:
    errors = []
    if fixture.get("fixture_kind") != "synthetic_product_skill_contract":
        errors.append("fixture_kind must be synthetic_product_skill_contract")
    if fixture.get("synthetic") is not True:
        errors.append("fixture must be marked synthetic")
    if fixture.get("skill_id") != skill_id:
        errors.append("fixture skill_id mismatch")
    input_payload = fixture.get("input", {})
    output_payload = fixture.get("expected_output", {})
    input_errors = collect_schema_errors(input_payload, repository.schema(skill_id, "input"))
    if output_payload.get("candidate_status") != "blocked":
        errors.extend("input: {}".format(error) for error in input_errors)
    errors.extend(
        "output: {}".format(error)
        for error in collect_schema_errors(output_payload, repository.schema(skill_id, "output"))
    )
    if output_payload.get("no_send") is not True:
        errors.append("expected output must be no_send")
    if output_payload.get("requires_user_confirmation") is not True:
        errors.append("expected output must require user confirmation")
    return errors


def validate_all_fixtures(repository: SkillRepository) -> Dict[str, List[str]]:
    failures = {}
    for item in repository.product_skills():
        skill_id = item["skill_id"]
        for path in repository.fixture_paths(skill_id):
            fixture = repository.load_json(str(path.relative_to(repository.root)))
            errors = validate_fixture(repository, skill_id, fixture)
            if errors:
                failures[str(path.relative_to(repository.root))] = errors
    return failures
