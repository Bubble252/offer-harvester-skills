from __future__ import annotations

from typing import Any, Dict, List


class SchemaValidationError(ValueError):
    pass


def validate_against_schema(payload: Dict[str, Any], schema: Dict[str, Any]) -> None:
    if schema.get("type") != "object":
        raise SchemaValidationError("only object schemas are supported")
    if not isinstance(payload, dict):
        raise SchemaValidationError("payload must be an object")
    allowed = set(schema.get("properties", {}))
    if schema.get("additionalProperties") is False:
        extra = sorted(set(payload) - allowed)
        if extra:
            raise SchemaValidationError("unexpected fields: {}".format(", ".join(extra)))
    for field in schema.get("required", []):
        if field not in payload:
            raise SchemaValidationError("missing required field: {}".format(field))
    for field, rules in schema.get("properties", {}).items():
        if field in payload:
            _validate_value(field, payload[field], rules)


def _validate_value(field: str, value: Any, rules: Dict[str, Any]) -> None:
    if "const" in rules and value != rules["const"]:
        raise SchemaValidationError("{} must be {!r}".format(field, rules["const"]))
    if "enum" in rules and value not in rules["enum"]:
        raise SchemaValidationError("{} must be one of {}".format(field, rules["enum"]))
    expected_type = rules.get("type")
    if expected_type and not _matches_type(value, expected_type):
        raise SchemaValidationError("{} must be {}".format(field, expected_type))
    if expected_type == "string" and rules.get("minLength", 0) > len(value):
        raise SchemaValidationError("{} is shorter than minLength".format(field))
    if expected_type == "array":
        item_rules = rules.get("items", {})
        for item in value:
            if item_rules:
                _validate_value("{}[]".format(field), item, item_rules)
    if expected_type == "object":
        required = rules.get("required", [])
        if required:
            for nested in required:
                if nested not in value:
                    raise SchemaValidationError("{}.{} is required".format(field, nested))


def _matches_type(value: Any, expected_type: str) -> bool:
    type_map = {
        "object": dict,
        "array": list,
        "string": str,
        "boolean": bool,
        "number": (int, float),
        "integer": int,
    }
    python_type = type_map.get(expected_type)
    if python_type is None:
        return True
    if expected_type == "number" and isinstance(value, bool):
        return False
    if expected_type == "integer" and isinstance(value, bool):
        return False
    return isinstance(value, python_type)


def collect_schema_errors(payload: Dict[str, Any], schema: Dict[str, Any]) -> List[str]:
    try:
        validate_against_schema(payload, schema)
    except SchemaValidationError as exc:
        return [str(exc)]
    return []
