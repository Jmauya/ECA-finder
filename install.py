import subprocess
import sys

packages = ["Flask", "flask-cors", "flask-sqlalchemy"]
for package in packages:
    print(f"Installing {package}...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", package])
print("All packages installed successfully!")
