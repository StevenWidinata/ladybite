declare module '*.png' {
  const source: import('react-native').ImageSourcePropType;
  export default source;
}

declare module '*.jpg' {
  /** An asset number. `Image` and `Asset.fromModule` both take it. */
  const source: number;
  export default source;
}
