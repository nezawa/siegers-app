import Image from 'next/image'

// 名鑑の顔写真。写真が無い人は名前の頭文字を出す
export default function Portrait({
  src,
  name,
  className = 'h-16 w-16 rounded-2xl text-2xl',
  sizes = '64px',
}: {
  src?: string | null
  name: string
  className?: string
  sizes?: string
}) {
  return (
    <div className={`relative shrink-0 overflow-hidden bg-blue-50 ring-1 ring-gray-900/5 ${className}`}>
      {src ? (
        <Image src={src} alt={name} fill sizes={sizes} className="object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center font-extrabold text-band">
          {name.slice(0, 1)}
        </span>
      )}
    </div>
  )
}
