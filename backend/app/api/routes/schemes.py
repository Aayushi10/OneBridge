"""Schemes discovery endpoint for OneBridge."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Query

from app.data.schemes import SCHEMES_DATA
from app.models.schemas import Scheme, SchemesResponse

router = APIRouter(prefix="/api", tags=["Schemes"])

DISCLAIMER = (
    "Demonstration dataset for Maharashtra government schemes. "
    "Potential eligibility is not guaranteed; verify current rules with the official department."
)


@router.get(
    "/schemes",
    response_model=SchemesResponse,
    summary="List curated Maharashtra government schemes",
    description="Returns curated Maharashtra government schemes with optional category and keyword filtering.",
)
async def list_schemes(
    category: Optional[str] = Query(None, description="Filter by category (e.g. pension, farmers, women, health, housing, ration)."),
    search: Optional[str] = Query(None, description="Keyword search across name, description, and tags."),
) -> SchemesResponse:
    filtered = SCHEMES_DATA

    if category and category.lower() != "all":
        cat_lower = category.lower()
        filtered = [s for s in filtered if s["category"].lower() == cat_lower]

    if search and search.strip():
        q = search.strip().lower()
        filtered = [
            s
            for s in filtered
            if q in s["name"].lower()
            or q in s["name_hindi"].lower()
            or q in s["description"].lower()
            or q in s["description_hindi"].lower()
            or any(q in tag.lower() for tag in s.get("tags", []))
        ]

    return SchemesResponse(
        total=len(filtered),
        disclaimer=DISCLAIMER,
        schemes=[Scheme(**s) for s in filtered],
    )
