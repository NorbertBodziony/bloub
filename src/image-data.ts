/*
 * Les deux gestes de DOM que les rendus en images partagent (`src/plush/`, `src/glow/`) :
 * charger une image lisible par une toile, et ecrire une toile en URL `data:`. Jamais
 * `blob:` : la CSP d'une application Electron (`img-src 'self' data:`) les refuse.
 */
export function enData(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader()
    lecteur.onload = () =>
      typeof lecteur.result === 'string' ? resolve(lecteur.result) : reject(new Error('bloub: teinture illisible'))
    lecteur.onerror = () => reject(lecteur.error ?? new Error('bloub: teinture illisible'))
    lecteur.readAsDataURL(blob)
  })
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`bloub: image introuvable ${url}`))
    img.src = url
  })
}

/** une toile en WebP, ou en PNG la ou le navigateur n'encode pas le WebP */
export function toileEnData(canvas: HTMLCanvasElement, qualite: number): Promise<string> {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', qualite)).then((blob) =>
    blob ? enData(blob) : canvas.toDataURL()
  )
}
