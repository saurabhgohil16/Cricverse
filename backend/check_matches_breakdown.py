
from database.config import engine
from sqlalchemy import text
import pandas as pd

conn = engine.connect()
matches = pd.read_sql_query("SELECT season, COUNT(*) as actual_count FROM matches GROUP BY season ORDER BY season", conn)

expected = {
    '2008': 59, '2009': 59, '2010': 60, '2011': 74, '2012': 76, '2013': 76, '2014': 60,
    '2015': 60, '2016': 60, '2017': 60, '2018': 60, '2019': 60, '2020': 60, '2021': 60,
    '2022': 74, '2023': 74, '2024': 74, '2025': 74, '2026': 74
}

missing_summary = []

for index, row in matches.iterrows():
    season = str(row['season'])
    if season.endswith('/21'):
        season = '2021' # Just in case of 2020/21
    if season == '2007/08': season = '2008'
    
    actual = row['actual_count']
    expected_count = expected.get(season, 0)
    
    if actual != expected_count:
        missing = expected_count - actual
        missing_summary.append({'season': season, 'actual': actual, 'expected': expected_count, 'missing': missing})

print("Missing Matches by Season:")
for m in missing_summary:
    print(m)

print("\nFull breakdown:")
print(matches)

