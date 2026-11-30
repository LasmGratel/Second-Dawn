// Layout is presentation configuration, not part of the authored quest JSON.
// Override only the relevant kind when calling layoutBook(graph, overrides).
export const layoutConfigs = Object.freeze({
  progression: Object.freeze({
    algorithm: 'sugiyama',
    rankSpacing: 3,
    nodeSpacing: 2.5,
    sweeps: 8,
    linkOffset: 3,
    linkSpacing: 2.5,
  }),
  collection: Object.freeze({
    algorithm: 'grid',
    ranked: true,
    columns: 4,
    columnSpacing: 3,
    rowSpacing: 2.5,
    linkOffset: 3,
    linkSpacing: 2.5,
  }),
  tips: Object.freeze({
    algorithm: 'grid',
    ranked: false,
    columns: 3,
    columnSpacing: 3,
    rowSpacing: 2.5,
    linkOffset: 3,
    linkSpacing: 2.5,
  }),
});

export default layoutConfigs;
