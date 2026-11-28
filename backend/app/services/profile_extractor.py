"""Rule-based Hindi/Hinglish/English citizen profile extractor."""
from __future__ import annotations

import re
from typing import Dict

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
    "aurangabad": "Chhatrapati Sambhajinagar",
    "sambhajinagar": "Chhatrapati Sambhajinagar",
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
    "amravati": "Amravati",
    "akola": "Akola",
    "jalgaon": "Jalgaon",
    "latur": "Latur",
    "sangli": "Sangli",
    "ratnagiri": "Ratnagiri",
    "raigad": "Raigad",
    "wardha": "Wardha",
    "yavatmal": "Yavatmal",
    "beed": "Beed",
    "nanded": "Nanded",
    "dhule": "Dhule",
    "chandrapur": "Chandrapur",
    "palghar": "Palghar",
}


def extract_profile_from_text(text: str) -> Dict[str, str]:
    """Extract structured citizen attributes from Hindi, Hinglish, or English text."""
    lower = text.lower()
    extracted: Dict[str, str] = {}

    # 1. Age
    age_patterns = [
        r"(?:umar|age|उम्र|वर्ष|saal|years?|yrs?)\s*(?:hai|is|:)?\s*(\d{1,3})",
        r"(\d{1,3})\s*(?:saal|sal|years?|yrs?|वर्ष|साल)",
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
        if any(k in lower for k in ["mahila", "woman", "female", "aurat", "rehti hoon", "महिला", "रहती हूँ"]):
            extracted["gender"] = "Female"
        elif any(k in lower for k in ["rehta hoon", "kisan hoon", "purush", "male", "रहता हूँ", "किसान हूँ"]):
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


def is_confirmation_message(text: str) -> bool:
    """Detect whether the citizen is confirming the extracted details."""
    lower = text.strip().lower()
    confirm_tokens = [
        "yes",
        "yeah",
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
        "हाँ",
        "हां",
        "सही",
        "जी",
        "ठीक",
    ]
    return any(tok == lower or re.search(rf"\b{re.escape(tok)}\b", lower) for tok in confirm_tokens)
