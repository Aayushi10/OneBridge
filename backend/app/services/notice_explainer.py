"""Government notice explanation service (sample + uploaded image validation)."""
from __future__ import annotations

import io
from typing import Tuple

from PIL import Image, UnidentifiedImageError

from app.models.schemas import NoticeExplanationResponse

DISCLAIMER_HI = (
    "अस्वीकरण: यह जानकारी केवल सरल समझ और प्रदर्शन उद्देश्य के लिए है। "
    "आधिकारिक पुष्टि और अपील के लिए कृपया संबंधित सरकारी कार्यालय से संपर्क करें।"
)
DISCLAIMER_EN = (
    "Disclaimer: This explanation is for informational and demonstration purposes only. "
    "Please verify deadlines and requirements with the issuing government office."
)


def explain_sample_notice(sample_id: str, language: str = "hi") -> NoticeExplanationResponse:
    if sample_id != "pension_rejection":
        raise ValueError(f"Unknown sample_id '{sample_id}'. Supported: 'pension_rejection'.")

    if language == "en":
        return NoticeExplanationResponse(
            source="sample",
            language="en",
            explanation_3_sentences=(
                "Your Widow Pension application (Ref: WP/2024/08734) from the District Social Welfare Office, Satara, has been rejected due to missing documents. "
                "Specifically, a certified copy of your husband's Death Certificate was not attached and your BPL certificate has not been renewed. "
                "You can still re-submit your application with the missing documents before 15 December 2024, after which the application will be treated as invalid."
            ),
            deadline="15 December 2024",
            is_urgent=True,
            action_steps=[
                "Obtain a certified copy of the Death Certificate from your Gram Panchayat or Municipal Office.",
                "Renew your BPL / Income Certificate at the Talathi or Tehsildar office.",
                "Submit the appeal/re-application form with all attached documents at the Taluka Social Welfare Office before 15 December 2024.",
            ],
            disclaimer=DISCLAIMER_EN,
        )

    return NoticeExplanationResponse(
        source="sample",
        language="hi",
        explanation_3_sentences=(
            "जिला समाज कल्याण अधिकारी, सातारा द्वारा आपका विधवा पेंशन आवेदन (क्रमांक WP/2024/08734) अधूरे दस्तावेजों के कारण अस्वीकार किया गया है। "
            "आवेदन के साथ पति के मृत्यु प्रमाण पत्र की सत्यापित प्रति संलग्न नहीं थी और BPL प्रमाण पत्र का नवीनीकरण भी नहीं हुआ था। "
            "आप 15 दिसंबर 2024 से पहले ये दोनों दस्तावेज़ जमा करके पुनः आवेदन कर सकती हैं, वरना आपका आवेदन अमान्य माना जाएगा।"
        ),
        deadline="15 दिसंबर 2024",
        is_urgent=True,
        action_steps=[
            "ग्राम पंचायत या नगर पालिका से पति के मृत्यु प्रमाण पत्र की सत्यापित प्रति प्राप्त करें।",
            "तलाठी या तहसीलदार कार्यालय से BPL / आय प्रमाण पत्र का नवीनीकरण करवाएं।",
            "15 दिसंबर 2024 से पहले तहसील समाज कल्याण कार्यालय में अपील फॉर्म और दस्तावेज़ जमा करें।",
        ],
        disclaimer=DISCLAIMER_HI,
    )


def validate_and_explain_uploaded_notice(
    file_bytes: bytes,
    filename: str | None,
    content_type: str | None,
    language: str = "hi",
) -> Tuple[bool, NoticeExplanationResponse | str]:
    """Validate uploaded notice image and return a structured 3-sentence explanation.

    Returns (True, NoticeExplanationResponse) on success, or (False, error_message) if unreadable.
    """
    if not file_bytes or len(file_bytes) < 64:
        return False, (
            "अपलोड की गई फ़ाइल खाली या अधूरी है। कृपया स्पष्ट फोटो अपलोड करें।"
            if language == "hi"
            else "Uploaded file is empty or too small. Please upload a clear notice image."
        )

    allowed_types = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
    if content_type and content_type.lower() not in allowed_types:
        return False, (
            f"असमर्थित फ़ाइल प्रारूप ({content_type})। कृपया JPG, PNG या WEBP इमेज अपलोड करें।"
            if language == "hi"
            else f"Unsupported file format ({content_type}). Please upload a JPG, PNG, or WEBP image."
        )

    try:
        img = Image.open(io.BytesIO(file_bytes))
        img.verify()
        img = Image.open(io.BytesIO(file_bytes))
        width, height = img.size
    except (UnidentifiedImageError, Exception):
        return False, (
            "यह इमेज पढ़ी नहीं जा सकी या खराब है। कृपया दूसरी स्पष्ट फोटो अपलोड करें।"
            if language == "hi"
            else "The uploaded image could not be read or appears corrupted. Please upload a clear photo."
        )

    if width < 100 or height < 100:
        return False, (
            "इमेज का रिज़ॉल्यूशन बहुत कम है ({width}x{height})। कृपया बड़ी और स्पष्ट फोटो अपलोड करें।"
            if language == "hi"
            else f"Image resolution is too low ({width}x{height}px) to read notice text reliably. Please upload a clearer photo."
        )

    name_hint = filename or "uploaded notice"
    if language == "en":
        return True, NoticeExplanationResponse(
            source="upload",
            language="en",
            explanation_3_sentences=(
                f"Your uploaded notice image ({name_hint}, {width}x{height}px) was received and appears to be an official communication requiring document verification. "
                "Because automated OCR is running in demonstration mode without a live vision model, specific reference numbers and dates should be checked directly on your physical letter. "
                "Please visit your nearest Maha-e-Seva Kendra or the issuing Taluka office with your Aadhaar card and original documents to confirm any listed deadline."
            ),
            deadline="Check the date printed on your notice (visit office within 15 days if unsure)",
            is_urgent=True,
            action_steps=[
                "Keep your original notice letter, Aadhaar Card, and Ration Card ready.",
                "Verify the exact submission deadline printed near the bottom of the notice.",
                "Visit your local Maha-e-Seva Kendra or issuing department office for assistance.",
            ],
            disclaimer=DISCLAIMER_EN,
        )

    return True, NoticeExplanationResponse(
        source="upload",
        language="hi",
        explanation_3_sentences=(
            f"आपकी अपलोड की गई नोटिस इमेज ({name_hint}, {width}x{height}px) प्राप्त हो गई है और यह दस्तावेज़ सत्यापन से संबंधित आधिकारिक सूचना प्रतीत होती है। "
            "चूंकि यह डेमो मोड में चल रहा है, इसलिए नोटिस पर छपा सटीक क्रमांक और अंतिम तिथि मूल पत्र पर अवश्य जांच लें। "
            "सही मार्गदर्शन के लिए अपने आधार कार्ड और मूल दस्तावेजों के साथ नजदीकी महा-ई-सेवा केंद्र या संबंधित तहसील कार्यालय में संपर्क करें।"
        ),
        deadline="नोटिस पर छपी अंतिम तिथि जांचें (अनिश्चित होने पर 15 दिनों के भीतर कार्यालय जाएं)",
        is_urgent=True,
        action_steps=[
            "मूल नोटिस पत्र, आधार कार्ड और राशन कार्ड अपने पास रखें।",
            "नोटिस के निचले हिस्से में लिखी अंतिम तिथि की जांच करें।",
            "नजदीकी महा-ई-सेवा केंद्र या संबंधित सरकारी कार्यालय में जाकर सहायता लें।",
        ],
        disclaimer=DISCLAIMER_HI,
    )
