import { defineType, defineField } from 'sanity'

export default defineType({
  name: 'promo',
  title: 'Promo & Diskon',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Judul Promo',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Deskripsi',
      type: 'text',
      rows: 2,
    }),
    defineField({
      name: 'image',
      title: 'Gambar Promo',
      type: 'image',
      options: { hotspot: true },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'link',
      title: 'Link Tujuan',
      type: 'string',
      description: 'URL tujuan saat promo diklik (misal: /categories?q=bawang)',
    }),
    defineField({
      name: 'isActive',
      title: 'Aktif',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'order',
      title: 'Urutan Tampil',
      type: 'number',
      initialValue: 0,
      description: 'Angka kecil tampil duluan',
    }),
  ],
  orderings: [
    {
      title: 'Urutan Tampil',
      name: 'orderAsc',
      by: [{ field: 'order', direction: 'asc' }],
    },
  ],
  preview: {
    select: {
      title: 'title',
      media: 'image',
      active: 'isActive',
    },
    prepare({ title, media, active }) {
      return {
        title: title || 'Promo',
        subtitle: active ? '✅ Aktif' : '❌ Non-aktif',
        media,
      }
    },
  },
})
