import json
import os
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

class CricsheetParser:
    def __init__(self, filepath):
        self.filepath = filepath
        self.filename = os.path.basename(filepath)
        self.cricsheet_id = os.path.splitext(self.filename)[0]
        self.data = None

    def load(self):
        try:
            with open(self.filepath, 'r', encoding='utf-8') as f:
                self.data = json.load(f)
            return True
        except Exception as e:
            logger.error(f"Failed to load {self.filepath}: {e}")
            return False

    def parse(self):
        """
        Parses the loaded JSON data and returns a structured dictionary containing
        match info, players, teams, venues, and deliveries.
        """
        if not self.data:
            raise ValueError("Data not loaded. Call load() first.")

        info = self.data.get('info', {})
        
        # Match Details
        teams = info.get('teams', [])
        if len(teams) < 2:
            raise ValueError("Match does not have 2 teams")

        team1, team2 = teams[0], teams[1]
        city = info.get('city', 'Unknown')
        venue = info.get('venue', 'Unknown Venue')
        
        # Dates (take the first date)
        dates = info.get('dates', [])
        date_str = dates[0] if dates else '1970-01-01'
        try:
            match_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            match_date = None
            
        season = str(info.get('season', 'Unknown'))
        match_type = info.get('match_type', 'Unknown')

        outcome = info.get('outcome', {})
        winner = outcome.get('winner')
        win_by_runs = outcome.get('by', {}).get('runs')
        win_by_wickets = outcome.get('by', {}).get('wickets')
        dls_applied = outcome.get('method') == 'D/L'
        
        toss = info.get('toss', {})
        toss_winner = toss.get('winner')
        toss_decision = toss.get('decision')
        
        pom = info.get('player_of_match', [])
        player_of_match = pom[0] if pom else None

        # Players
        players = info.get('players', {})
        registry = info.get('registry', {}).get('people', {})
        
        all_players = set()
        for t, p_list in players.items():
            for p in p_list:
                all_players.add(p)

        match_data = {
            "cricsheet_id": self.cricsheet_id,
            "season": season,
            "date": match_date,
            "match_type": match_type,
            "team1": team1,
            "team2": team2,
            "venue": venue,
            "city": city,
            "toss_winner": toss_winner,
            "toss_decision": toss_decision,
            "winner": winner,
            "win_by_runs": win_by_runs,
            "win_by_wickets": win_by_wickets,
            "dls_applied": dls_applied,
            "player_of_match": player_of_match,
            "all_players": list(all_players),
            "registry": registry
        }

        # Deliveries
        deliveries_data = []
        innings = self.data.get('innings', [])
        
        for inning_idx, inning in enumerate(innings):
            inning_number = inning_idx + 1
            batting_team = inning.get('team')
            bowling_team = team2 if batting_team == team1 else team1
            
            overs = inning.get('overs', [])
            for over_data in overs:
                over_num = over_data.get('over')
                for ball_idx, delivery in enumerate(over_data.get('deliveries', [])):
                    batter = delivery.get('batter')
                    bowler = delivery.get('bowler')
                    non_striker = delivery.get('non_striker')
                    
                    runs = delivery.get('runs', {})
                    batter_runs = runs.get('batter', 0)
                    extra_runs = runs.get('extras', 0)
                    total_runs = runs.get('total', 0)
                    
                    extras = delivery.get('extras', {})
                    is_wides = extras.get('wides', 0)
                    is_noballs = extras.get('noballs', 0)
                    is_byes = extras.get('byes', 0)
                    is_legbyes = extras.get('legbyes', 0)
                    is_penalty = extras.get('penalty', 0)
                    
                    is_wicket = False
                    player_dismissed = None
                    dismissal_kind = None
                    fielder = None
                    
                    wickets = delivery.get('wickets', [])
                    if wickets:
                        is_wicket = True
                        w = wickets[0]
                        player_dismissed = w.get('player_out')
                        dismissal_kind = w.get('kind')
                        fielders = w.get('fielders', [])
                        if fielders:
                            fielder = fielders[0].get('name')

                    deliveries_data.append({
                        "inning": inning_number,
                        "batting_team": batting_team,
                        "bowling_team": bowling_team,
                        "over": over_num,
                        "ball": ball_idx + 1,
                        "batter": batter,
                        "bowler": bowler,
                        "non_striker": non_striker,
                        "batter_runs": batter_runs,
                        "extra_runs": extra_runs,
                        "total_runs": total_runs,
                        "is_wides": is_wides,
                        "is_noballs": is_noballs,
                        "is_byes": is_byes,
                        "is_legbyes": is_legbyes,
                        "is_penalty": is_penalty,
                        "is_wicket": is_wicket,
                        "player_dismissed": player_dismissed,
                        "dismissal_kind": dismissal_kind,
                        "fielder": fielder
                    })

        return {
            "match": match_data,
            "deliveries": deliveries_data
        }
