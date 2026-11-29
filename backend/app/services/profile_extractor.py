"""Hindi/Hinglish/English citizen profile extractor (regex + optional Gemini NLU)."""
from __future__ import annotations

import json
import logging
import re
from typing import Dict

from app.core.config import get_settings

log = logging.getLogger(__name__)

MAHARASHTRA_DISTRICTS = {
    "satara": "Satara",
    "सातारा": "Satara",
    "nashik": "Nashik",
    "नाशिक": "Nashik",
    "नासिक": "Nashik",
    "pune": "Pune",
    "पुणे": "Pune",
    "mumbai": "Mumbai",
    "मुंबई": "Mumbai",
    "nagpur": "Nagpur",
    "नागपुर": "Nagpur",
    "नागपूर": "Nagpur",
    "aurangabad": "Chhatrapati Sambhajinagar",
    "sambhajinagar": "Chhatrapati Sambhajinagar",
    "संभाजीनगर": "Chhatrapati Sambhajinagar",
    "औरंगाबाद": "Chhatrapati Sambhajinagar",
    "kolhapur": "Kolhapur",
    "कोल्हापूर": "Kolhapur",
    "कोल्हापुर": "Kolhapur",
    "solapur": "Solapur",
    "सोलापूर": "Solapur",
    "सोलापुर": "Solapur",
    "thane": "Thane",
    "ठाणे": "Thane",
    "ahmednagar": "Ahilyanagar",
    "ahilyanagar": "Ahilyanagar",
    "अहमदनगर": "Ahilyanagar",
    "अहिल्यानगर": "Ahilyanagar",
    "amravati": "Amravati",
    "अमरावती": "Amravati",
    "akola": "Akola",
    "अकोला": "Akola",
    "jalgaon": "Jalgaon",
    "जलगांव": "Jalgaon",
    "जळगाव": "Jalgaon",
    "latur": "Latur",
    "लातूर": "Latur",
    "लातुर": "Latur",
    "sangli": "Sangli",
    "सांगली": "Sangli",
    "ratnagiri": "Ratnagiri",
    "रत्नागिरी": "Ratnagiri",
    "raigad": "Raigad",
    "रायगढ़": "Raigad",
    "रायगड": "Raigad",
    "wardha": "Wardha",
    "वर्धा": "Wardha",
    "yavatmal": "Yavatmal",
    "यवतमाल": "Yavatmal",
    "beed": "Beed",
    "बीड": "Beed",
    "nanded": "Nanded",
    "नांदेड़": "Nanded",
    "नांदेड": "Nanded",
    "dhule": "Dhule",
    "धुले": "Dhule",
    "धुळे": "Dhule",
    "chandrapur": "Chandrapur",
    "चंद्रपुर": "Chandrapur",
    "चंद्रपूर": "Chandrapur",
    "palghar": "Palghar",
    "पालघर": "Palghar",
    "buldhana": "Buldhana",
    "बुलढाणा": "Buldhana",
    "washim": "Washim",
    "वाशिम": "Washim",
    "osmanabad": "Dharashiv",
    "dharashiv": "Dharashiv",
    "धाराशिव": "Dharashiv",
    "उस्मानाबाद": "Dharashiv",
    "parbhani": "Parbhani",
    "परभणी": "Parbhani",
    "hingoli": "Hingoli",
    "हिंगोली": "Hingoli",
    "jalna": "Jalna",
    "जालना": "Jalna",
    "nandurbar": "Nandurbar",
    "नंदुरबार": "Nandurbar",
    "bhandara": "Bhandara",
    "भंडारा": "Bhandara",
    "gondia": "Gondia",
    "गोंदिया": "Gondia",
    "gadchiroli": "Gadchiroli",
    "गडचिरोली": "Gadchiroli",
    "sindhudurg": "Sindhudurg",
    "सिंधुदुर्ग": "Sindhudurg",
}


def extract_profile_from_text(text: str) -> Dict[str, str]:
    """Extract structured citizen attributes from Hindi, Hinglish, or English text."""
    lower = text.lower()
    extracted: Dict[str, str] = {}

    # 1. Age
    age_patterns = [
        r"(?:umar|age|उम्र|आयु|वर्ष|saal|years?|yrs?)\s*(?:hai|is|:)?\s*(\d{1,3})",
        r"(\d{1,3})\s*(?:saal|sal|years?|yrs?|वर्ष|साल)",
        r"\bi(?:'m| am)\s+(\d{1,3})\b",
    ]
    for pattern in age_patterns:
        match = re.search(pattern, lower)
        if match:
            age_val = int(match.group(1))
            if 1 <= age_val <= 115:
                extracted["age"] = str(age_val)
                break

    # 2. District
    for key, canonical in MAHARASHTRA_DISTRICTS.items():
        if key in lower:
            extracted["district"] = canonical
            break

    # 3. Marital status & gender hints
    widow_keywords = [
        "mere pati nahi",
        "pati nahi",
        "pati guzar",
        "widow",
        "vidhwa",
        "विधवा",
        "पति नहीं",
        "पति का देहांत",
    ]
    if any(k in lower for k in widow_keywords):
        extracted["marital_status"] = "Widowed"
        extracted["gender"] = "Female"
    elif any(k in lower for k in ["married", "शादीशुदा", "विवाहित"]):
        extracted["marital_status"] = "Married"

    if "gender" not in extracted:
        if any(k in lower for k in ["mahila", "woman", "female", "aurat", "rehti hoon", "महिला", "रहती हूँ", "रहती हूं"]):
            extracted["gender"] = "Female"
        elif any(k in lower for k in ["rehta hoon", "kisan hoon", "purush", "male", "रहता हूँ", "रहता हूं", "किसान हूँ", "किसान हूं"]):
            extracted["gender"] = "Male"

    # 4. Occupation
    if any(k in lower for k in ["kisan", "farmer", "kheti", "किसान", "खेती", "कृषि"]):
        extracted["occupation"] = "Farmer"
    elif any(k in lower for k in ["mazdoor", "labour", "worker", "मजदूर", "कामगार"]):
        extracted["occupation"] = "Daily Wage Worker"
    elif any(k in lower for k in ["student", "padhai", "छात्र", "विद्यार्थी"]):
        extracted["occupation"] = "Student"

    # 5. Landholding
    land_match = re.search(
        r"(\d+(?:\.\d+)?)\s*(?:acre|acres|एकड़|एकड|hectare|हेक्टेयर|guntha|गुंठा)",
        lower,
    )
    if land_match:
        unit = "hectare" if ("hectare" in land_match.group(0) or "हेक्टेयर" in land_match.group(0)) else "acre"
        extracted["landholding"] = f"{land_match.group(1)} {unit}"

    # 6. Annual income
    lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|लाख)", lower)
    thousand_match = re.search(r"(\d+(?:,\d+)*)\s*(?:hazar|thousand|हज़ार|हजार)", lower)
    if lakh_match:
        val = float(lakh_match.group(1)) * 100000
        extracted["annual_income"] = f"₹{int(val):,}"
    elif thousand_match:
        val = int(thousand_match.group(1).replace(",", "")) * 1000
        extracted["annual_income"] = f"₹{val:,}"

    # 7. BPL / Ration card
    if any(k in lower for k in ["bpl", "garibi rekha", "गरीबी रेखा", "yellow ration", "पीला राशन", "antyodaya", "अंत्योदय"]):
        extracted["bpl_card"] = "Yes"

    return extracted


def extract_profile_smart(text: str) -> Dict[str, str]:
    """Run fast regex extraction first, and enrich with Gemini NLU if available."""
    extracted = extract_profile_from_text(text)
    settings = get_settings()
    if not settings.gemini_api_key or len(text.strip()) < 4:
        return extracted

    # Only call Gemini for extraction if regex found fewer than 2 fields
    # and the text looks like it contains personal details (not a simple 'yes'/'haan')
    if len(extracted) >= 2 or is_confirmation_message(text):
        return extracted

    try:
        from google import genai  # type: ignore
        from google.genai import types  # type: ignore

        client = genai.Client(
            api_key=settings.gemini_api_key,
            http_options=types.HttpOptions(
                timeout=3500,
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
        )
        prompt = (
            "Extract any citizen profile attributes from this Maharashtra citizen message. "
            "Return ONLY a JSON object with keys from: "
            "age, district, marital_status, occupation, annual_income, landholding, gender, bpl_card. "
            "Use null or omit keys not mentioned. Do not guess or invent values.\n"
            f"Message: {text}"
        )
        resp = client.models.generate_content(model="gemini-3.8-flash", contents=prompt)
        raw = (resp.text or "").strip()
        # Strip markdown fences if present
        if raw.startswith("```"):
            raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw, flags=re.DOTALL).strip()
        parsed = json.loads(raw)
        if isinstance(parsed, dict):
            allowed = {
                "age", "district", "marital_status", "occupation",
                "annual_income", "landholding", "gender", "bpl_card",
            }
            for k, v in parsed.items():
                if k in allowed and v is not None and str(v).strip() and k not in extracted:
                    extracted[k] = str(v).strip()
    except Exception as exc:
        log.debug("Gemini profile extraction skipped/failed: %s", exc)

    return extracted


def is_confirmation_message(text: str) -> bool:
    """Detect whether the citizen is confirming the extracted details."""
    lower = text.strip().lower()
    if not lower:
        return False
    confirm_tokens = [
        "yes",
        "yeah",
        "yep",
        "correct",
        "right",
        "confirm",
        "ok",
        "okay",
        "haan",
        "han",
        "ha",
        "sahi",
        "bilkul",
        "theek",
        "thik",
        "ji haan",
        "हाँ",
        "हां",
        "सही",
        "जी",
        "ठीक",
        "बिल्कुल",
    ]
    # Split on whitespace and common punctuation so Devanagari combining marks work cleanly
    tokens = set(re.split(r"[\s,।.!?]+", lower))
    return any(tok in tokens or tok == lower for tok in confirm_tokens)
