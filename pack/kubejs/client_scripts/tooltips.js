// Tooltips for Second Dawn items. KubeJS 7 renamed the tooltip event, so try both names.

const SD_TOOLTIPS = {
  'seconddawn:atmospheric_processor_array': 'Turn in at "Breathable Air" to reach Restoration Stage 1.',
  'seconddawn:hydro_condenser': 'Turn in at "Hydrosphere" to reach Restoration Stage 2.',
  'seconddawn:bio_seeder': 'Turn in at "Biosphere Seeding" to reach Restoration Stage 3.',
  'seconddawn:gaia_seed': 'Place on Earth at Stage 4+ to reclaim the surrounding land.',
  'seconddawn:terraforming_core': 'The heart of the Planetary Reformation Machine.',
  'seconddawn:planetary_reformation_machine': 'Place on Earth under the open sky. At Restoration Stage 4, right-click with an empty hand.'
}

const sdAddTooltips = event => {
  Object.keys(SD_TOOLTIPS).forEach(id => event.add(id, Text.gray(SD_TOOLTIPS[id])))
}

try {
  ItemEvents.modifyTooltips(sdAddTooltips)
} catch (e) {
  ItemEvents.tooltip(sdAddTooltips)
}
