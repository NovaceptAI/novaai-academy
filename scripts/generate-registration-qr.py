"""Generate print-ready registration QR assets. Requires qrcode[pil]."""
from pathlib import Path
import qrcode
from qrcode.image.svg import SvgPathFillImage

url = "https://academy.novaceptai.com/#register"
output = Path(__file__).resolve().parents[1] / "public/downloads"
output.mkdir(exist_ok=True)
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, box_size=24, border=4)
qr.add_data(url)
qr.make(fit=True)
qr.make_image(fill_color="black", back_color="white").save(output / "NovaAI_Academy_Registration_QR.png")
qr.make_image(image_factory=SvgPathFillImage).save(output / "NovaAI_Academy_Registration_QR.svg")
print(url)
