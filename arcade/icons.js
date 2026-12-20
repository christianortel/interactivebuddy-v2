// Buddy Lab's dock and inventory share a small palette and one 64-unit drawing grid.
(() => {
  "use strict";

  const ink = "#192635", white = "#ffffff", cream = "#fff6db";
  const steel = "#a5bbce", silver = "#dfedf5", slate = "#546a82";
  const red = "#fa4844", crimson = "#cb263e", peach = "#ff9680";
  const gold = "#ffca33", lemon = "#fff38c", amber = "#f58b22";
  const aqua = "#57e5fc", blue = "#2781db", mint = "#44e8b5";
  const purple = "#9761ef", pink = "#ff65af";

  const edge = weight => weight
    ? ' stroke="' + ink + '" stroke-width="' + weight + '"'
    : "";
  const shape = (fill, d, weight = 3.2) =>
    '<path fill="' + fill + '" d="' + d + '"' + edge(weight) + '/>';
  const fill = (color, d) => shape(color, d, 0);
  const line = (color, d, width = 2.5) =>
    '<path fill="none" stroke="' + color + '" stroke-width="' + width + '" d="' + d + '"/>';
  const oval = (color, x, y, rx, ry = rx, weight = 0) =>
    '<ellipse fill="' + color + '" cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"' + edge(weight) + '/>';
  const tile = (color, x, y, w, h, r = 3, weight = 3.2) =>
    '<rect fill="' + color + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '"' + edge(weight) + '/>';
  const turn = (angle, drawing, x = 32, y = 32) =>
    '<g transform="rotate(' + angle + ' ' + x + ' ' + y + ')">' + drawing + '</g>';
  // Optical alignment for the silhouettes that point beyond the grid at an angle.
  const frame = (x, y, scale, drawing) =>
    '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' + drawing + '</g>';
  const spark = (x, y, r, color = white, weight = 0) =>
    '<g transform="translate(' + x + ' ' + y + ') scale(' + r / 10 + ')">' +
    shape(color, "M0-10Q1.5-1.5 9 0Q1.5 1.5 0 10Q-1.5 1.5-9 0Q-1.5-1.5 0-10Z", weight) + '</g>';

  function soap(x, y, r) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + r / 10 + ')">' +
      oval("#e0faff", 0, 0, 10, 10, 2.7) +
      fill("#78e6fc", "M-8-3Q-6 7 4 2Q8 1 8-4A8.8 8.8 0 1 1-8-3") +
      fill("#fea2df", "M-6 6Q2 8 8 0Q7 8-1 8Q-4 8-6 6") +
      line(white, "M-6-2Q-5-6-1-6", 2.8) + oval(white, 4, 2, 1.4) + '</g>';
  }

  function gate(x, y, tilt, color, light, inner) {
    return turn(tilt,
      oval(color, x, y, 12, 25, 3.2) +
      oval(inner, x, y, 7, 18, 2) +
      line(light, 'M' + (x-9) + ' ' + y + 'q0-21 9-21q3 0 5 4', 2.4) +
      line(light, 'M' + (x+8) + ' ' + (y+8) + 'q-3 12-9 12', 2.6) +
      oval(white, x+7, y-13, 1.5), x, y);
  }

  const drawings = {
    grab: turn(14,
      shape(white, "M23 50Q17 47 12 40L5 30C1 24 8 19 13 24L18 29L14 14C12 7 22 5 24 12L26 21L25 9C24 1 35 1 35 8L35 21L37 11C38 4 48 6 47 13L45 25L48 19C51 13 60 16 57 24L53 39Q51 45 46 50Z") +
      fill(silver, "M48 25L52 19Q57 16 55 24L51.5 38Q50 44 45 48L24 49L17 43C35 44 44 39 48 25") +
      fill(steel, "M22 46Q45 46 50 40L45 49L24 50Z") +
      line(steel, "M18 31Q29 29 31 39M27 25L29 24M36 24L38 24", 2.4) +
      line(ink, "M18 29Q25 28 29 35", 2.7) +
      tile(gold, 18, 46, 31, 13, 4) +
      fill(amber, "M20 54L37 53Q45 53 46 48Q48 49 47 55Q47 57.5 44 57.5H23Q20 57.5 20 54") +
      line(cream, "M23 50H30", 2.6) + oval(ink, 42, 52, 1.9)
    ),

    fist: turn(30,
      tile(crimson, 18, 39, 28, 20, 4) +
      tile(red, 16, 44, 32, 14, 4) +
      tile(cream, 23, 46, 17, 10, 2, 2) +
      fill(amber, "M32 47L27 52H31L30 55L36 50H32Z") +
      shape(red, "M20 44C12 38 10 29 11 20Q12 9 24 6C34 3 51 4 54 17Q57 28 50 37L44 44Z") +
      fill(crimson, "M45 10C57 16 55 31 43 42.5H21L17 38C35 41 48 31 45 10Z") +
      fill(peach, "M16 22C15 10 33 5 41 10C31 10 20 14 16 22") +
      line(white, "M19 16Q22 12 27 11", 3.1) + oval(white, 32, 10, 1.5) +
      line(ink, "M47 28Q43 33 37 32", 2.8) +
      shape(red, "M24 43Q13 45 9 33C7 27 8 22 12 20Q18 17 22 23Q24 26 27 27Q34 29 32 36", 3.1) +
      fill(crimson, "M10 31Q14 39 25 36L30 34L26 41Q14 44 10 31") +
      line(peach, "M13 27Q13 23 17 24", 2.7)
    ),

    ball: turn(-21,
      oval(red, 32, 32, 27, 27) +
      fill(cream, "M6 24C17 31 47 31 58 24Q60 32 58 40C46 47 18 47 6 40Q4 32 6 24Z") +
      fill(crimson, "M6 40Q24 51 48 43Q57 39 59 32A27 27 0 0 1 6 40") +
      fill(peach, "M9 22Q17 5 37 8Q17 12 13 24Z") +
      fill("#eec390", "M57 19Q59 25 58 32Q54 40 44 43L36 45C47 39 55 28 57 19") +
      oval("none", 32, 32, 27, 27, 3.4) +
      shape(gold, "M31 15Q32 13 33 15L38 24L49 26Q51 26 49 28L41 36L42 47Q42 49 40 48L31 43L21 47Q19 48 19 46L21 35L14 27Q12 25 15 25L25 24Z", 2.7) +
      fill(amber, "M23 43L31 36L47 28L39 35L40 46L31 41Z") +
      line(lemon, "M21 28L27 27L30 22", 2.2) +
      line(white, "M17 16Q21 12 27 11", 3.1) + oval(white, 12.5, 21, 1.6)
    ),

    bomb:
      line(ink, "M35 22Q32 6 42 10Q48 13 51 11", 6.4) +
      line("#efb16c", "M35 22Q32 6 42 10Q48 13 51 11", 2.7) +
      turn(20, tile(amber, 26, 13, 17, 11, 2.5) + line(lemon, "M30 16H35"), 34, 19) +
      oval("#34445c", 26, 38, 21.7, 21.7, 3.3) +
      fill(ink, "M8 46Q21 54 34 44Q44 36 41 24C55 38 42 59 27 59Q14 59 8 46Z") +
      fill(slate, "M11 36C12 24 26 17 33 24C35 30 19 39 11 36Z") +
      line(white, "M13.5 31Q16 26 22 25", 3.6) + oval(white, 28, 24.2, 1.6) +
      line(steel, "M32 53L36 51", 2) +
      shape(gold, "M51 3L53 10L61 7L57 14L61 19L54 18L52 25L48 18L41 19L45 13L42 7L48 9Z", 2.4) +
      oval(white, 51.5, 14, 2.7),

    frost: turn(-31,
      shape(slate, "M16 34H31L28 43L30 54Q30 57 27 57L17 57Q14 56 14 53L17 41Z") +
      line(steel, "M19 47H24M19 52H25", 2) +
      shape(aqua, "M31 27L46 14L54 13L50 20L60 19L55 26L62 31L55 34L41 32L38 37H30Z", 2.9) +
      fill(white, "M41 23L51 16L47 23L57 21L51 26L58 30L48 29L40 31") +
      tile(blue, 7, 18, 31, 20, 6) +
      tile(silver, 4, 21, 6, 14, 2.5, 2.7) +
      shape(aqua, "M10 22Q13 15 21 15L35 17V36L23 41L11 36Z") +
      fill("#32badd", "M12 31Q28 35 33 23V35L23 39L12 35Z") +
      fill(white, "M13 22Q17 15 31 19Q19 19 13 25Z") +
      line(ink, "M22 22V35M16 25L28 32M16 32L28 25", 3.6) +
      line(white, "M22 22V35M16 25L28 32M16 32L28 25", 2) +
      tile(silver, 33, 15, 9, 23, 3) +
      line(steel, "M37.5 29V34", 3) + oval(white, 37.5, 20, 2.2)
    ) + spark(55, 31, 5, aqua, 3.8),

    flame: frame(1.5, 2, 1, turn(-29,
      tile(slate, 12, 31, 13, 21, 3) +
      line(steel, "M16 41H21M16 46H21", 2) +
      tile(amber, 4, 18, 17, 22, 6) +
      tile(slate, 13, 20, 32, 15, 4) +
      tile(red, 8, 16, 23, 22, 5) +
      fill(crimson, "M10 32Q25 33 29 20V33Q29 36.5 26 36.5H13Q10 36 10 32") +
      line(peach, "M12 22Q12 20 15 20H22", 2.7) +
      line(ink, "M15 28L17 24M21 28L23 24", 2.8) +
      shape("#435064", "M35 18L42 16L43 38L35 36Z", 2.8) +
      line(steel, "M39 21V25") +
      shape("#ff6731", "M43 20Q43 15 50 12L49 19Q56 15 57 11Q64 25 58 30L62 29Q61 40 46 37Q38 34 42 29L39 30Q36 21 43 20Z", 2.8) +
      fill(gold, "M45 22L47 26Q53 24 56 18Q56 29 53 30L58 30Q48 40 43 32Q41 28 45 22") +
      fill(lemon, "M51 27Q51 31 53 32Q48 36 45 32Z")
    )),

    zap: frame(1.5, 1, .96, turn(-33,
      shape(slate, "M16 30L30 33L26 42L27 54Q26 57 22 57H15Q11 56 12 52Z") +
      line(gold, "M17 47L22 45M16 52L22 50", 2.4) +
      tile(slate, 3, 19, 42, 15, 5) +
      tile(gold, 9, 15, 20, 24, 5) +
      fill(amber, "M11 32Q21 32 27 21V34Q27 37 24 37H14Q10 37 11 32Z") +
      line(lemon, "M13 21Q13 19 16 19H22", 2.4) +
      oval(ink, 19, 28, 5.5) + oval(aqua, 19, 28, 3) +
      tile(silver, 29, 15, 7, 23, 3, 2.8) +
      tile(aqua, 36, 17, 6, 19, 2.5, 2.8) +
      oval(blue, 46, 26, 6, 8, 2.6) +
      shape(gold, "M53 16L61 16L54 25L61 25L45 39L48 29L42 29Z", 2.8) +
      fill(lemon, "M53 18H57L50 26H47Z")
    ) + line(ink, "M33 10L31 5M54 31L59 33", 2.6)),

    vortex: turn(-17,
      shape(purple, "M9 38Q7 13 29 8L27 4C45 4 54 14 55 28L60 25Q61 46 40 53L43 57Q22 62 13 46L10 51Q4 42 5 32Z") +
      fill("#5540ba", "M6 36C18 55 48 35 33 25C24 21 15 42 30 39Q41 36 33 32C46 32 35 53 16 46Q26 56 40 55L37 52Q53 47 58 31C42 50 50 18 37 14Q46 13 52 22C40 3 18 12 12 26Q23 12 37 18Q47 23 44 36Q32 57 6 36") +
      fill("#d2a1ff", "M10 37Q11 16 33 14Q14 20 19 36C23 46 41 41 39 28C45 42 27 49 17 40Q14 38 13 31Z") +
      fill("#d2a1ff", "M29 6Q52 7 53 27L56 26L51 33Q48 13 29 6") +
      oval(ink, 32, 32, 11, 10) +
      line(aqua, "M21 31Q24 20 36 22", 2.5) +
      line(white, "M13.5 23L17 19M49 43L45 46", 2.2)
    ) + spark(48, 12, 9, lemon, 2.8) + spark(10, 49, 6.5, white, 3.5),

    rocket: frame(-1.5, -6.2, 1.13, turn(43,
      shape(red, "M24 24L16 31Q12 34 12 38V48L24 42ZM40 24L48 31Q52 34 52 38V48L40 42Z") +
      shape("#ff8a21", "M26 44Q20 52 32 63Q44 52 38 44Z", 3) +
      fill(lemon, "M29 45Q26 51 32 58Q38 51 35 45Z") +
      tile(slate, 23, 37, 18, 10, 2.5) +
      shape(cream, "M22 41Q16 14 31 3Q32 2 33 3Q48 14 42 41Z") +
      fill(steel, "M35 12Q40 32 27 39.5H41Q44 21 35 12") +
      shape(red, "M21 18Q23 9 31 3Q32 2 33 3Q41 9 43 18Q32 21 21 18Z", 2.9) +
      line(peach, "M27 14L30 10", 2.8) +
      oval(aqua, 32, 29, 6.5, 6.5, 2.8) +
      fill(blue, "M27 31Q33 33 37 27Q37 33 32 34Q29 34 27 31") +
      oval(white, 30, 27, 2)
    )),

    spring: turn(-9,
      tile(slate, 11, 47, 42, 10, 3) +
      tile(steel, 9, 45, 46, 8, 3) +
      line(ink, "M20 51L44 43L20 36L44 29L20 22", 9) +
      line(steel, "M20 51L44 43L20 36L44 29L20 22", 3.9) +
      line(slate, "M38 41L25 38M38 27L25 23", 4) +
      line(white, "M28 33L36 31M28 48L36 45", 2) +
      tile(crimson, 6, 10, 52, 14, 4) +
      tile(red, 6, 7, 52, 12, 4, 2.8) +
      line(peach, "M10 12Q10 10 12 10H50", 2.3) +
      fill(cream, "M22 16L32 9L42 16H35L32 14L29 16Z")
    ) + line(ink, "M7 31L4 36M14 32L13 39M51 25L55 30M56 21L61 23", 2.8),

    bubble: frame(.5, 2, 1,
      turn(-26,
        shape(pink, "M10 31H23L20 48H9Z") +
        oval("#83d967", 17, 20, 10, 10, 3.1) +
        line(cream, "M12 18Q13 15 17 15", 2.7) +
        tile(mint, 4, 23, 40, 17, 7) +
        fill("#29b69e", "M6 31Q8 36 12 36H41V38.5H11Q5 38 6 31") +
        line(ink, "M16 29V33M21 29V33M26 29V33", 2.4) +
        tile(pink, 31, 23, 8, 17, 3, 2.7) +
        oval(pink, 41, 31, 6.3, 11.5, 3) +
        oval(ink, 42, 31, 2.7, 7.3) +
        line(white, "M9 29L11 28", 2.8)
      ) + soap(49, 15, 10.5) + soap(54, 36, 6.7) + soap(28, 8, 4.6)),

    magnet: frame(-1, 4, .94, turn(36,
      shape(red, "M9 13Q9 10 12 10H22Q24 10 24 13V36C24 46 40 46 40 36V13Q40 10 42 10H52Q55 10 55 13V36C55 66 9 66 9 36Z") +
      fill(crimson, "M10.5 36Q17 56 37 49Q51 45 50 23H53.5V36C53.5 62 12 66 10.5 36") +
      line(peach, "M14 26V34Q14 40 18 44", 3.1) +
      shape(silver, "M9 21V10Q9 7 12 7H21Q24 7 24 10V21Z") +
      shape(silver, "M40 21V10Q40 7 43 7H52Q55 7 55 10V21Z") +
      fill(steel, "M18 19V9H22V19ZM49 19V9H53V19Z") +
      line(white, "M13 12V15M44 12V15", 2.4)
    ) + shape(gold, "M44 6L37 16L43 16L38 25L52 12L47 12L53 6Z", 2.4) +
      line(ink, "M53 44L57 49M57 39L63 41", 2.7)),

    hammer: frame(-3, 6, .92, turn(37,
      tile(slate, 26, 24, 12, 36, 4) +
      line(steel, "M30 31V39", 2.5) +
      tile("#364a63", 24.5, 40, 15, 20, 3.8) +
      line(slate, "M28 46L36 43M28 52L36 49", 2.8) +
      tile(gold, 24, 55, 16, 6, 2, 2.6) +
      tile(gold, 8, 10, 48, 21, 4) +
      fill(amber, "M12 23H51V29H12Z") +
      line(lemon, "M16 14H49", 3) +
      fill(ink, "M18 29L28 12H33L23 29ZM30 29L40 12H45L35 29Z") +
      tile(slate, 5, 7, 11, 27, 3) +
      tile(slate, 48, 7, 11, 27, 3) +
      line(steel, "M9 12V23M52 12V23", 2.4)
    )),

    portal:
      gate(18.5, 30, 16, "#22bdf4", "#a1f4ff", "#2846a5") +
      gate(45.5, 34, 16, "#ff8a32", "#fff391", "#a53d39") +
      line(ink, "M18 31Q30 37 44 33", 6.8) +
      line(white, "M18 31Q30 37 44 33", 2.4) +
      shape(white, "M38 26L50 31L41 42Z", 2.8) +
      line(ink, "M6 11L9 14M4 19L6 20M56 51L59 54M54 57L55 60", 2.5),

    confetti:
      shape(pink, "M9 24L6 55Q5 60 10 59L41 51Z") +
      fill("#dd338d", "M9 57L31 42L38 50Z") +
      fill(lemon, "M10 34Q11 47 26 53L33 51Q15 44 11 31ZM8 48L8 53L12 57L18 55Q11 52 8 48Z") +
      turn(39, oval("#d52f80", 25.5, 37, 20.8, 6.9, 3.1) +
        fill("#862871", "M7 38Q25 33 44 38Q41 32 26 32Q10 32 7 38"), 25.5, 37) +
      line(ink, "M24 33Q19 24 26 20C33 15 25 13 26 7", 5.4) +
      line(gold, "M24 33Q19 24 26 20C33 15 25 13 26 7", 2.4) +
      line(ink, "M31 40Q38 33 46 37T58 34", 5.3) +
      line(mint, "M31 40Q38 33 46 37T58 34", 2.4) +
      shape(gold, "M42 8L46 15L54 16L48 22L49 30L41 26L34 30L35 22L30 16L38 15Z", 2.4) +
      fill(lemon, "M35 18L41 17L42 12L44 18H49L43 20L41 24L40 19Z") +
      turn(19, tile(mint, 11, 10, 6, 7, 1, 2.2), 14, 13) +
      turn(-21, tile(pink, 49, 46, 6, 7, 1, 2.2), 52, 49) +
      oval(red, 56, 7, 3, 3, 2.2),

    drone: frame(0, 1.5, 1, turn(-11,
      shape("#dafaff", "M25 39L19 55Q32 59 45 55L39 39Z", 2.6) +
      fill(aqua, "M26 40H38L42 53Q26 45 22 52Z") +
      line(ink, "M32 16V7", 3.4) +
      oval(gold, 32, 7, 4, 4, 2.6) +
      oval(slate, 32, 35, 22, 11, 3) +
      oval(steel, 32, 32, 28.8, 9.8, 3) +
      fill(silver, "M6 33Q8 23 32 24Q58 24 59 33Q29 28 6 33Z") +
      shape(aqua, "M13 29C14 4 50 4 51 29Q33 37 13 29Z") +
      fill("#46b4ec", "M16 29Q39 31 44 18Q49 22 49 28Q36 34 16 29") +
      oval(ink, 26, 24.5, 2.7, 4) + oval(ink, 38, 24.5, 2.7, 4) +
      line(white, "M20 20L24 17", 2.7) +
      oval(gold, 11, 33.5, 3, 2.8, 1.8) +
      oval(gold, 53, 33.5, 3, 2.8, 1.8) +
      oval(red, 32, 37, 3.5, 2.5, 1.8)
    )),

    coin:
      shape(amber, "M28 4Q32 2 36 4L53 14Q58 17 58 22V42Q58 47 53 50L36 60Q32 62 28 60L11 50Q6 47 6 42V22Q6 17 11 14Z", 3.6) +
      shape(gold, "M29 4Q32 2 35 4L53 14Q57 16 57 20V37Q57 41 53 44L36 54Q32 56 28 54L10 44Q7 42 7 37V20Q7 16 11 14Z", 2.6) +
      fill(lemon, "M9 38V20Q9 17 12 16L29 6Q32 4 35 6L53 16L31 10L14 21Z") +
      fill(amber, "M14 44L30 47L48 37L53 20V38Q53 40 50 42L35 51Q32 53 28 51Z") +
      shape(ink, "M32 16L44 23V36L32 43L20 36V23Z", 2.9) +
      fill("#634430", "M22 34L32 29L42 34V36L32 41L22 36Z") +
      line(white, "M15 18L22 14", 3.3),

    logo:
      line(ink, "M32 20Q32 10 36 8", 4) +
      oval(gold, 36, 8, 5.7, 5.7, 3.2) +
      oval(white, 35, 6.5, 1.8) +
      tile(gold, 2.5, 30, 59, 16, 6, 3.5) +
      tile(white, 8, 16, 48, 42, 16, 3.6) +
      fill("#c6d9e6", "M10 39Q11 49 25 50H39Q51 50 54 39C54 50 49 56 39 56H25Q11 56 10 39Z") +
      oval("#ff8488", 17.8, 42, 4.7, 2.7) +
      oval("#ff8488", 46.2, 42, 4.7, 2.7) +
      oval(ink, 22.5, 34, 4.8, 6.7) + oval(ink, 41.5, 34, 4.8, 6.7) +
      oval(white, 21.2, 31.6, 1.7) + oval(white, 40.2, 31.6, 1.7) +
      line(ink, "M28 42Q32 48 36 42", 3)
  };

  window.toolIcon = id => {
    const art = Object.hasOwn(drawings, id) ? drawings[id] : drawings.grab;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + art + '</svg>';
  };
})();
