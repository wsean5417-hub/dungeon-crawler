/** What goes round on the ship while nobody is on a run. Shown under the pulse, one at a time. */
export const GOSSIP = [
  'The Foreman keeps asking the Warden to spot him.',
  'The Warden calls it a shield. It is clearly a bin lid.',
  'The Commander has asked for a taller chair. Again.',
  'The Commander salutes mirrors. The mirrors have stopped saluting back.',
  'The Hive Queen would like everybody to stop calling it an omelette.',
  'The Twins have been told not to sit on walls.',
  'All the King’s horses have asked for a day off.',
  'The Foreman’s safety record: 0 days without an accident.',
  'The brute went to anger management. The building is closed until further notice.',
  'The crawlers would like more floor to crawl on.',
  'A trooper reported a noise. It was his own boots.',
  'The spitter was asked to leave the restaurant.',
  'The ghosts have complained about the draught in the coffins.',
  'The suits of armour are asleep. Nobody is in them. Do not think about it.',
  'The yeti says the cold never bothered him. He was crying at the time.',
  'The miner has named his pickaxe. He will not say what.',
  'The scarabs held a vote. It took four days to count.',
  'The mummy is working from home. Mostly in pieces.',
  'A statue moved, but only because you did.',
  'The bouncer says your name is not on the list. It is not a list. It is a menu.',
  'The snapper plant has been watered by somebody. Nobody has seen them since.',
  'The wasps were not invited to the picnic. They have never been invited to a picnic.',
  'The pirates buried their treasure and then lost the map. It was on the treasure.',
  'The crab only walks sideways, so he keeps missing meetings.',
  'The stoker has been asked not to breathe near the cake.',
  'Nobody knows who refills the barrels. Everybody has a theory.',
  'The barman has been polishing that glass since Tuesday.',
  'The barman heard you were coming. He has hidden the good cups.',
  'The armoury arms are arguing about who is the right hand.',
  'The armoury arms would like a hug. Say no.',
  'Someone fell asleep in the airlock. We do not talk about it.',
  'The med cells are definitely medicine. Do not read the label.',
  'Reminder: the red tiles are not a dance floor.',
  'The crates have asked to be included in the credits.',
  'Your last will has been updated. The sofa gets everything.',
  'The ship’s insurance no longer covers “heroics”.',
  'The suggestion box is empty. It was used as cover.',
  'Lost: one boot. If found, please check for a foot.',
];

let left: string[] = [];
/** The next one: all of them come by before any comes back. */
export function gossip(roll: () => number = Math.random): string {
  const last = left.at(-1);
  if (left.length < 2) {
    left = GOSSIP.filter((l) => l !== last);
    for (let i = left.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [left[i], left[j]] = [left[j]!, left[i]!];
    }
    if (last) left.push(last);
  }
  if (last) left.pop();
  return left.at(-1)!;
}
