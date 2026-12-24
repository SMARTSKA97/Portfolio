import {defineCollection} from 'astro:content'
import {glob} from 'astro/loaders'
import {z} from 'astro/zod'
const base = {title:z.string(),draft:z.boolean().default(false)}
export const collections = {
 projects:defineCollection({
 loader:glob({base:'./src/content/projects',pattern:'**/*.md'}),
 schema:z.object({...base,flow:z.array(z.string()).min(2).optional(),roadmap:z.array(z.string()).optional(),featured:z.boolean().default(false),order:z.number().default(100),summary:z.string(),highlight:z.tuple([z.string(),z.string(),z.string()]).optional(),category:z.string().default("Other"),role:z.string().optional(),status:z.string().optional(),privateSite:z.boolean().default(false),screenshot:z.string().optional(),screenshotAlt:z.string().optional(),repos:z.record(z.string(),z.string().url()).optional(),tags:z.array(z.string()),site:z.string().url().optional(),repo:z.string().url().optional(),image:z.string().optional()})
 }),
 certifications:defineCollection({
 loader:glob({base:'./src/content/certifications',pattern:'**/*.json'}),
 schema:z.object({...base,issuer:z.string(),credentialId:z.string().optional(),skills:z.array(z.string()).default([]),expires:z.string().optional(),issued:z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/),file:z.string().regex(/^\/certificates\/[\w. -]+\.(pdf|png|jpe?g|webp)$/i).optional(),verify:z.string().url().optional()})
 })
}
