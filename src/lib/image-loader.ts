type ImageLoaderProps = { src: string; width: number }

export default function imageLoader({ src, width }: ImageLoaderProps) {
  return src.startsWith('/media/') ? `${src}?w=${width}` : src
}
