from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / 'frontend'
import os
from dotenv import load_dotenv
load_dotenv(ROOT / '.env')
DATABASE = os.getenv('SQL_DATABASE', 'SneakerHouseDemo')
DATASET = ROOT / 'ai' / 'datasets' / 'dataset.csv'
AI_MODELS = ROOT / 'ai' / 'models'
