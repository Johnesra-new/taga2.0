import { defineType, defineField } from 'sanity'

export default defineType({
  name: 'siteSettings',
  title: 'Pengaturan Situs',
  type: 'document',
  fields: [
    defineField({
      name: 'siteName',
      title: 'Nama Situs',
      type: 'string',
      initialValue: 'Taniga',
    }),
    defineField({
      name: 'tagline',
      title: 'Tagline',
      type: 'string',
      initialValue: 'Platform B2B Agri-Tech',
    }),
    defineField({
      name: 'logo',
      title: 'Logo',
      type: 'image',
      options: { hotspot: true },
    }),
    defineField({
      name: 'footerText',
      title: 'Teks Footer',
      type: 'text',
      rows: 2,
      initialValue: '© 2026 Taniga. All rights reserved.',
    }),
    defineField({
      name: 'contactEmail',
      title: 'Email Kontak',
      type: 'string',
    }),
    defineField({
      name: 'contactPhone',
      title: 'Nomor Telepon',
      type: 'string',
    }),
    defineField({
      name: 'socialLinks',
      title: 'Link Media Sosial',
      type: 'object',
      fields: [
        defineField({ name: 'instagram', title: 'Instagram', type: 'url' }),
        defineField({ name: 'facebook', title: 'Facebook', type: 'url' }),
        defineField({ name: 'tiktok', title: 'TikTok', type: 'url' }),
        defineField({ name: 'whatsapp', title: 'WhatsApp Link', type: 'url' }),
      ],
    }),
  ],
  preview: {
    select: { title: 'siteName', media: 'logo' },
  },
})
