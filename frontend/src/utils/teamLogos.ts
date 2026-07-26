export const TEAM_SHORT_IDS: Record<string, string> = {
  'chennai super kings': 'csk',
  'mumbai indians': 'mi',
  'royal challengers bangalore': 'rcb',
  'royal challengers bengaluru': 'rcb',
  'kolkata knight riders': 'kkr',
  'sunrisers hyderabad': 'srh',
  'delhi capitals': 'dc',
  'delhi daredevils': 'dc',
  'punjab kings': 'pbks',
  'kings xi punjab': 'pbks',
  'rajasthan royals': 'rr',
  'lucknow super giants': 'lsg',
  'gujarat titans': 'gt',
  'rising pune supergiant': 'rps',
  'rising pune supergiants': 'rps',
  'gujarat lions': 'gl',
  'pune warriors': 'pw',
  'pune warriors india': 'pw',
  'kochi tuskers kerala': 'ktk',
  'deccan chargers': 'dec'
};

export function getTeamShortId(teamName: string): string {
  const key = teamName.toLowerCase();
  // Return the mapped short ID, or the original if it's already a short ID
  return TEAM_SHORT_IDS[key] || key;
}

export function getTeamLogo(teamIdOrName: string): string {
  const shortId = getTeamShortId(teamIdOrName);
  
  // A predefined list of valid short IDs that have logos
  const validIds = ['csk', 'mi', 'rcb', 'kkr', 'srh', 'dc', 'pbks', 'rr', 'lsg', 'gt', 'rps', 'gl', 'pw', 'ktk', 'dec'];
  
  if (validIds.includes(shortId)) {
    return `/assets/team-logos/${shortId}.png`;
  }
  
  // Fallback for unknown teams
  return `https://ui-avatars.com/api/?name=${shortId}&background=random&color=fff&rounded=true`;
}

export const TEAM_COLORS: Record<string, string> = {
  'csk': '#F9CD05',
  'mi': '#004BA0',
  'rcb': '#EC1C24',
  'kkr': '#2E0854',
  'srh': '#FF822A',
  'dc': '#00008B',
  'pbks': '#ED1B24',
  'rr': '#EA1A85',
  'lsg': '#005087',
  'gt': '#0B4973',
  'rps': '#D11D9B',
  'gl': '#E04F16',
  'pw': '#222222',
  'ktk': '#55217D',
  'dec': '#17407D'
};

export function getTeamColor(teamIdOrName: string): string {
  const shortId = getTeamShortId(teamIdOrName);
  return TEAM_COLORS[shortId] || '#10b981'; // Default emerald
}

export const TEAM_CAPTAINS: Record<string, string> = {
  'csk': 'Ruturaj Gaikwad',
  'mi': 'Hardik Pandya',
  'rcb': 'Rajat Patidar',
  'kkr': 'Ajinkya Rahane',
  'srh': 'Pat Cummins',
  'dc': 'Axar Patel',
  'pbks': 'Shreyas Iyer',
  'rr': 'Riyan Parag',
  'lsg': 'Rishabh Pant',
  'gt': 'Shubman Gill',
  'rps': 'Steve Smith',
  'gl': 'Suresh Raina',
  'pw': 'Yuvraj Singh',
  'ktk': 'Mahela Jayawardene',
  'dec': 'Adam Gilchrist'
};

export function getTeamCaptain(teamIdOrName: string): string {
  const shortId = getTeamShortId(teamIdOrName);
  return TEAM_CAPTAINS[shortId] || 'Unknown';
}
