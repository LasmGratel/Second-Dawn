// Item tags used by Second Dawn scripts and recipes.
// The regex-based planet material tags are a best guess at Unbound's item naming. Phase 0:
// check what they caught (JEI tag view or the discovery log), then replace them with explicit IDs.

ServerEvents.tags('item', event => {
  // Full-set protection against the stage-0 toxic atmosphere.
  event.add('seconddawn:toxic_protection', [
    'mekanism:hazmat_mask', 'mekanism:hazmat_gown', 'mekanism:hazmat_pants', 'mekanism:hazmat_boots'
  ])
  // NuclearCraft Neohaul hazmat/rad suit pieces. VERIFY IDs, then make this explicit.
  event.add('seconddawn:toxic_protection', /^nuclearcraft:.*(hazmat|rad_suit).*/)

  // Off-world materials. VERIFY every pattern against Unbound 0.17's real item IDs.
  const planets = {
    moon: /^unbound:.*(moon|lunar|regolith).*/,
    mars: /^unbound:.*(mars|martian).*/,
    venus: /^unbound:.*(venus|venusian|sulfur).*/,
    europa: /^unbound:.*(europa|europan).*/,
    titan: /^unbound:.*(titan|titanian|methane).*/,
    thalassia: /^unbound:.*(thalassia|thalassian).*/
  }
  Object.keys(planets).forEach(p => event.add(`seconddawn:materials/${p}`, planets[p]))

  // Endgame exotic matter from QMD: Decay. VERIFY IDs.
  event.add('seconddawn:materials/exotic', /^qmd:.*(antimatter|positron|antiproton|exotic|boson).*/)
})
