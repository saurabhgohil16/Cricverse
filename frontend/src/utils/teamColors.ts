export const teamColors: Record<string, string> = {
  'Chennai Super Kings': '#FDB913',
  'Mumbai Indians': '#004BA0',
  'Royal Challengers Bengaluru': '#EC1C24',
  'Royal Challengers Bangalore': '#EC1C24', // Legacy name
  'Kolkata Knight Riders': '#3A225D',
  'Rajasthan Royals': '#EA1A85',
  'Sunrisers Hyderabad': '#FF822A',
  'Delhi Capitals': '#00008B',
  'Delhi Daredevils': '#00008B', // Legacy name
  'Punjab Kings': '#ED1B24',
  'Kings XI Punjab': '#ED1B24', // Legacy name
  'Gujarat Titans': '#1C1C43',
  'Lucknow Super Giants': '#00AEEF',
  'Deccan Chargers': '#316C97', // Legacy name
  'Pune Warriors': '#2E0854', // Legacy name
  'Gujarat Lions': '#FF7300', // Legacy name
  'Rising Pune Supergiant': '#D11D9B', // Legacy name
  'Rising Pune Supergiants': '#D11D9B', // Legacy name
  'Kochi Tuskers Kerala': '#F05032', // Legacy name
};

export const getTeamColor = (teamName: string): string => {
  return teamColors[teamName] || '#94a3b8'; // default slate-400
};
