from pathlib import Path
from typing import Any

import schemathesis

from backend.app import create_app

OPENAPI_PATH = Path(__file__).resolve().parents[2] / "api" / "generated" / "openapi.yaml"

schema = schemathesis.openapi.from_path(OPENAPI_PATH)
schema.app = create_app()


@schema.parametrize()
def test_backend_conforms_to_openapi_contract(case: schemathesis.Case[Any]) -> None:
    case.call_and_validate()
