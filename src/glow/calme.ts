let requete: MediaQueryList | null | undefined
/** `prefers-reduced-motion`, relu a chaque appel ; faux la ou la question ne se pose pas (serveur). */
export const mouvementReduit = (): boolean => {
  requete ??= typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
  return requete?.matches ?? false
}
