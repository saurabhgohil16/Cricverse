import sys

content = open('backend/services/statistics.py', 'r').read()

search1 = '''            if season and season != 'All':
                trend_query += " AND m.season = :season"
            trend_query += " GROUP BY m.id, m.date, m.season ORDER BY m.date"

            with self.db.connection() as conn:
                bat_df = pd.read_sql(text(bat_query), conn, params=params)
                bowl_df = pd.read_sql(text(bowl_query), conn, params=params)
                trend_df = pd.read_sql(text(trend_query), conn, params=params)'''

replace1 = '''            if season and season != 'All':
                trend_query += " AND m.season = :season"
            trend_query += " GROUP BY m.id, m.date, m.season ORDER BY m.date"

            # 4. Bowling Trend Data
            bowl_trend_query = """
            SELECT 
                m.date, m.season, 
                SUM(CASE WHEN d.is_wicket = 1 AND d.dismissal_kind NOT IN ('run out', 'retired hurt', 'obstructing the field') THEN 1 ELSE 0 END) as wickets,
                SUM(d.total_runs) as runs_conceded,
                COUNT(CASE WHEN d.is_wides = 0 AND d.is_noballs = 0 THEN 1 END) as legal_balls
            FROM deliveries d
            JOIN matches m ON d.match_id = m.id
            WHERE d.bowler_id = :player_id
            """
            if season and season != 'All':
                bowl_trend_query += " AND m.season = :season"
            bowl_trend_query += " GROUP BY m.id, m.date, m.season ORDER BY m.date"

            with self.db.connection() as conn:
                bat_df = pd.read_sql(text(bat_query), conn, params=params)
                bowl_df = pd.read_sql(text(bowl_query), conn, params=params)
                trend_df = pd.read_sql(text(trend_query), conn, params=params)
                bowl_trend_df = pd.read_sql(text(bowl_trend_query), conn, params=params)'''

search2 = '''                trend_records.append({
                    'date': str(row['date']),
                    'season': row['season'],
                    'runs': tr_runs,
                    'balls': tr_balls,
                    'strike_rate': tr_sr
                })

            return {
                'runs': runs,
                'highest_score': highest,
                'average': avg,
                'strike_rate': sr,
                'wickets': wickets,
                'economy': eco,
                'trend': trend_records
            }'''

replace2 = '''                trend_records.append({
                    'date': str(row['date']),
                    'season': row['season'],
                    'runs': tr_runs,
                    'balls': tr_balls,
                    'strike_rate': tr_sr
                })

            bowling_trend_records = []
            for _, row in bowl_trend_df.iterrows():
                tr_wickets = int(row['wickets'] or 0)
                tr_runs_conc = int(row['runs_conceded'] or 0)
                tr_legal_balls = int(row['legal_balls'] or 0)
                tr_overs = tr_legal_balls / 6.0
                tr_eco = round(tr_runs_conc / tr_overs, 2) if tr_overs > 0 else 0
                
                bowling_trend_records.append({
                    'date': str(row['date']),
                    'season': row['season'],
                    'wickets': tr_wickets,
                    'runs_conceded': tr_runs_conc,
                    'legal_balls': tr_legal_balls,
                    'economy': tr_eco
                })

            return {
                'runs': runs,
                'highest_score': highest,
                'average': avg,
                'strike_rate': sr,
                'wickets': wickets,
                'economy': eco,
                'trend': trend_records,
                'bowling_trend': bowling_trend_records
            }'''

if search1 in content and search2 in content:
    content = content.replace(search1, replace1)
    content = content.replace(search2, replace2)
    with open('backend/services/statistics.py', 'w') as f:
        f.write(content)
    print('Updated successfully!')
else:
    print('Search block not found!')
    if search1 not in content:
        print('Search 1 failed')
    if search2 not in content:
        print('Search 2 failed')
