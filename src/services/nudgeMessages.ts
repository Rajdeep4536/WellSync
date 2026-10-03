/**
 * Copy for the "Fun nudges" notifications. Pure data, no native imports, so
 * the planner and its tests can use it directly.
 *
 * Ids are stable (h = hydration, w = walk, m = morning wake). The planner
 * stores recently used ids to avoid repeats, so never renumber existing ids;
 * append new ones instead.
 */

export type NudgeCategory = 'hydration' | 'walk' | 'wake';

export type NudgeMessage = { id: string; title: string; body: string };

const pool = (prefix: string, rows: [string, string][]): NudgeMessage[] =>
  rows.map(([title, body], i) => ({
    id: `${prefix}${String(i + 1).padStart(2, '0')}`,
    title,
    body,
  }));

export const HYDRATION_MESSAGES: NudgeMessage[] = pool('h', [
  [
    'Water check 💧',
    'Your cells sent a memo: more water, please. A few sips and carry on being iconic.',
  ],
  [
    'Hydration era unlocked 🫗',
    "Main character energy runs on water. Grab a glass, we'll wait.",
  ],
  [
    'Sip sip hooray 🎉',
    'A small glass now = a happier you later. Low effort, high reward.',
  ],
  [
    'Quick vibe check 💦',
    "When did you last drink water? If you had to think about it, that's your sign.",
  ],
  [
    "Plot twist: you're thirsty 🌊",
    'Your brain is mostly water. Top it up and let the big thoughts flow.',
  ],
  [
    'Your bottle misses you 🥺',
    "Go say hi with a few sips. It's been waiting patiently.",
  ],
  [
    "Refill o'clock ⏰",
    'Fill up your glass and log it. Future you is already saying thanks.',
  ],
  [
    'No cap, drink water 🧢',
    "Hydrated people are 100% more fun. That's just science (probably).",
  ],
  [
    'Low battery detected 🔋',
    'Recharge the human way: one glass of water. No cable needed.',
  ],
  [
    'Water break, bestie 💙',
    'Pause the scroll for 10 seconds and take a sip. You deserve it.',
  ],
  [
    'Glow-up tip ✨',
    'Glowing skin starts with water. Take a few sips and keep that shine going.',
  ],
  ['Gentle reminder 🌿', 'Sip, breathe, carry on. Your body handles the rest.'],
  ['H2-Oh yes 💧', 'Treat yourself to the original energy drink: plain water.'],
  [
    'Be like your houseplant 🪴',
    "Plants thrive on water and sunshine. You're basically a fancy plant. Sip up.",
  ],
  [
    'Sip happens 🥤',
    "A glass of water is the easiest win you'll get today. Claim it.",
  ],
  [
    'Tiny task, big win 🏆',
    "Drink one glass of water. That's it. That's the task.",
  ],
]);

export const WALK_MESSAGES: NudgeMessage[] = pool('w', [
  [
    'Touch grass (literally) 🌱',
    'A 5-minute walk counts. Stretch those legs and come back refreshed.',
  ],
  [
    'Your legs called 📞',
    "They said they're bored. Take them for a quick stroll.",
  ],
  [
    'Step into it 👟',
    'A short walk is a mini reset for your brain. Your step count says thanks.',
  ],
  [
    'Side quest unlocked 🗺️',
    'Walk to the farthest window, refill your water, come back. XP earned.',
  ],
  [
    'Main character walk 🎧',
    'Pop on one song and walk till it ends. Soundtrack your day.',
  ],
  [
    'Your chair is being clingy 🪑',
    'Time to set some boundaries. Stand up and move for a few minutes.',
  ],
  [
    'Steps > scrolls 📱',
    'Swap 5 minutes of scrolling for 5 minutes of walking. Same vibe, more steps.',
  ],
  ['Walk it out 🚶', 'Stuck on something? A quick walk might be the unlock.'],
  [
    'Low-key cardio 💃',
    'Pace during a call or dance to one song. It all counts.',
  ],
  [
    'Stretch break 🙆',
    "Roll your shoulders, reach for the sky, then take a lap. You've earned it.",
  ],
  [
    'Training arc time 🛡️',
    'Every hero needs one. Yours starts with a 5-minute walk.',
  ],
  [
    "That walk won't walk itself 😌",
    'A quick lap around the block or the house. Short and sweet.',
  ],
  [
    'Your steps are calling 👀',
    'Your step goal is waiting. A short walk gets you closer.',
  ],
  [
    'Brain fog? 🌫️',
    'A few minutes of walking can clear it right up. Go get some fresh air.',
  ],
  [
    'Get up, glow up ✨',
    'Stand, stretch, stroll. Three tiny moves, one big mood boost.',
  ],
  [
    'Mini adventure time 🧭',
    'Take the long way to the kitchen. Bonus points for stairs.',
  ],
  [
    'Legs.exe stopped responding 💻',
    'Reboot with a quick walk. Turning it off and on again works on humans too.',
  ],
]);

export const WAKE_MESSAGES: NudgeMessage[] = pool('m', [
  [
    'Rise and shine ☀️',
    'New day, new steps. Stretch it out and grab a glass of water.',
  ],
  [
    'Good morning, legend 🌅',
    "Reach up, touch your toes, and let's make today a good one.",
  ],
  [
    "Morning stretch o'clock 🙆",
    'Give your body a big stretch. 30 seconds, max comfort.',
  ],
  [
    'Hello sunshine 🌞',
    'Open the curtains, take a deep breath, and start with a sip of water.',
  ],
  [
    'Day loading... ⏳',
    'Speed it up with a quick stretch and a glass of water. 100% complete.',
  ],
  [
    'Wakey wakey 🐣',
    'Your step counter is ready when you are. Start slow, stretch first.',
  ],
  [
    'Fresh start unlocked 🔓',
    "Yesterday's done. Today's steps start at zero. Let's go!",
  ],
  [
    'Morning vibe check ✨',
    'Stretch your arms, roll your neck, sip some water. Vibe: elevated.',
  ],
  [
    'Water first, coffee next ☕',
    'A glass of water before your coffee. Your body will notice.',
  ],
  ['gm gm 👋', "Quick stretch, big breath, and you're officially online."],
  [
    'Main character morning 🎬',
    'Scene one: you stretch, sip water and take your first steps. Action!',
  ],
  [
    'Soft launch your day 🌤️',
    'No rush. A slow stretch and a few sips are the perfect start.',
  ],
  [
    "Today's first quest 🗡️",
    'Stretch for 30 seconds. Reward: feeling a bit more awake.',
  ],
  [
    'Morning, sunshine 🌻',
    'Your body rested all night. Wake it up with a gentle stretch.',
  ],
  [
    'Boot sequence started 🤖',
    'Step 1: stretch. Step 2: water. Step 3: be awesome.',
  ],
  [
    "Let's get this bread 🍞",
    'But first, a stretch and some water. Fuel up for a great day.',
  ],
]);

export const NUDGE_MESSAGE_POOLS: Record<NudgeCategory, NudgeMessage[]> = {
  hydration: HYDRATION_MESSAGES,
  walk: WALK_MESSAGES,
  wake: WAKE_MESSAGES,
};
