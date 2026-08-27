from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Optional


class SkillRepositoryError(ValueError):
    pass


class SkillRepository:
    def __init__(self, root: Optional[Path] = None):
        self.root = self._resolve_root(root)

    @staticmethod
    def _resolve_root(root: Optional[Path]) -> Path:
        candidates = []
        if root is not None:
            candidates.append(Path(root))
        candidates.append(Path.cwd())
        candidates.append(Path(__file__).resolve().parents[2])
        for candidate in candidates:
            if (candidate / "skills" / "catalog.json").exists():
                return candidate
        raise SkillRepositoryError("skills/catalog.json not found; run from the repository root")

    def load_json(self, relative_path: str) -> Dict[str, Any]:
        path = self.root / relative_path
        if not path.exists():
            raise SkillRepositoryError("missing JSON file: {}".format(relative_path))
        with path.open("r", encoding="utf-8") as handle:
            return json.load(handle)

    def catalog(self) -> Dict[str, Any]:
        return self.load_json("skills/catalog.json")

    def product_skills(self) -> List[Dict[str, Any]]:
        return [
            item
            for item in self.catalog().get("skills", [])
            if item.get("category") == "product"
        ]

    def get_skill(self, skill_id: str) -> Dict[str, Any]:
        for item in self.product_skills():
            if item.get("skill_id") == skill_id:
                return item
        raise SkillRepositoryError("unknown product skill: {}".format(skill_id))

    def skill_dir(self, skill_id: str) -> Path:
        return self.root / self.get_skill(skill_id)["path"]

    def manifest(self, skill_id: str) -> Dict[str, Any]:
        return self.load_json(self.get_skill(skill_id)["manifest"])

    def schema(self, skill_id: str, schema_kind: str) -> Dict[str, Any]:
        manifest = self.manifest(skill_id)
        key = "{}_schema".format(schema_kind)
        if key not in manifest.get("paths", {}):
            raise SkillRepositoryError("unknown schema kind: {}".format(schema_kind))
        path = self.skill_dir(skill_id) / manifest["paths"][key]
        with path.open("r", encoding="utf-8") as handle:
            return json.load(handle)

    def fixture_paths(self, skill_id: str) -> List[Path]:
        manifest = self.manifest(skill_id)
        fixture_dir = self.skill_dir(skill_id) / manifest["paths"]["fixtures"]
        return sorted(fixture_dir.glob("*.json"))

    def load_fixture(self, skill_id: str, case_id: str) -> Dict[str, Any]:
        for path in self.fixture_paths(skill_id):
            with path.open("r", encoding="utf-8") as handle:
                fixture = json.load(handle)
            if fixture.get("case_id") == case_id or path.stem == case_id:
                return fixture
        raise SkillRepositoryError("fixture not found for {}: {}".format(skill_id, case_id))
