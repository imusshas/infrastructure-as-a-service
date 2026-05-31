import { NextResponse } from 'next/server'

import { getCacheFiles } from '@/dal'

export const GET = async (): Promise<NextResponse> => {
  const files = await getCacheFiles()
  return NextResponse.json(files)
}
