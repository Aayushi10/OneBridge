"""Scheme matching engine for Maharashtra government schemes."""
from __future__ import annotations

from typing import Any, Dict, List

from app.data.schemes import SCHEMES_BY_ID
from app.models.schemas import SchemeMatch


def _parse_age(age_str: str | None) -> int | None:
    if not age_str:
        return None
    digits = "".join(ch for ch in age_str if ch.isdigit())
    return int(digits) if digits else None


def match_schemes(profile: Dict[str, str], language: str = "hi") -> List[SchemeMatch]:
    """Match confirmed citizen profile attributes against curated Maharashtra schemes.

    Only returns potential eligibility; never guarantees approval without official verification.
    """
    age = _parse_age(profile.get("age"))
    district = profile.get("district", "Maharashtra")
    marital_status = (profile.get("marital_status") or "").lower()
    occupation = (profile.get("occupation") or "").lower()
    gender = (profile.get("gender") or "").lower()
    landholding = profile.get("landholding")
    bpl = (profile.get("bpl_card") or "").lower()

    matches: List[SchemeMatch] = []

    def add_match(scheme_id: str, why_hi: str, why_en: str) -> None:
        raw: Dict[str, Any] | None = SCHEMES_BY_ID.get(scheme_id)
        if not raw:
            return
        matches.append(
            SchemeMatch(
                scheme_id=raw["scheme_id"],
                name=raw["name"],
                name_hindi=raw["name_hindi"],
                benefit=raw["benefit_amount"],
                why_qualify=why_hi if language == "hi" else why_en,
                eligibility_status="Potential Eligibility — Not Guaranteed",
                eligibility_summary=raw["eligibility_criteria"],
                documents=raw["required_documents"],
                application_procedure=raw["application_procedure"],
                application_link=raw["official_link"],
                department=raw["department"],
                last_verified=raw["last_verified"],
            )
        )

    # 1. Widow Pension
    if marital_status == "widowed":
        add_match(
            "widow-pension",
            f"आप {district} की निवासी हैं और विधवा हैं (उम्र: {age or 'उल्लिखित'}), इसलिए आप विधवा पेंशन योजना के लिए संभावित रूप से पात्र हो सकती हैं।",
            f"As a widowed resident of {district}" + (f" aged {age}" if age else "") + ", you may potentially qualify for the Widow Pension Scheme subject to income/BPL verification.",
        )

    # 2. Senior Citizen Pension
    if age is not None and age >= 60:
        add_match(
            "senior-citizen-pension",
            f"आपकी उम्र {age} वर्ष है (60 वर्ष से अधिक), इसलिए आप वृद्धावस्था पेंशन / श्रवणबाळ सेवा योजना के लिए संभावित रूप से पात्र हो सकती हैं।",
            f"At age {age} (60+ years), you may potentially qualify for Old Age Pension / Shravanbal Seva subject to income/BPL norms.",
        )

    # 3. Farmer schemes
    if occupation == "farmer" or landholding:
        land_txt = landholding or "कृषि भूमि"
        add_match(
            "pm-kisan",
            f"आप {district} के किसान हैं और आपके पास {land_txt} है, इसलिए आप PM-KISAN और नमो शेतकरी योजना के लिए संभावित रूप से पात्र हो सकते हैं।",
            f"As a farmer in {district} with {landholding or 'agricultural land'}, you may potentially qualify for PM-KISAN and Maharashtra's Namo Shetkari Mahasanman Nidhi.",
        )
        add_match(
            "kisan-credit-card",
            f"{district} में खेती के खर्चों के लिए कम ब्याज दर पर ऋण हेतु आप किसान क्रेडिट कार्ड (KCC) के लिए संभावित रूप से पात्र हो सकते हैं।",
            f"As a cultivating farmer in {district}, you may potentially qualify for a Kisan Credit Card (KCC) for low-interest crop credit.",
        )

    # 4. Ladki Bahin (Women 21-65)
    if gender == "female" and (age is None or 21 <= age <= 65):
        add_match(
            "ladki-bahin",
            f"महाराष्ट्र ({district}) की महिला नागरिक होने के नाते (21–65 वर्ष), यदि पारिवारिक आय ₹2.5 लाख से कम है तो आप लाडकी बहीण योजना के लिए पात्र हो सकती हैं।",
            f"As a woman resident of {district} aged 21–65, you may potentially qualify for Mukhyamantri Majhi Ladki Bahin Yojana if family income is below ₹2.5 lakh.",
        )

    # 5. Health & Ration for BPL or general low-income fallback
    if bpl == "yes" or not matches:
        add_match(
            "mahatma-phule-health",
            "यदि आपके पास पीला या नारंगी राशन कार्ड है, तो आप महात्मा फुले जन आरोग्य योजना के तहत कैशलेस अस्पताल उपचार के लिए संभावित रूप से पात्र हैं।",
            "If you hold a Yellow or Orange Ration Card in Maharashtra, you may potentially qualify for cashless hospitalization under MJPJAY.",
        )

    if bpl == "yes":
        add_match(
            "annapurna-ration",
            "BPL / अंत्योदय श्रेणी में होने के कारण आप राशन एवं अन्नपूर्णा योजना के तहत रियायती खाद्यान्न के लिए संभावित रूप से पात्र हैं।",
            "With a BPL / Antyodaya card, you may potentially qualify for subsidized food grains under NFSA / Annapurna.",
        )

    return matches
