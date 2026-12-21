// MOD_TABLET=1 runs only the additional touch profiles.
module.exports = process.env.MOD_TABLET === '1'
  ? [[768,1024],[960,600]]
  : [[1440,900],[390,844],[844,390]];
