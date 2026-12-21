import type { Metadata } from 'next'

import config from '@payload-config'
import { NotFoundPage, generatePageMetadata } from '@payloadcms/next/views'
import { notFound } from 'next/navigation'
import { isPanelSegment } from '@/security/panel-guard'
import { importMap } from '../importMap'

type Args = {
  params: Promise<{
    panel: string
    segments: string[]
  }>
  searchParams: Promise<{
    [key: string]: string | string[]
  }>
}

async function guard(params: Args['params']) {
  const resolved = await params
  if (!resolved || !isPanelSegment(resolved.panel)) notFound()
}

export const generateMetadata = async ({ params, searchParams }: Args): Promise<Metadata> => {
  await guard(params)
  return generatePageMetadata({ config, params, searchParams })
}

const NotFound = async ({ params, searchParams }: Args) => {
  await guard(params)
  return NotFoundPage({ config, params, searchParams, importMap })
}

export default NotFound
