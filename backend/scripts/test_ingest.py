import os
import sys

# Add backend directory to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from scripts.ingest import IngestionPipeline

# Test with 3 files
pipeline = IngestionPipeline(r"d:\Coding\IPL ML Project\ipl_json")
pipeline.run = lambda self=pipeline: self._run_test()

def _run_test(self):
    from database.config import engine, Base
    from models.schema import ProcessedFile
    Base.metadata.create_all(bind=engine)
    
    files_to_process = []
    processed_files = {pf.filename for pf in self.db.query(ProcessedFile.filename).all()}
    
    for root, _, files in os.walk(self.json_dir):
        for file in files:
            if file.endswith('.json') and file not in processed_files:
                files_to_process.append(os.path.join(root, file))
                if len(files_to_process) >= 3:
                    break
        if len(files_to_process) >= 3:
            break
            
    for i, filepath in enumerate(files_to_process, 1):
        filename = os.path.basename(filepath)
        print(f"Testing {filename}")
        from services.parser import CricsheetParser
        parser = CricsheetParser(filepath)
        parser.load()
        parsed_data = parser.parse()
        self._ingest_match(parsed_data, filename)

pipeline._run_test = _run_test.__get__(pipeline)
pipeline.run()
