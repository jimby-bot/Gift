// Reads an image file, center-crops it to a square, and returns a compressed
// data URL small enough to keep in localStorage with the user profile.
export function fileToAvatarDataUrl(file, size = 256) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')

        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, size, size)

        const scale = Math.max(size / image.width, size / image.height)
        const width = image.width * scale
        const height = image.height * scale
        ctx.drawImage(image, (size - width) / 2, (size - height) / 2, width, height)

        resolve(canvas.toDataURL('image/jpeg', 0.86))
      } catch {
        reject(new Error('That image could not be processed. Try another file.'))
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    }

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('That file could not be read as an image.'))
    }

    image.src = objectUrl
  })
}
