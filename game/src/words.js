// Every line of dialogue in The Last Lantern, kept in one place so the
// puzzle logic never has to carry prose around with it.

export const INTRO_LINES = [
  "Mira: The storm is coming, and a ship is out there in the dark.",
  "Mira: I have to light the great lantern — oil first, then a match.",
];

export const LINES = {
  takeOil: "Mira: The oil can — heavy, and still half full. Good.",
  takeMatches: "Mira: The matchbox. Dry, thank the light. Now for the lantern.",
  benchEmpty: "Mira: The bench is empty now. Everything I need is in my pocket.",
  lanternDarkNoOil: "Mira: The lantern is dark and dry. It needs oil before anything will burn.",
  lanternNeedsOilFirst: "Mira: A match won't help a dry wick. Oil first.",
  pourOil: "Mira: Careful… the oil runs in. The wick drinks it up.",
  alreadyOiled: "Mira: The wick is already soaked. It only needs a spark now.",
  strikeMatch: "Mira: Strike — hold it steady — there!",
  lit: "Mira: The light is lit! The ship will see us now!",
  needMatchSelected: "Mira: The wick is soaked and waiting. I need a lit match for this.",
  needOilSelected: "Mira: The lantern is dry. I should use the oil can here.",
  doorRattle: "The door rattles in the wind. It is locked from the inside — and staying that way.",
  windowRain: "Rain hammers the glass. Beyond it, the sea is black as ink.",
  benchHint: "Mira: Oil can and matchbox, both on the bench where I left them.",
};

export const PIP_LINES = [
  "Pip: Kree! (The gull puffs his chest out, very proud of the weather.)",
  "Pip: Kree-kree! (Translation: the ship is still out there. Hurry.)",
  "Pip: *tap tap* (Pip pecks the glass, then points a wing at the lantern.)",
  "Pip: Kree! (Pip has seen a hundred storms. He is not impressed. You should be.)",
];

export const WIN_LINE =
  "Mira: The beam sweeps out over the waves — and far below, the ship turns toward home.";

export const HINT_AFTER_OIL =
  "Mira: Oil in hand. The matchbox is still on the bench.";

export const HINT_AFTER_MATCHES =
  "Mira: Both in hand. Pour the oil into the lantern, then strike a match.";
