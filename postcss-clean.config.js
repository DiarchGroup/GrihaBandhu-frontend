module.exports = {
  plugins: [
    require('postcss-combine-duplicated-selectors')({
      removeDuplicatedProperties: true,
      removeDuplicatedValues: true
    }),
    require('postcss-preset-env')({
      stage: 3,
      autoprefixer: { grid: true }
    }),
    require('cssnano')({
      preset: ['default', {
        discardComments: { removeAll: true },
        mergeLonghand: true,
        mergeRules: true,
        normalizeWhitespace: false // keep it somewhat readable before Stylelint
      }]
    })
  ]
};
