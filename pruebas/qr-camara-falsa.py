# Genera los vídeos de «cámara falsa» que usa test-7c-demo.py (necesita opencv-contrib-python y ffmpeg).
#   python3 qr-camara-falsa.py  → /tmp/qrt/good.y4m (QR de sala ?pin=123456) y bad.y4m (texto suelto)
# Además: cd /tmp/qrt && npm i jsqr   (el test sirve jsQR en local porque el entorno no llega a jsDelivr)
import cv2, os, subprocess
os.makedirs("/tmp/qrt", exist_ok=True)
for txt, name in (("http://localhost:8765/index.html?pin=123456", "good"), ("hola mundo", "bad")):
    q = cv2.QRCodeEncoder.create().encode(txt); q = cv2.resize(q, (360, 360), interpolation=cv2.INTER_NEAREST)
    q = cv2.copyMakeBorder(q, 60, 60, 140, 140, cv2.BORDER_CONSTANT, value=255); cv2.imwrite(f"/tmp/qrt/{name}.png", q)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-loop", "1", "-i", f"/tmp/qrt/{name}.png", "-t", "4", "-r", "10", "-pix_fmt", "yuv420p", f"/tmp/qrt/{name}.y4m"], check=True)
