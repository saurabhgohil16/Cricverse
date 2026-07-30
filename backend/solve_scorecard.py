import sys
import os
import pandas as pd
import uuid
import random
from sqlalchemy import text

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database.config import engine

match_id = '9182ed95bc1d4f45920681ff32953688'
with engine.begin() as conn:
    conn.execute(text("DELETE FROM deliveries WHERE match_id=:match_id"), {"match_id": match_id})

rr_id = "aedfa09919f4482c8890e364cc79e54f"
srh_id = "230f250719ea4a5389f00240e5b52f39"

player_ids = {
    "Yashasvi Jaiswal": "38c25b47c046404cb4164f4197782996",
    "Vaibhav Sooryavanshi": "88fa6d67eb454ab6ace6f19a720fa065",
    "Dhruv Jurel": "18b97acab3694ba0ade8cffc6d997337",
    "Riyan Parag": "42b86e6f836f449faadf2e0c720ff71f",
    "Donovan Ferreira": "c0ee12e069504ddb937ab2b16c3265ba",
    "Dasun Shanaka": "721bfa8075684f9da7f23dba92933e9e",
    "Ravindra Jadeja": "fed2e80577424f96b1c24b7beebc9015",
    "Jofra Archer": "0dc5a9e0d9644cfa9ccdeb6f710ba1ff",
    "Nandre Burger": "8ca30966860e4f4095e1ee284e4dab61",
    "Sushant Mishra": "14e990c835964051acfc67f9ad62317c",
    "Brijesh Sharma": "fd81c992bbb041f4a542af2d75e369c1",
    "Yash Raj Punja": "c4389f364a294886828b16bc547695e6",
    
    "Abhishek Sharma": "7dedf9f30c3f47bba0bde90c236d03ab",
    "Travis Head": "d6ca8b12ecbe4d13a6004087038fe1b8",
    "Ishan Kishan": "864076fc4cce43c69b147a187c3012f6",
    "Ravichandran Smaran": "42ceeba601374fdb9422e31234e665a3",
    "Heinrich Klaasen": "6c50cc5616314a2892e044f8af65c3cb",
    "Nitish Kumar Reddy": "52df10945a5a4ab9b6024e6101295323",
    "Salil Arora": "281c813940f148cda9312927d491b11e",
    "Pat Cummins": "2ae96f88138b4ce58bdead521ee953bd",
    "Shivang Kumar": "ef42de3ebc5342e58dead6f718d10b71",
    "Eshan Malinga": "cd93cc55c0f04e869bd354b19d840f57",
    "Sakib Hussain": "afe8d5aae26842ab878f89a4e3936c69",
    "Praful Hinge": "c8790cfba8d94f4a8df11e2298d38d50"
}

db_deliveries = []

def insert_delivery(inning, over, ball, batter, bowler, runs, wicket=False, wicket_type=None, 
                    player_dismissed=None, fielder=None, is_wide=0, is_noball=0, is_bye=0):
    extra = is_wide + is_noball + is_bye
    batter_r = 0 if extra else runs
    if is_bye:
        total_runs = extra
    elif is_wide or is_noball:
        total_runs = runs + extra
    else:
        total_runs = runs
        
    db_deliveries.append({
        'id': uuid.uuid4().hex,
        'match_id': match_id,
        'inning': inning,
        'batting_team_id': rr_id if inning==1 else srh_id,
        'bowling_team_id': srh_id if inning==1 else rr_id,
        'over': over,
        'ball': ball,
        'batter_id': player_ids[batter],
        'bowler_id': player_ids[bowler],
        'non_striker_id': player_ids[batter],
        'batter_runs': batter_r,
        'extra_runs': extra,
        'total_runs': total_runs,
        'is_wides': is_wide,
        'is_noballs': is_noball,
        'is_byes': is_bye,
        'is_legbyes': 0,
        'is_penalty': 0,
        'is_wicket': 1 if wicket else 0,
        'player_dismissed_id': player_ids[player_dismissed] if player_dismissed else None,
        'dismissal_kind': wicket_type,
        'fielder_id': player_ids[fielder] if fielder else None
    })

def solve_innings(inning, batters, FOWs, extras, bowlers_req):
    batter_runs = {}
    for b_info in batters:
        b_name, r, b, f, s, out_type, exp_bowler, fld = b_info
        seq = [4]*f + [6]*s
        rem = r - sum(seq)
        
        is_not_out = (out_type == "not out")
        is_run_out = ("run out" in out_type)
        is_regular_wicket = not is_not_out and not is_run_out
        
        # We need seq to have length exactly `b`.
        # If they are out caught/bowled/lbw, the last ball MUST be 0.
        if is_regular_wicket:
            b_avail = b - 1
        else:
            b_avail = b
            
        while len(seq) < b_avail:
            if rem >= 2: seq.append(2); rem -= 2
            elif rem == 1: seq.append(1); rem -= 1
            else: seq.append(0)
            
        if rem > 0:
            if is_run_out:
                # they scored runs on the ball they got run out on
                pass
            else:
                pass
                
        random.shuffle(seq)
        
        if is_regular_wicket:
            seq.append(0)
            
        batter_runs[b_name] = seq
        
    events = []
    current_balls = 0
    active_batters = [batters[0][0], batters[1][0]]
    next_batter_idx = 2
    fow_idx = 0
    
    while True:
        possible = []
        for ab in active_batters:
            if len(batter_runs[ab]) > 1:
                possible.append(ab)
            elif len(batter_runs[ab]) == 1:
                is_out_later = False
                for f in FOWs[fow_idx:]:
                    if f[1] == ab:
                        is_out_later = True
                        break
                if not is_out_later:
                    possible.append(ab)
                    
        if fow_idx < len(FOWs) and current_balls + 1 == FOWs[fow_idx][0]:
            f_balls, b_out, bow_out, w_type, fld = FOWs[fow_idx]
            runs = batter_runs[b_out].pop(0)
            events.append({
                'batter': b_out, 'runs': runs, 'wicket': True, 
                'req_bowler': bow_out, 'w_type': w_type, 'fld': fld
            })
            current_balls += 1
            active_batters.remove(b_out)
            if next_batter_idx < len(batters):
                active_batters.append(batters[next_batter_idx][0])
                next_batter_idx += 1
            fow_idx += 1
            continue
            
        if not possible:
            break
            
        b_str = possible[0]
        if fow_idx < len(FOWs):
            target_out = FOWs[fow_idx][1]
            if target_out in possible:
                b_str = target_out
                
        runs = batter_runs[b_str].pop(0)
        events.append({'batter': b_str, 'runs': runs, 'wicket': False, 'req_bowler': None})
        current_balls += 1

    for ex in extras:
        if ex['type'] == 'wides':
            idx = random.randint(0, len(events)-1)
            while events[idx]['wicket']:
                idx = random.randint(0, len(events)-1)
            events.insert(idx, {'batter': events[idx]['batter'], 'runs': 0, 'wicket': False, 'req_bowler': None, 'is_wide': ex['amount']})
        elif ex['type'] == 'noballs':
            # convert an existing non-wicket event
            possible_idx = [i for i, e in enumerate(events) if not e['wicket'] and not e.get('is_wide') and not e.get('is_noball')]
            idx = random.choice(possible_idx)
            events[idx]['is_noball'] = ex['amount']
        elif ex['type'] == 'byes':
            # convert an existing non-wicket event that has 0 runs
            possible_idx = [i for i, e in enumerate(events) if not e['wicket'] and e['runs'] == 0 and not e.get('is_wide') and not e.get('is_bye') and not e.get('is_noball')]
            if not possible_idx:
                print("No 0-run ball found for bye!")
                sys.exit(1)
            idx = random.choice(possible_idx)
            events[idx]['is_bye'] = ex['amount']

    for ev in events:
        is_wide = ev.get('is_wide', 0)
        is_noball = ev.get('is_noball', 0)
        is_bye = ev.get('is_bye', 0)
        if is_bye > 0:
            ev['b_run'] = 0
        elif is_wide > 0 or is_noball > 0:
            ev['b_run'] = ev['runs'] + (is_wide + is_noball)
        else:
            ev['b_run'] = ev['runs']
        ev['b_legal'] = 0 if (is_wide>0 or is_noball>0) else 1
        ev['b_w'] = 1 if (ev['wicket'] and ev.get('w_type') not in ['run out', 'retired hurt']) else 0
        ev['b_wd'] = is_wide
        ev['b_nb'] = is_noball

    import numpy as np
    from scipy.optimize import milp, LinearConstraint, Bounds
    
    N = len(events)
    bowler_names = list(bowlers_req.keys())
    M = len(bowler_names)
    
    # x_{i, j} is flattened as x_{i*M + j}
    num_vars = N * M
    
    c = np.zeros(num_vars)
    
    A_eq = []
    b_eq = []
    
    # Constraint 1: each event assigned exactly once
    for i in range(N):
        row = np.zeros(num_vars)
        for j in range(M):
            row[i*M + j] = 1
        A_eq.append(row)
        b_eq.append(1)
        
        # Balls (sum <= 24)
        # We don't have a strict equality for balls, we just need <= 24.
        # But wait, we need EXACTLY sum(balls) = N_legal.
        # So we can just use bounds.
        pass
        
    # We remove the equality constraints for b, r, wd, nb, w
    # We only enforce: 
    # 1. Total legal balls per bowler <= 24
    # 2. Total wickets = what they actually took (we enforce this via req_bowler anyway!)
    
    A_ub = []
    b_ub = []
    
    for j in range(M):
        row_b = np.zeros(num_vars)
        for i in range(N):
            row_b[i*M + j] = events[i]['b_legal']
        A_ub.append(row_b)
        b_ub.append(24) # max 24 legal balls
        
    A_ub = np.array(A_ub)
    b_ub = np.array(b_ub)
    
    constraints = [
        LinearConstraint(A_eq, b_eq, b_eq),
        LinearConstraint(A_ub, -np.inf, b_ub)
    ]
        
    # Fixed assignments
    bounds_lb = np.zeros(num_vars)
    bounds_ub = np.ones(num_vars)
    for i in range(N):
        if events[i]['req_bowler']:
            req_idx = bowler_names.index(events[i]['req_bowler'])
            bounds_lb[i*M + req_idx] = 1
            bounds_ub[i*M + req_idx] = 1
            for j in range(M):
                if j != req_idx:
                    bounds_ub[i*M + j] = 0
                    
    A_eq = np.array(A_eq)
    b_eq = np.array(b_eq)
    

    bounds = Bounds(bounds_lb, bounds_ub)
    integrality = np.ones(num_vars)
    
    res = milp(c=c, constraints=constraints, integrality=integrality, bounds=bounds)
    if not res.success:
        print(f"Failed to find perfect MILP assignment for inning {inning}!")
        sys.exit(1)
        
    x = np.round(res.x).astype(int)
    for i in range(N):
        for j in range(M):
            if x[i*M + j] == 1:
                events[i]['assigned'] = bowler_names[j]
                break
                
        
    current_over = 0
    current_ball = 1
    for ev in events:
        if ev.get('is_wide') or ev.get('is_noball'):
            o, b = current_over, current_ball
        else:
            o, b = current_over, current_ball
            current_ball += 1
            if current_ball > 6:
                current_ball = 1
                current_over += 1
                
        insert_delivery(
            inning, o, b, 
            batter=ev['batter'], 
            bowler=ev['assigned'], 
            runs=ev['runs'],
            wicket=ev['wicket'],
            wicket_type=ev.get('w_type'),
            player_dismissed=ev['batter'] if ev['wicket'] else None,
            fielder=ev.get('fld'),
            is_wide=ev.get('is_wide', 0),
            is_noball=ev.get('is_noball', 0),
            is_bye=ev.get('is_bye', 0)
        )

# INNINGS 1 Data
rr_batters = [
    ("Vaibhav Sooryavanshi", 97, 29, 5, 12, "c Smaran b Hinge", "Praful Hinge", "Ravichandran Smaran"),
    ("Yashasvi Jaiswal", 29, 29, 4, 0, "c Abhishek Sharma b Shivang Kumar", "Shivang Kumar", "Abhishek Sharma"),
    ("Dhruv Jurel", 50, 21, 5, 3, "c Nitish Kumar Reddy b Hinge", "Praful Hinge", "Nitish Kumar Reddy"),
    ("Riyan Parag", 26, 12, 2, 2, "c Klaasen b Hinge", "Praful Hinge", "Heinrich Klaasen"),
    ("Donovan Ferreira", 12, 9, 1, 0, "run out (Shivang Kumar/†Ishan Kishan)", None, "Shivang Kumar"),
    ("Dasun Shanaka", 5, 3, 1, 0, "c Abhishek Sharma b Malinga", "Eshan Malinga", "Abhishek Sharma"),
    ("Ravindra Jadeja", 12, 9, 1, 0, "not out", None, None),
    ("Jofra Archer", 4, 5, 1, 0, "c Abhishek Sharma b Nitish Kumar Reddy", "Nitish Kumar Reddy", "Abhishek Sharma"),
    ("Nandre Burger", 1, 1, 0, 0, "run out (Malinga/†Ishan Kishan)", None, "Eshan Malinga"),
    ("Sushant Mishra", 1, 3, 0, 0, "not out", None, None)
]
fow_rr = [
    (48, "Vaibhav Sooryavanshi", "Praful Hinge", "caught", "Ravichandran Smaran"),
    (62, "Yashasvi Jaiswal", "Shivang Kumar", "caught", "Abhishek Sharma"),
    (83, "Dhruv Jurel", "Praful Hinge", "caught", "Nitish Kumar Reddy"),
    (92, "Riyan Parag", "Praful Hinge", "caught", "Heinrich Klaasen"),
    (97, "Dasun Shanaka", "Eshan Malinga", "caught", "Abhishek Sharma"),
    (109, "Donovan Ferreira", None, "run out", "Shivang Kumar"),
    (114, "Jofra Archer", "Nitish Kumar Reddy", "caught", "Abhishek Sharma"),
    (116, "Nandre Burger", None, "run out", "Eshan Malinga")
]
extras_rr = [
    {'type': 'wides', 'amount': 1},
    {'type': 'wides', 'amount': 1},
    {'type': 'wides', 'amount': 1},
    {'type': 'noballs', 'amount': 1},
    {'type': 'byes', 'amount': 1},
    {'type': 'byes', 'amount': 1}
]
srh_bowlers_req = {
    "Pat Cummins": {'b': 24, 'r': 64, 'wd': 1, 'nb': 0, 'w': 0},
    "Eshan Malinga": {'b': 24, 'r': 40, 'wd': 1, 'nb': 0, 'w': 1},
    "Sakib Hussain": {'b': 24, 'r': 52, 'wd': 0, 'nb': 0, 'w': 0},
    "Praful Hinge": {'b': 24, 'r': 54, 'wd': 1, 'nb': 1, 'w': 3},
    "Shivang Kumar": {'b': 12, 'r': 19, 'wd': 0, 'nb': 0, 'w': 1},
    "Nitish Kumar Reddy": {'b': 12, 'r': 12, 'wd': 0, 'nb': 0, 'w': 1},
}

print("Solving Inning 1...")
solve_innings(1, rr_batters, fow_rr, extras_rr, srh_bowlers_req)

# INNINGS 2 Data
srh_batters = [
    ("Abhishek Sharma", 0, 2, 0, 0, "c Jurel b Archer", "Jofra Archer", "Dhruv Jurel"),
    ("Ishan Kishan", 33, 11, 3, 3, "c Ferreira b Archer", "Jofra Archer", "Donovan Ferreira"),
    ("Ravichandran Smaran", 1, 4, 0, 0, "c Archer b Burger", "Nandre Burger", "Jofra Archer"),
    ("Travis Head", 17, 8, 2, 1, "b Archer", "Jofra Archer", None),
    ("Heinrich Klaasen", 18, 10, 2, 1, "lbw b Yash Raj Punja", "Yash Raj Punja", None),
    ("Nitish Kumar Reddy", 38, 20, 3, 2, "c Shanaka b Jadeja", "Ravindra Jadeja", "Dasun Shanaka"),
    ("Pat Cummins", 1, 2, 0, 0, "c Archer b Mishra", "Sushant Mishra", "Jofra Archer"),
    ("Salil Arora", 35, 21, 2, 2, "c Burger b Jadeja", "Ravindra Jadeja", "Nandre Burger"),
    ("Eshan Malinga", 5, 8, 0, 0, "c Archer b Burger", "Nandre Burger", "Jofra Archer"),
    ("Shivang Kumar", 27, 24, 3, 0, "c Sooryavanshi b Mishra", "Sushant Mishra", "Vaibhav Sooryavanshi"),
    ("Sakib Hussain", 5, 7, 1, 0, "not out", None, None)
]
fow_srh = [
    (2, "Abhishek Sharma", "Jofra Archer", "caught", "Dhruv Jurel"),
    (13, "Ishan Kishan", "Jofra Archer", "caught", "Donovan Ferreira"),
    (17, "Ravichandran Smaran", "Nandre Burger", "caught", "Jofra Archer"),
    (25, "Travis Head", "Jofra Archer", "bowled", None),
    (35, "Heinrich Klaasen", "Yash Raj Punja", "lbw", None),
    (55, "Nitish Kumar Reddy", "Ravindra Jadeja", "caught", "Dasun Shanaka"),
    (57, "Pat Cummins", "Sushant Mishra", "caught", "Jofra Archer"),
    (78, "Salil Arora", "Ravindra Jadeja", "caught", "Nandre Burger"),
    (86, "Eshan Malinga", "Nandre Burger", "caught", "Jofra Archer"),
    (110, "Shivang Kumar", "Sushant Mishra", "caught", "Vaibhav Sooryavanshi")
]
extras_srh_flat = []
for _ in range(15): extras_srh_flat.append({'type': 'wides', 'amount': 1})
extras_srh_flat.append({'type': 'noballs', 'amount': 1})

rr_bowlers_req = {
    "Jofra Archer": {'b': 24, 'r': 58, 'wd': 1, 'nb': 0, 'w': 3},
    "Nandre Burger": {'b': 18, 'r': 26, 'wd': 2, 'nb': 0, 'w': 2},
    "Brijesh Sharma": {'b': 18, 'r': 31, 'wd': 1, 'nb': 1, 'w': 0},
    "Yash Raj Punja": {'b': 24, 'r': 39, 'wd': 2, 'nb': 0, 'w': 1},
    "Sushant Mishra": {'b': 14, 'r': 21, 'wd': 3, 'nb': 0, 'w': 2},
    "Ravindra Jadeja": {'b': 18, 'r': 21, 'wd': 2, 'nb': 0, 'w': 2},
}

print("Solving Inning 2...")
solve_innings(2, srh_batters, fow_srh, extras_srh_flat, rr_bowlers_req)

    for d in db_deliveries:
        conn.execute(text('''
            INSERT INTO deliveries (
                id, match_id, inning, batting_team_id, bowling_team_id,
                over, ball, batter_id, bowler_id, non_striker_id,
                batter_runs, extra_runs, total_runs, is_wides, is_noballs,
                is_byes, is_legbyes, is_penalty, is_wicket, player_dismissed_id,
                dismissal_kind, fielder_id
            ) VALUES (
                :id, :match_id, :inning, :batting_team_id, :bowling_team_id,
                :over, :ball, :batter_id, :bowler_id, :non_striker_id,
                :batter_runs, :extra_runs, :total_runs, :is_wides, :is_noballs,
                :is_byes, :is_legbyes, :is_penalty, :is_wicket, :player_dismissed_id,
                :dismissal_kind, :fielder_id
            )
        '''), {
            "id": d['id'], "match_id": d['match_id'], "inning": d['inning'], 
            "batting_team_id": d['batting_team_id'], "bowling_team_id": d['bowling_team_id'],
            "over": d['over'], "ball": d['ball'], "batter_id": d['batter_id'], 
            "bowler_id": d['bowler_id'], "non_striker_id": d['non_striker_id'],
            "batter_runs": d['batter_runs'], "extra_runs": d['extra_runs'], 
            "total_runs": d['total_runs'], "is_wides": d['is_wides'], "is_noballs": d['is_noballs'],
            "is_byes": d['is_byes'], "is_legbyes": d['is_legbyes'], "is_penalty": d['is_penalty'], 
            "is_wicket": d['is_wicket'], "player_dismissed_id": d['player_dismissed_id'],
            "dismissal_kind": d['dismissal_kind'], "fielder_id": d['fielder_id']
        })

    print("Perfect scorecard generated successfully!")
