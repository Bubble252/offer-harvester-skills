from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any, Dict

from .adapters import LocalMockAdapter, OfferHarvesterHTTPAdapter, RunRequest, build_request_payload
from .catalog import SkillRepository, SkillRepositoryError
from .fixtures import validate_all_fixtures
from .schema import SchemaValidationError, validate_against_schema


def load_input(path: str) -> Dict[str, Any]:
    with Path(path).open("r", encoding="utf-8") as handle:
        payload = json.load(handle)
    if isinstance(payload, dict) and isinstance(payload.get("input"), dict):
        return payload["input"]
    return payload


def print_json(payload: Any) -> None:
    print(json.dumps(payload, ensure_ascii=False, indent=2, sort_keys=True))


def command_list(repository: SkillRepository) -> int:
    print_json(repository.product_skills())
    return 0


def command_validate_fixtures(repository: SkillRepository) -> int:
    failures = validate_all_fixtures(repository)
    if failures:
        print_json({"ok": False, "failures": failures})
        return 1
    print_json({"ok": True, "message": "all fixtures passed"})
    return 0


def command_build_payload(repository: SkillRepository, args: argparse.Namespace) -> int:
    payload = build_request_payload(args.skill, load_input(args.input) if args.input else {})
    validate_against_schema(payload, repository.schema(args.skill, "input"))
    print_json({"skill_id": args.skill, "candidate_only": True, "no_send": True, "payload": payload})
    return 0


def command_run(repository: SkillRepository, args: argparse.Namespace) -> int:
    payload = build_request_payload(args.skill, load_input(args.input) if args.input else {})
    if args.adapter == "mock":
        adapter = LocalMockAdapter(repository)
    else:
        adapter = OfferHarvesterHTTPAdapter(
            repository,
            base_url=args.base_url or os.environ.get("OFFER_HARVESTER_API_URL", "http://127.0.0.1:8000"),
            token=args.token or os.environ.get("OFFER_HARVESTER_PLUGIN_TOKEN", ""),
            timeout=args.timeout,
        )
    result = adapter.run(RunRequest(skill_id=args.skill, payload=payload, case_id=args.case))
    print_json(result)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="offer-harvester-skill")
    parser.add_argument("--repo-root", default="", help="Repository root containing skills/catalog.json.")
    subparsers = parser.add_subparsers(dest="command", required=True)

    subparsers.add_parser("list", help="List product Skills.")
    subparsers.add_parser("validate-fixtures", help="Validate all synthetic fixtures.")

    payload_parser = subparsers.add_parser("build-payload", help="Build and validate host request payload.")
    payload_parser.add_argument("--skill", required=True)
    payload_parser.add_argument("--input", default="")

    run_parser = subparsers.add_parser("run", help="Run a Skill through mock or Offer Harvester host adapter.")
    run_parser.add_argument("--skill", required=True)
    run_parser.add_argument("--input", default="")
    run_parser.add_argument("--adapter", choices=["mock", "http"], default="mock")
    run_parser.add_argument("--case", default="happy-path", help="Fixture case id or filename stem for mock adapter.")
    run_parser.add_argument("--base-url", default="")
    run_parser.add_argument("--token", default="")
    run_parser.add_argument("--timeout", type=float, default=30.0)
    return parser


def main(argv: Any = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        repository = SkillRepository(Path(args.repo_root) if args.repo_root else None)
        if args.command == "list":
            return command_list(repository)
        if args.command == "validate-fixtures":
            return command_validate_fixtures(repository)
        if args.command == "build-payload":
            return command_build_payload(repository, args)
        if args.command == "run":
            return command_run(repository, args)
    except (SkillRepositoryError, SchemaValidationError, OSError, ValueError) as exc:
        print("offer-harvester-skill failed: {}".format(exc), file=sys.stderr)
        return 1
    parser.print_help()
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
