import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { schemaTypes } from './schemas'

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "dummy-project-id"
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"

export default defineConfig({
  basePath: '/studios',
  projectId,
  dataset,
  title: 'Taniga Studio',
  plugins: [structureTool()],
  schema: {
    types: schemaTypes,
  },
})
