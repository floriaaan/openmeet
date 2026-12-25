/** Écrans d'iPhone et d'iPad : largeur, hauteur, densité. L'image affichée au lancement doit avoir la taille exacte. */
const SCREENS = [
  [320, 568, 2], [375, 667, 2], [375, 812, 3], [390, 844, 3], [414, 736, 3], [414, 896, 2], [414, 896, 3],
  [428, 926, 3], [768, 1024, 2], [810, 1080, 2], [834, 1112, 2], [834, 1194, 2], [1024, 1366, 2],
] as const;

export const SPLASH_IMAGES = SCREENS.flatMap(([width, height, ratio]) => {
  const screen = `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio})`;
  const [short, long] = [width * ratio, height * ratio];
  return [
    { url: `/icons/apple-splash-${short}-${long}.jpg`, media: `${screen} and (orientation: portrait)` },
    { url: `/icons/apple-splash-${long}-${short}.jpg`, media: `${screen} and (orientation: landscape)` },
  ];
});
