export function getPlayerCountry(name: string): string {
  const overseas: Record<string, string> = {
    'DA Warner': 'Australia',
    'CH Gayle': 'West Indies',
    'AB de Villiers': 'South Africa',
    'Rashid Khan': 'Afghanistan',
    'F du Plessis': 'South Africa',
    'KS Williamson': 'New Zealand',
    'JC Buttler': 'England',
    'SP Narine': 'West Indies',
    'AD Russell': 'West Indies',
    'GJ Maxwell': 'Australia',
    'KA Pollard': 'West Indies',
    'TA Boult': 'New Zealand',
    'K Rabada': 'South Africa',
    'J Archer': 'England',
    'SM Curran': 'England',
    'B Lee': 'Australia',
    'SR Watson': 'Australia',
    'DJ Bravo': 'West Indies',
    'Lasith Malinga': 'Sri Lanka',
    'SL Malinga': 'Sri Lanka',
    'Q de Kock': 'South Africa',
    'N Pooran': 'West Indies',
    'SO Hetmyer': 'West Indies',
    'EJG Morgan': 'England',
    'CG Gayle': 'West Indies'
  };
  return overseas[name] || 'India';
}
