import os
import sys
import logging
from sqlalchemy.orm import Session

# Add backend directory to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database.config import engine, get_db, Base
from models.schema import Team, Venue, Player, Match, Delivery, ProcessedFile
from services.parser import CricsheetParser

# Setup Logging
log_file_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "ingestion.log")
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(log_file_path),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

class IngestionPipeline:
    def __init__(self, json_dir: str):
        self.json_dir = json_dir
        self.db = next(get_db())
        # Caches to minimize DB queries
        self.team_cache = {}
        self.venue_cache = {}
        self.player_cache = {}
        
        logger.info("Initializing database schema...")
        Base.metadata.create_all(bind=engine)
        
        # Load existing entities into cache
        self._load_caches()

    def _load_caches(self):
        logger.info("Loading caches from DB...")
        for t in self.db.query(Team).all():
            self.team_cache[t.name] = t.id
        for v in self.db.query(Venue).all():
            self.venue_cache[v.name] = v.id
        for p in self.db.query(Player).all():
            self.player_cache[p.name] = p.id
        logger.info("Caches loaded.")

    def _get_or_create_team(self, name: str) -> int:
        if not name: return None
        if name not in self.team_cache:
            team = Team(name=name)
            self.db.add(team)
            self.db.commit()
            self.db.refresh(team)
            self.team_cache[name] = team.id
        return self.team_cache[name]

    def _get_or_create_venue(self, name: str, city: str) -> int:
        if not name: return None
        if name not in self.venue_cache:
            venue = Venue(name=name, city=city)
            self.db.add(venue)
            self.db.commit()
            self.db.refresh(venue)
            self.venue_cache[name] = venue.id
        return self.venue_cache[name]

    def _get_or_create_player(self, name: str, registry_id: str = None) -> int:
        if not name: return None
        if name not in self.player_cache:
            player = Player(name=name, registry_id=registry_id)
            self.db.add(player)
            self.db.commit()
            self.db.refresh(player)
            self.player_cache[name] = player.id
        return self.player_cache[name]

    def run(self):
        logger.info(f"Scanning directory: {self.json_dir}")
        if not os.path.exists(self.json_dir):
            logger.error(f"Directory {self.json_dir} does not exist.")
            return

        processed_files = {pf.filename for pf in self.db.query(ProcessedFile.filename).all()}
        
        files_to_process = []
        for root, _, files in os.walk(self.json_dir):
            for file in files:
                if file.endswith('.json') and file not in processed_files:
                    files_to_process.append(os.path.join(root, file))

        logger.info(f"Found {len(files_to_process)} new files to process.")

        for i, filepath in enumerate(files_to_process, 1):
            filename = os.path.basename(filepath)
            logger.info(f"Processing [{i}/{len(files_to_process)}]: {filename}")
            
            try:
                parser = CricsheetParser(filepath)
                if not parser.load():
                    continue
                parsed_data = parser.parse()
                self._ingest_match(parsed_data, filename)
            except Exception as e:
                logger.error(f"Error processing {filename}: {e}", exc_info=True)
                self.db.rollback()

    def _ingest_match(self, data: dict, filename: str):
        match_info = data['match']
        deliveries = data['deliveries']

        # 1. Create Teams
        team1_id = self._get_or_create_team(match_info['team1'])
        team2_id = self._get_or_create_team(match_info['team2'])
        toss_winner_id = self._get_or_create_team(match_info['toss_winner'])
        winner_id = self._get_or_create_team(match_info['winner'])

        # 2. Create Venue
        venue_id = self._get_or_create_venue(match_info['venue'], match_info['city'])

        # 3. Create Players (and POM)
        registry = match_info['registry']
        for p_name in match_info['all_players']:
            self._get_or_create_player(p_name, registry.get(p_name))
            
        pom_id = self._get_or_create_player(match_info['player_of_match'], registry.get(match_info['player_of_match']))

        # 4. Create Match
        db_match = Match(
            cricsheet_id=match_info['cricsheet_id'],
            season=match_info['season'],
            date=match_info['date'],
            match_type=match_info['match_type'],
            venue_id=venue_id,
            team1_id=team1_id,
            team2_id=team2_id,
            toss_winner_id=toss_winner_id,
            toss_decision=match_info['toss_decision'],
            winner_id=winner_id,
            win_by_runs=match_info['win_by_runs'],
            win_by_wickets=match_info['win_by_wickets'],
            dls_applied=match_info.get('dls_applied', False),
            player_of_match_id=pom_id
        )
        self.db.add(db_match)
        self.db.flush() # To get db_match.id

        # 5. Create Deliveries
        db_deliveries = []
        for d in deliveries:
            db_del = Delivery(
                match_id=db_match.id,
                inning=d['inning'],
                batting_team_id=self._get_or_create_team(d['batting_team']),
                bowling_team_id=self._get_or_create_team(d['bowling_team']),
                over=d['over'],
                ball=d['ball'],
                batter_id=self._get_or_create_player(d['batter']),
                bowler_id=self._get_or_create_player(d['bowler']),
                non_striker_id=self._get_or_create_player(d['non_striker']),
                batter_runs=d['batter_runs'],
                extra_runs=d['extra_runs'],
                total_runs=d['total_runs'],
                is_wides=d['is_wides'],
                is_noballs=d['is_noballs'],
                is_byes=d['is_byes'],
                is_legbyes=d['is_legbyes'],
                is_penalty=d['is_penalty'],
                is_wicket=d['is_wicket'],
                player_dismissed_id=self._get_or_create_player(d['player_dismissed']),
                dismissal_kind=d['dismissal_kind'],
                fielder_id=self._get_or_create_player(d['fielder'])
            )
            db_deliveries.append(db_del)
        
        self.db.bulk_save_objects(db_deliveries)
        
        # 6. Mark file as processed
        pf = ProcessedFile(filename=filename)
        self.db.add(pf)
        
        # 7. Commit Transaction
        self.db.commit()
        logger.info(f"Successfully ingested {filename} with {len(db_deliveries)} deliveries.")

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Ingest IPL JSON data into SQLite")
    parser.add_argument("--dir", type=str, default=r"d:\Coding\IPL ML Project\ipl_json", help="Directory containing JSON files")
    args = parser.parse_args()
    
    pipeline = IngestionPipeline(args.dir)
    pipeline.run()
