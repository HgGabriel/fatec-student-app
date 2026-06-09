const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// inlineRem: false → valores rem ficam como descritores dinâmicos resolvidos em
// runtime via o observable rem do css-interop, permitindo escala de fonte global.
// (Antes era 16 — baked como pixels estáticos, impedindo rem.set() no nativo.)
module.exports = withNativeWind(config, { input: './global.css', inlineRem: false });
