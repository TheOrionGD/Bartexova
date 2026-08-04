export const SAFE_MEETUP_ZONES = {
  Downtown: [
    { name: 'Central Public Library', address: '100 Library Plaza', type: 'Public Library', hours: '9 AM - 8 PM' },
    { name: 'Civic Center Coffee Co.', address: '240 Main St', type: 'Public Cafe', hours: '7 AM - 7 PM' },
    { name: 'Downtown Community Center', address: '450 Civic Way', type: 'Community Hub', hours: '8 AM - 9 PM' }
  ],
  Midtown: [
    { name: 'Midtown Innovation Hub & Lounge', address: '550 5th Ave', type: 'Tech Hub', hours: '8 AM - 10 PM' },
    { name: 'Bryant Park Reading Room', address: '42 W 40th St', type: 'Public Park / Cafe', hours: '8 AM - 7 PM' }
  ],
  Uptown: [
    { name: 'Uptown Cultural Arts Center', address: '780 Park Blvd', type: 'Arts Center', hours: '9 AM - 8 PM' },
    { name: 'St. Nicholas Community Library', address: '120 St Nicholas Ave', type: 'Public Library', hours: '10 AM - 6 PM' }
  ],
  Westside: [
    { name: 'Westside Waterfront Pavilion', address: '300 Pier Way', type: 'Public Pavilion', hours: '7 AM - 9 PM' },
    { name: 'Hudson River Community Hub', address: '150 River Rd', type: 'Community Hub', hours: '8 AM - 8 PM' }
  ],
  Eastside: [
    { name: 'Eastside Media & Skill Lab', address: '620 East St', type: 'Skill Lab', hours: '9 AM - 9 PM' },
    { name: 'Greenwich Community Coffee', address: '88 Bleecker St', type: 'Public Cafe', hours: '7 AM - 8 PM' }
  ]
};

export function getSafeZonesForNeighborhood(neighborhood) {
  if (!neighborhood) return SAFE_MEETUP_ZONES['Downtown'];
  const key = Object.keys(SAFE_MEETUP_ZONES).find(
    k => k.toLowerCase() === neighborhood.toLowerCase()
  );
  return SAFE_MEETUP_ZONES[key] || SAFE_MEETUP_ZONES['Downtown'];
}
