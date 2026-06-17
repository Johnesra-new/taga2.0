import { defineType, defineField } from 'sanity'

export default defineType({
  name: 'heroBanner',
  title: 'Banner Utama',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Judul Banner',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'subtitle',
      title: 'Sub-judul',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'badge',
      title: 'Badge Text',
      type: 'string',
      description: 'Teks badge kecil di atas judul (misal: Panen Raya 2026)',
    }),
    defineField({
      name: 'buttonText',
      title: 'Teks Tombol',
      type: 'string',
      initialValue: 'Belanja Sekarang',
    }),
    defineField({
      name: 'image',
      title: 'Gambar Banner',
      type: 'image',
      options: { hotspot: true },
      description: 'Upload gambar banner atau pakai gambar dari Sanity Media Library',
    }),
    defineField({
      name: 'isActive',
      title: 'Aktif',
      type: 'boolean',
      initialValue: true,
      description: 'Tampilkan banner ini di homepage',
    }),
  ],
  preview: {
    select: {
      title: 'title',
      media: 'image',
      active: 'isActive',
    },
    prepare({ title, media, active }) {
      return {
        title: title || 'Banner',
        subtitle: active ? '✅ Aktif' : '❌ Non-aktif',
        media,
      }
    },
  },
})
