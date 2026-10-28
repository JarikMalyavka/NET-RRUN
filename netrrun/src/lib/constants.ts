import type { NetNode, Project } from './types'

export const STORAGE_KEY = 'net-rrun-projects-v2'
export const LEGACY_STORAGE_KEY = 'net-rrun-project-v1'

export const newId = () => `node-${Math.random().toString(36).slice(2, 8)}`

type Link = [string, string]

export const makeProject = (
  name: string,
  architecture: NetNode[] = [],
  links: Link[] = []
): Project => ({
  id: newId(),
  name,
  architecture,
  links,
  linkDetails: {},
})
