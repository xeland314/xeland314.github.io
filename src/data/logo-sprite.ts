// Logo original (gato.aseprite) como cuadrícula de 54x40 píxeles. Es la fuente única de
// los iconos de la PWA (scripts/generate-pwa-icons.mjs) y de la animación de apertura
// (components/pwa/AppSplash.astro): al dibujarse como vector se ve nítido a cualquier tamaño.
export const SPRITE_BG = "#f9e6c6";

export const SPRITE_COLORS: Record<string, string> = {
  o: "#f1a449", // pelaje
  r: "#c66624", // rayas
  D: "#483025", // contorno
  c: "#f9e6c6", // hocico y orejas
  s: "#edc699", // sombra
  k: "#49433e", // pantalla
  g: "#7e7f7f", // laptop y código
  G: "#9c9e8f", // brillo de la laptop
};

export const SPRITE: string[] = [
  ".....................DD............DD.................",
  "....................DorD..........DorD................",
  "....................DoorD.........DoorD...............",
  "....................DocorD.......DocooD...............",
  "....................DoccorDDDDDDDDoccorD..............",
  "....................DoccorrrorrooDocccrD..............",
  "....................DooooororrooooooccorD.............",
  "....................DoooorooroooooooooorD.............",
  "....................DoooororroroooooooorDD............",
  "...................DooooororoorooooooooooD............",
  "...................DoooooooroooooooooooooD............",
  "...................DoooooooooooooooooooorrD...........",
  "...................DoooDDooooooDDoooooorrrD...........",
  "...................DrroDDooooooDDooorrrrrrD...........",
  "...................DoooDDooooooDDoooooooorD...........",
  ".................DDDDDooooDDDooooooDDDDoorD...........",
  "...................DrrooocDDcccooooooooorD............",
  "...DDDDDDDDDDDDDDDDDoDDocccDccccoooDDDrrrD............",
  "..DGGGGGGGGGGGGGGGGDDoooccDDDDccooooorrrD.............",
  "..DGDDDDDDDDDDDDDDGD.DooocccccccooorroorrD............",
  "..DggDgkggggkkkkkDGD..DDoooooooooorooorrrrD...........",
  "...DgDkkkkkkkkkkkkDGD...DDroooorrroorrrooorD.....DDD..",
  "...DgDkgggkggggggkDGD....DorrrrrooorooooorrrD...DoooD.",
  "...DggDkkkkkkkkkkkDGD....DooooooorrooooorrrrD...DoooD.",
  "...DggDkggkgggggkkkDGD..DorrrrrrroDooooooooorD..DrooD.",
  "....DgDkkkkkkkkkkkkDGD..DoooooooooDrrroooooorD..DrrrrD",
  "....DgDkkggkggggggkDGD.DrroooooooDDooooDooorrrD..DrroD",
  "....DggDkkkkkkkkkkkkDDDDoooDooDDDDoooooDoorrrrD..DoooD",
  ".....DgDkgggggggkgkkDoorrorDDDoooorrooDoooooooD..DoooD",
  ".....DgDkkkkkkkkkkkDooooooDoooooooorroDoooooooD..DrrrD",
  ".....DgDDDDDDDDDDDDDooDooDoooooooooooDooooooooD..DrrrD",
  ".....DgggggggggggggDDoDoDDooDooroooDDoooooooooD..DoooD",
  "......DDDDDDDDDDDDDDDDDDDDDoDoDDDDDoooooooooooD.DoooD.",
  "......DgGGGGkkgkkgkkgkkgkgDDDDDDrrooooooooooooDDroooD.",
  ".....sDgDDggGGkkgkkgkkgkkkkkkkkkDrooooooooooorDrrroD..",
  "....ssDgggDDDDDDDDDDDDDDDDDDDDDDDDDooooorrrroDDrrrrD..",
  "...sssDgggggggggDgggggggggggggggggDoooooorrrrDrrrDDs..",
  "..ssssDDDDDDggggDgggggggggggggggggDooooooorrDDDDDssss.",
  ".sssssssssssDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDsssss....",
  "ssssssssssssssssssssssssssssssssssssssssssssss........",
];

export const SPRITE_W = SPRITE[0].length;
export const SPRITE_H = SPRITE.length;

/** <path> por color con los píxeles que cumplen `pick` (agrupados en tramos horizontales) */
export function spritePaths(
  pick: (x: number, y: number, color: string) => boolean = () => true,
  rows: string[] = SPRITE,
): string {
  const d: Record<string, string> = {};
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const color = row[x];
      let end = x + 1;
      if (color !== "." && pick(x, y, color)) {
        while (end < row.length && row[end] === color && pick(end, y, color)) end++;
        d[color] = `${d[color] ?? ""}M${x} ${y}h${end - x}v1h${x - end}z`;
      }
      x = end;
    }
  });
  return Object.entries(d)
    .map(([color, path]) => `<path fill="${SPRITE_COLORS[color]}" d="${path}"/>`)
    .join("");
}
