import { useState } from 'react'
import type { EventMedia } from '@/lib/supabase'
import { MediaPlayer, MediaPoster } from '@/ui/MediaView'
import { Sheet } from '@/ui/Sheet'
import { Section } from '@/ui/misc'
import { useEvent } from './EventLayout'

/** Quién es la persona: un mensaje y sus fotos y videos. */
export function StorySection({ gallery }: { gallery: EventMedia[] }) {
  const { event } = useEvent()
  const [open, setOpen] = useState<EventMedia | null>(null)
  if (!event.description && !event.story_title && gallery.length === 0) return null
  return (
    <Section title={event.story_title || 'Para quién es'}>
      {event.description && <p className="max-w-prose text-lg whitespace-pre-line">{event.description}</p>}
      {gallery.length > 0 && (
        <ul className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">
          {gallery.map((media) => (
            <li key={media.id} className="w-56 shrink-0 snap-start">
              <button type="button" onClick={() => setOpen(media)} aria-label={`Ver ${media.photo_path && !media.video_path ? 'foto' : 'video'}${media.caption ? `: ${media.caption}` : ''}`} className="block w-full text-left">
                <MediaPoster media={media} alt="" className="aspect-[4/5] w-full rounded-xl" />
                {media.caption && <span className="mt-2 block leading-snug">{media.caption}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <Sheet title={open.caption || (open.video_path || open.youtube_id ? 'Video' : 'Foto')} onClose={() => setOpen(null)}><MediaPlayer media={open} alt={open.caption || event.name} className="rounded-lg" /></Sheet>}
    </Section>
  )
}
